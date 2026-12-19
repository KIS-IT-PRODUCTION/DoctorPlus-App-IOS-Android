import 'core-js/actual/structured-clone';
import "react-native-url-polyfill/auto";
import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  Text,
  View,
  ActivityIndicator,
  StyleSheet,
  Platform,
  AppState, 
  Alert,
} from "react-native";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import * as SplashScreen from "expo-splash-screen";
import * as Font from "expo-font";
import { AuthProvider, useAuth } from "./providers/AuthProvider";
import "./i18n";
import * as Notifications from 'expo-notifications';
import { useTranslation } from "react-i18next"; 
import Constants from 'expo-constants'; 

import ChooseSpecial from "./app/patient/ChooseSpecial/ChooseSpecial";
import LoginScreen from "./app/patient/Auth/LoginScreen";
import Patsient_Home from "./app/patient/Tabs/Patsient_Home";
import RegisterScreen from "./app/patient/Auth/RegisterScreen";
import HomeScreen from "./app/patient/Tabs/HomeScreen";
import Search from "./app/patient/Tabs/Search";
import Messege from "./app/doctor/Messege/Messege";
import Faq from "./app/patient/Tabs/Faq";
import Faq_doctor from "./app/doctor/Tabs/Faq_doctor";
import Support from "./app/patient/Tabs/Support";
import Support_doctor from "./app/doctor/Tabs/Support_doctor";
import Review from "./app/patient/Tabs/Rewiew";
import Rewiew_app from "./app/doctor/Tabs/Rewiew_app";
import WriteReview from "./app/patient/Tabs/WriteRewiew";
import Profile from "./app/patient/Tabs/Profile";
import Register from "./app/doctor/Auth/Register";
import Login from "./app/doctor/Auth/Login";
import Anketa_Settings from "./app/doctor/Anketa/Anketa_Settings";
import Profile_doctor from "./app/doctor/Profile/Profile_doctor";
import ConsultationTime from "./app/doctor/ConsultationTime/ConsultationTime";
import ConsultationTimePatient from "./app/patient/Tabs/ConsultationTimePatient";
import PatientMessages from "./app/patient/Messege/PatientMessages";
import ResetPasswordScreen from "./app/doctor/Auth/ResetPasswordScreen";
import FeedbackModal from "./components/FeedbackModal"
import PrivacyPolice from "./app/patient/PrivacyPolice/PrivacyPolice";
import { DoctorProfileProvider } from "./components/DoctorProfileContext";
import { enableScreens } from 'react-native-screens';
import PartnershipAgreementScreen from "./app/patient/PrivacyPolice/PartnershipAgreementScreen";
enableScreens();
SplashScreen.preventAutoHideAsync();

const Stack = createNativeStackNavigator();

const SplashPlaceholderScreen = () => {
  const { t } = useTranslation(); 
  return (
    <View style={styles.centeredContainer}>
      <ActivityIndicator size="large" color="#0EB3EB" />
      <Text style={{ marginTop: 10, fontFamily: "Mont-Regular" }}>{t("splash_loading")}</Text>
    </View>
  );
}

function RootNavigator() {
  const { session, loading, userRole, authError } = useAuth();
  const navigationRef = useRef();
  const [isNavigationReady, setNavigationReady] = useState(false);
  const [hasNavigatedInitially, setHasNavigatedInitially] = useState(false);
  
  // ДОДАНО: Спеціальний реф, щоб пам'ятати статус входу та не скидати навігацію просто так
  const lastAuthStatus = useRef(null); 

  const notificationListener = useRef();
  const responseListener = useRef();

  const handleNotificationNavigation = (response) => {
    console.log("RootNavigator: Обробка натискання сповіщення. Роль:", userRole);
    if (!navigationRef.current || !userRole) return;
    
    if (userRole === 'doctor') {
      navigationRef.current.navigate('Messege');
    } else if (userRole === 'patient') {
      navigationRef.current.navigate('PatientMessages');
    }
  };

  async function registerForPushNotificationsAsync() {
    let token;
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'Загальні сповіщення',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#FF231F7C',
        sound: 'default',
      });
    }

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== 'granted') return;

    try {
      const projectId = Constants.expoConfig?.extra?.eas?.projectId;
      if (projectId) {
        token = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
      }
    } catch (e) {
      console.error("Помилка отримання ExpoPushToken:", e);
    }
    return token;
  }

  useEffect(() => {
    if (session && session.user && userRole) {
      registerForPushNotificationsAsync();
    }
  }, [session, userRole]); 

  useEffect(() => {
    if (!isNavigationReady || !userRole) return;

    Notifications.getLastNotificationResponseAsync().then(response => {
      if (response) handleNotificationNavigation(response);
    });

    responseListener.current = Notifications.addNotificationResponseReceivedListener(response => {
      handleNotificationNavigation(response);
    });

    notificationListener.current = Notifications.addNotificationReceivedListener(notification => {
       // Логіка для відкритого додатку
    });

    return () => {
      if (notificationListener.current) Notifications.removeNotificationSubscription(notificationListener.current);
      if (responseListener.current) Notifications.removeNotificationSubscription(responseListener.current);
    };
  }, [isNavigationReady, userRole]); 

  // ГОЛОВНЕ ВИПРАВЛЕННЯ: Надійна логіка навігації
  useEffect(() => {
    if (!isNavigationReady || loading || !navigationRef.current || !navigationRef.current.isReady()) {
      return;
    }

    // 1. Визначаємо актуальний статус: "вийшов", "лікар" або "пацієнт"
    let currentAuthStatus = 'logged_out';
    if (session && session.user) {
      if (userRole === null && authError === null) {
        // Якщо сесія є, але роль ще підтягується з БД - чекаємо
        return; 
      }
      currentAuthStatus = `logged_in_${userRole}`;
    }

    // 2. Чи потрібно нам примусово міняти екран?
    // ТАК, тільки якщо це ПЕРШИЙ запуск, АБО якщо статус змінився (наприклад, людина натиснула "Вийти")
    const needsNavigationReset = !hasNavigatedInitially || lastAuthStatus.current !== currentAuthStatus;

    if (needsNavigationReset) {
      let targetRouteName = "HomeScreen"; // За замовчуванням екран неавторизованого
      let targetParams = {};

      if (currentAuthStatus.startsWith('logged_in')) {
        if (userRole === "doctor") {
          targetRouteName = "Profile_doctor";
          targetParams = { doctorId: session.user.id };
        } else if (userRole === "patient") {
          targetRouteName = "Patsient_Home";
        }
      }

      const currentRoute = navigationRef.current.getCurrentRoute()?.name;

      // Якщо ми вже на потрібному екрані, не робимо зайвий reset
      if (!hasNavigatedInitially && currentRoute === targetRouteName) {
        setHasNavigatedInitially(true);
        lastAuthStatus.current = currentAuthStatus;
        SplashScreen.hideAsync();
        return;
      }

      console.log(`RootNavigator: Зміна статусу. Перекидаємо на ${targetRouteName}`);
      navigationRef.current.reset({
        index: 0,
        routes: [{ name: targetRouteName, params: targetParams }],
      });

      setHasNavigatedInitially(true);
      lastAuthStatus.current = currentAuthStatus;
      SplashScreen.hideAsync();
    }
    
  }, [session, loading, userRole, authError, isNavigationReady, hasNavigatedInitially]);

  return (
    <NavigationContainer
      ref={navigationRef}
      onReady={() => setNavigationReady(true)}
    >
      <Stack.Navigator
        screenOptions={{ headerShown: false, animation: "fade", animationDuration: 0 }}
        initialRouteName="SplashPlaceholder"
      >
         {/* ВАШІ МАРШРУТИ ЗАЛИШАЮТЬСЯ БЕЗ ЗМІН */}
        <Stack.Screen name="SplashPlaceholder" component={SplashPlaceholderScreen} />
        <Stack.Screen name="HomeScreen" component={HomeScreen} />
        <Stack.Screen name="LoginScreen" component={LoginScreen} />
        <Stack.Screen name="RegisterScreen" component={RegisterScreen} />
        <Stack.Screen name="Login" component={Login} />
        <Stack.Screen name="Register" component={Register} />
        <Stack.Screen name="ResetPasswordScreen" component={ResetPasswordScreen} />
        <Stack.Screen name="Patsient_Home" component={Patsient_Home} />
        <Stack.Screen name="Search" component={Search} />
        <Stack.Screen name="Faq" component={Faq} />
        <Stack.Screen name="Support" component={Support} />
        <Stack.Screen name="Review" component={Review} />
        <Stack.Screen name="ChooseSpecial" component={ChooseSpecial} />
        <Stack.Screen name="WriteReview" component={WriteReview} />
        <Stack.Screen name="Profile" component={Profile} />
        <Stack.Screen name="ConsultationTimePatient" component={ConsultationTimePatient} />
        <Stack.Screen name="PatientMessages" component={PatientMessages} />
        <Stack.Screen name="FeedbackModal" component={FeedbackModal} />
        <Stack.Screen name="Anketa_Settings" component={Anketa_Settings} />
        <Stack.Screen name="Profile_doctor" component={Profile_doctor} />
        <Stack.Screen name="Messege" component={Messege} />
        <Stack.Screen name="Faq_doctor" component={Faq_doctor} />
        <Stack.Screen name="Support_doctor" component={Support_doctor} />
        <Stack.Screen name="Rewiew_app" component={Rewiew_app} />
        <Stack.Screen name="ConsultationTime" component={ConsultationTime} />
        <Stack.Screen name="PrivacyPolice" component={PrivacyPolice} />
        <Stack.Screen name="PartnershipAgreementScreen" component={PartnershipAgreementScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}


export default function App() {
  const [appIsReady, setAppIsReady] = useState(false);

  useEffect(() => {
    async function prepare() {
      try {
        await Font.loadAsync({
          "Mont-Regular": require("./assets/Font/static/Montserrat-Regular.ttf"),
          "Mont-Medium": require("./assets/Font/static/Montserrat-Medium.ttf"),
          "Mont-Bold": require("./assets/Font/static/Montserrat-Bold.ttf"),
          "Mont-SemiBold": require("./assets/Font/static/Montserrat-SemiBold.ttf"),
        });
        console.log("App.js: Шрифти завантажені.");

        Notifications.setNotificationHandler({
          handleNotification: async () => ({
            shouldShowAlert: true,
            shouldPlaySound: true,
            shouldSetBadge: false,
          }),
        });

        if (Platform.OS === 'android') {
          await Notifications.setNotificationChannelAsync('default', {
            name: 'Загальні сповіщення',
            importance: Notifications.AndroidImportance.MAX,
            vibrationPattern: [0, 250, 250, 250],
            lightColor: '#FF231F7C',
            sound: 'default',
          });
          console.log("App.js: Android канал сповіщень 'default' налаштовано.");
        }

      } catch (e) {
        console.warn("App.js: Помилка завантаження шрифтів або ініціалізації:", e);
      } finally {
        setAppIsReady(true);
        console.log("App.js: appIsReady встановлено в true.");
      }
    }
    prepare();
  }, []);

  const onLayoutRootView = useCallback(async () => {
    if (appIsReady) {
    }
  }, [appIsReady]);

  if (!appIsReady) {
    console.log("App.js: Додаток ще не готовий, показуємо null (продовжується показ сплеш-екрану).");
    return null;
  }

  return (
    <View style={{ flex: 1 }} onLayout={onLayoutRootView}>
      <AuthProvider>
        <ConditionalDoctorProfileProvider>
          <RootNavigator />
        </ConditionalDoctorProfileProvider>
      </AuthProvider>
    </View>
  );
}

function ConditionalDoctorProfileProvider({ children }) {
  const { userRole, loading } = useAuth();

  if (loading || userRole === 'patient' || userRole === null) {
    return <>{children}</>;
  }

  if (userRole === 'doctor') {
    return (
      <DoctorProfileProvider>
        {children}
      </DoctorProfileProvider>
    );
  }

  return <>{children}</>;
}


const styles = StyleSheet.create({
  centeredContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#fff",
  },
});
