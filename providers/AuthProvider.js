import React, {
  createContext,
  useState,
  useEffect,
  useContext,
  useCallback,
  useRef,
} from "react";
import { supabase } from "./supabaseClient";
import { AppState } from "react-native";

const AuthContext = createContext();
const ROLE_FETCH_TIMEOUT = 8000; // 8 секунд максимум на визначення ролі

export const AuthProvider = ({ children }) => {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [userRole, setUserRole] = useState(null);
  const [authError, setAuthError] = useState(null);

  // Реф щоб не запускати fetchUserRole паралельно
  const isFetchingRole = useRef(false);
  // Реф для таймауту безпеки
  const roleTimeoutRef = useRef(null);

  // AppState — керуємо авто-рефрешем токена
  useEffect(() => {
    const subscription = AppState.addEventListener('change', async (state) => {
      if (state === 'active') {
        supabase.auth.startAutoRefresh();

        // Коли повертаємось з фону — перевіряємо сесію
        // щоб гарантовано оновити стан якщо onAuthStateChange не спрацював
        try {
          const { data: { session: freshSession } } = await supabase.auth.getSession();
          setSession(prev => {
            // Оновлюємо тільки якщо сесія змінилась
            if (JSON.stringify(prev?.user?.id) !== JSON.stringify(freshSession?.user?.id)) {
              return freshSession;
            }
            return prev;
          });
        } catch (e) {
          console.warn("AuthProvider: AppState refresh error:", e.message);
        }
      } else {
        supabase.auth.stopAutoRefresh();
      }
    });

    return () => subscription.remove();
  }, []);

  const fetchUserRole = useCallback(async (userSession) => {
    if (!userSession?.user) {
      setUserRole(null);
      return;
    }

    // Якщо вже виконується — не запускаємо ще раз
    if (isFetchingRole.current) {
      console.log("AuthProvider: fetchUserRole already in progress, skipping.");
      return;
    }

    isFetchingRole.current = true;

    // Скидаємо старий таймаут
    if (roleTimeoutRef.current) clearTimeout(roleTimeoutRef.current);

    // Таймаут безпеки — якщо БД не відповідає, не зависаємо
    roleTimeoutRef.current = setTimeout(() => {
      console.warn("AuthProvider: fetchUserRole timeout! Forcing loading=false.");
      isFetchingRole.current = false;
      setLoading(false);
      // Якщо роль досі null і немає помилки — ставимо patient як fallback
      setUserRole(prev => prev === null ? 'patient' : prev);
    }, ROLE_FETCH_TIMEOUT);

    console.log(`AuthProvider: fetchUserRole - User ID: ${userSession.user.id}`);
    try {
      const { data: doctorData, error: doctorError } = await supabase
        .from("profile_doctor")
        .select("id")
        .eq("user_id", userSession.user.id)
        .single();

      if (doctorError && doctorError.code === "PGRST116") {
        setUserRole("patient");
      } else if (doctorError) {
        console.error("AuthProvider: fetchUserRole error:", doctorError.message);
        setAuthError(doctorError);
        setUserRole(null);
      } else if (doctorData) {
        setUserRole("doctor");
      } else {
        setUserRole("patient");
      }
    } catch (error) {
      console.error("AuthProvider: fetchUserRole unexpected error:", error.message);
      setAuthError(error);
      setUserRole(null);
    } finally {
      // Скасовуємо таймаут, бо завершились нормально
      if (roleTimeoutRef.current) {
        clearTimeout(roleTimeoutRef.current);
        roleTimeoutRef.current = null;
      }
      isFetchingRole.current = false;
    }
  }, []);

  useEffect(() => {
    let authSubscription = null;

    const initializeAuth = async () => {
      console.log("AuthProvider: Initializing...");
      setLoading(true);
      setAuthError(null);

      try {
        const { data: { session: initialSession }, error: sessionError } = await supabase.auth.getSession();

        if (sessionError) {
          console.error("AuthProvider: Session error:", sessionError.message);
          setAuthError(sessionError);
        }

        setSession(initialSession);
        await fetchUserRole(initialSession);

        const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, currentSession) => {
          console.log(`AuthProvider: Auth event: ${_event}`);
          setAuthError(null);
          setSession(currentSession);

          // При TOKEN_REFRESHED роль вже відома — не перезапитуємо БД
          if (_event === 'TOKEN_REFRESHED') {
            console.log("AuthProvider: Token refreshed, skipping role re-fetch.");
            setLoading(false);
            return;
          }

          await fetchUserRole(currentSession);
          setLoading(false);
        });

        authSubscription = subscription;
      } catch (error) {
        console.error("AuthProvider: Critical error:", error.message);
        setAuthError(error);
      } finally {
        setLoading(false);
      }
    };

    initializeAuth();

    return () => {
      if (authSubscription) authSubscription.unsubscribe();
      if (roleTimeoutRef.current) clearTimeout(roleTimeoutRef.current);
    };
  }, [fetchUserRole]);

  const signIn = useCallback(async (email, password) => {
    setLoading(true);
    setAuthError(null);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) { setAuthError(error); return { success: false, error }; }
      return { success: true, data };
    } catch (error) {
      setAuthError(error);
      return { success: false, error };
    } finally {
      setLoading(false);
    }
  }, []);

  const signUp = useCallback(async (email, password, isDoctor) => {
    setLoading(true);
    setAuthError(null);
    try {
      const { data: authData, error: authError } = await supabase.auth.signUp({ email, password });
      if (authError) { setAuthError(authError); return { success: false, error: authError }; }

      const user = authData.user;
      if (!user) {
        const err = new Error("User not created after sign up.");
        setAuthError(err);
        return { success: false, error: err };
      }

      if (isDoctor) {
        const { error: doctorProfileError } = await supabase
          .from('profile_doctor')
          .insert([{ user_id: user.id }]);
        if (doctorProfileError) { setAuthError(doctorProfileError); throw doctorProfileError; }
      }
      return { success: true, data: authData };
    } catch (error) {
      setAuthError(error);
      return { success: false, error };
    } finally {
      setLoading(false);
    }
  }, []);

  const signOut = useCallback(async () => {
    setLoading(true);
    setAuthError(null);
    try {
      const { error } = await supabase.auth.signOut();
      if (error) { setAuthError(error); return { success: false, error }; }
      setSession(null);
      setUserRole(null);
      return { success: true };
    } catch (error) {
      setAuthError(error);
      return { success: false, error };
    } finally {
      setLoading(false);
    }
  }, []);

  const value = { session, loading, userRole, authError, signIn, signUp, signOut };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};

export default AuthProvider;