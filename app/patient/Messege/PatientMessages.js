import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
  Alert,
  TouchableOpacity,
  SafeAreaView,
  Platform,
  Linking,
  Dimensions,
  StatusBar,
  AppState,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { supabase } from '../../../providers/supabaseClient';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import * as Notifications from 'expo-notifications';
import Icon from '../../../assets/icon.svg';
import FeedbackModal from "../../../components/FeedbackModal.js";
import { parseISO, format } from 'date-fns';
import { uk, enUS } from 'date-fns/locale';
import { styles } from './PatientMessege.style';

const { width, height } = Dimensions.get("window");
const scale = (size) => (width / 375) * size;
const verticalScale = (size) => (height / 812) * size;
const moderateScale = (size, factor = 0.5) => size + (scale(size) - size) * factor;

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

const INIT_PAYMENT_URL = 'https://yslchkbmupuyxgidnzrb.supabase.co/functions/v1/init-liqpay-payment';

const PatientMessages = () => {
  const { t, i18n } = useTranslation();
  const navigation = useNavigation();
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [currentPatientId, setCurrentPatientId] = useState(null);
  
  const [isFeedbackModalVisible, setIsFeedbackModalVisible] = useState(false);
  const [currentBookingIdForFeedback, setCurrentBookingIdForFeedback] = useState(null);
  
  const isFetchingRef = useRef(false); // <--- Запобігає паралельним та дублюючимся запитам
  const appState = useRef(AppState.currentState);

  const locale = i18n.language === 'uk' ? uk : enUS;

  const handleBackPress = () => navigation.goBack();

  const updateAppBadge = useCallback(async (count) => {
    try {
      await Notifications.setBadgeCountAsync(count);
    } catch (error) {
      console.error(error);
    }
  }, []);

  useEffect(() => {
    const getUserId = async () => {
      setLoading(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        setCurrentPatientId(user.id);
      } else {
        setLoading(false);
      }
    };
    getUserId();
  }, []);

  const fetchMessagesFromSupabase = useCallback(async (isSilent = false) => {
    if (!currentPatientId) {
      setLoading(false);
      setRefreshing(false);
      return;
    }
    
    // Блокуємо повторні виклики, якщо один вже виконується
    if (isFetchingRef.current) return;
    isFetchingRef.current = true;
    
    if (!isSilent) setLoading(true);
    
    try {
      const { data: notificationData, error: notificationError } = await supabase
        .from('patient_notifications')
        .select(`
          id, title, body, created_at, is_read, notification_type, data, booking_id,
          booking:patient_bookings (
              id, status, is_paid, meet_link, has_feedback_patient, 
              consultation_occurred_patient, booking_date, booking_time_slot,
              payment_status, status_meet, doctor_id
          )
        `)
        .eq('patient_id', currentPatientId)
        .order('created_at', { ascending: false });

      if (notificationError) throw notificationError;

      const unreadMessageIds = notificationData.filter(msg => !msg.is_read).map(msg => msg.id);
      if (unreadMessageIds.length > 0) {
        // Уникаємо виклику лісенера realtime при оновленні is_read
        await supabase.from('patient_notifications').update({ is_read: true }).in('id', unreadMessageIds);
      }

      const doctorIds = [...new Set(notificationData.map(msg => msg.booking?.doctor_id).filter(Boolean))];
      let doctorsMap = {};
      
      if (doctorIds.length > 0) {
        const { data: doctorsData } = await supabase
          .from('profiles')
          .select('id, full_name')
          .in('id', doctorIds);
          
        if (doctorsData) {
          doctorsData.forEach(d => { doctorsMap[d.id] = d.full_name; });
        }
      }

      const finalProcessedMessages = new Map();
      
      for (const msg of notificationData) {
        const bookingInfo = msg.booking;
        const bId = msg.booking_id;

        if (bId) {
          const isDeleted = !bookingInfo;

          const isConsultationCompleted = 
            bookingInfo?.status_meet === true || 
            bookingInfo?.consultation_occurred_patient === true || 
            msg.data?.status_meet === true || 
            msg.notification_type === 'consultation_completed';

          if (!finalProcessedMessages.has(bId) || new Date(msg.created_at) > new Date(finalProcessedMessages.get(bId).created_at)) {
            finalProcessedMessages.set(bId, {
              id: msg.id,
              title: msg.title,
              body: msg.body,
              created_at: msg.created_at,
              date: format(parseISO(msg.created_at), 'PPP', { locale }),
              time: format(parseISO(msg.created_at), 'p', { locale }),
              type: msg.notification_type,
              booking_id: bId,
              is_deleted: isDeleted,
              is_paid: bookingInfo?.is_paid ?? false,
              amount: msg.data?.amount ?? 1,
              meet_link: bookingInfo?.meet_link,
              booking_status: isDeleted ? 'cancelled' : bookingInfo?.status,
              payment_status: bookingInfo?.payment_status,
              has_feedback_patient: bookingInfo?.has_feedback_patient ?? false,
              consultation_occurred_patient: isConsultationCompleted,
              doctor_name: bookingInfo?.doctor_id ? doctorsMap[bookingInfo.doctor_id] : null,
              booking_date: bookingInfo?.booking_date,
              booking_time_slot: bookingInfo?.booking_time_slot,
            });
          }
        } else {
          finalProcessedMessages.set(msg.id, {
            id: msg.id,
            title: msg.title,
            body: msg.body,
            created_at: msg.created_at,
            date: format(parseISO(msg.created_at), 'PPP', { locale }),
            time: format(parseISO(msg.created_at), 'p', { locale }),
            type: msg.notification_type,
          });
        }
      }

      const finalMessages = Array.from(finalProcessedMessages.values())
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
      
      setMessages(finalMessages);
      await updateAppBadge(0);
    } catch (error) {
      Alert.alert(t('error'), `${t('failed_to_load_messages')}: ${error.message}`);
    } finally {
      setLoading(false); // ЗАВЖДИ знімаємо лоадер!
      setRefreshing(false);
      isFetchingRef.current = false; // Дозволяємо нові запити
    }
  }, [currentPatientId, t, locale, updateAppBadge]);

  useFocusEffect(useCallback(() => {
    if (currentPatientId) fetchMessagesFromSupabase(true);
  }, [currentPatientId, fetchMessagesFromSupabase]));

useEffect(() => {
  const subscription = AppState.addEventListener('change', nextAppState => {
    if (appState.current.match(/inactive|background/) && nextAppState === 'active') {
      // Скидаємо завислий реф — ключовий фікс!
      isFetchingRef.current = false;

      if (currentPatientId) {
        fetchMessagesFromSupabase(true);
      }
    }
    appState.current = nextAppState;
  });

  return () => subscription.remove();
}, [currentPatientId, fetchMessagesFromSupabase]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchMessagesFromSupabase(false);
  }, [fetchMessagesFromSupabase]);

  const handleHoldPayment = useCallback(async (bookingId) => {
    if (!bookingId) return;
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) throw new Error(t('auth_error'));

      const response = await fetch(INIT_PAYMENT_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
        body: JSON.stringify({ bookingId }),
      });

      const responseData = await response.json();
      if (!response.ok || !responseData.success) throw new Error(responseData.error || 'Failed to get payment data.');
      
      const { data, signature } = responseData;
      const liqPayUrl = 'https://www.liqpay.ua/api/3/checkout';
      const fullUrl = `${liqPayUrl}?data=${encodeURIComponent(data)}&signature=${encodeURIComponent(signature)}`;

      if (await Linking.canOpenURL(fullUrl)) {
        await Linking.openURL(fullUrl);
      } else {
        throw new Error(`${t('cannot_open_url')}: ${fullUrl}`);
      }
    } catch (error) {
      Alert.alert(t('error'), `Payment initialization failed: ${error.message}`);
    }
  }, [t]);

  const handleCancelBooking = useCallback((bookingId) => {
    Alert.alert(
      t('cancel_booking_title') || "Відмовитись від оплати?",
      t('cancel_booking_desc') || "Ви впевнені? Бронь буде скасовано, слот звільниться, а лікар отримає сповіщення.",
      [
        { text: t('no') || "Ні", style: "cancel" },
        { 
          text: t('yes') || "Так, скасувати", 
          style: "destructive",
          onPress: async () => {
            try {
              setLoading(true);
              const { data: { session } } = await supabase.auth.getSession();
              
              const response = await fetch('https://yslchkbmupuyxgidnzrb.supabase.co/functions/v1/notify-doctor-cancelled', {
                method: 'POST',
                headers: { 
                  'Content-Type': 'application/json',
                  'Authorization': `Bearer ${session?.access_token}` 
                },
                body: JSON.stringify({ bookingId })
              });

              if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || "Не вдалося скасувати бронь на сервері.");
              }

              Alert.alert(t('success') || "Успіх", t('booking_cancelled') || "Консультацію скасовано, слот звільнено.");
              fetchMessagesFromSupabase(true);
            } catch (error) {
              Alert.alert(t('error') || "Помилка", error.message);
            } finally {
              setLoading(false);
            }
          }
        }
      ]
    );
  }, [t, fetchMessagesFromSupabase]);
  
  const handleJoinMeet = useCallback(async (meetLink) => {
    if (!meetLink) return Alert.alert(t('error'), t('meet_link_missing'));
    try {
      if (await Linking.canOpenURL(meetLink)) await Linking.openURL(meetLink);
      else Alert.alert(t('error'), `${t('cannot_open_meet_link')}: ${meetLink}`);
    } catch (error) {
      Alert.alert(t('error'), `${t('error_opening_meet_link')}: ${error.message}`);
    }
  }, [t]);

  const handleDeepLink = useCallback(({ url }) => {
    setTimeout(() => fetchMessagesFromSupabase(true), 3000);
  }, [fetchMessagesFromSupabase]);

  const handleSubmitFeedback = useCallback(async (bookingId, consultationOccurred, consultationOnTime, starRating, feedbackText) => {
    try {
      if (!bookingId) throw new Error("Booking ID is required.");
      
      const { error } = await supabase.from('patient_bookings').update({
        consultation_occurred_patient: true,
        consultation_on_time_patient: consultationOnTime,
        consultation_rating_patient: starRating,
        consultation_feedback_patient: feedbackText,
        has_feedback_patient: true,
      }).eq('id', bookingId);

      if (error) throw error;
      
      Alert.alert(t('success'), t('feedback_modal.feedback_submitted_successfully') || 'Відгук успішно збережено!');
      setIsFeedbackModalVisible(false);
      fetchMessagesFromSupabase(true);
    } catch (error) {
      Alert.alert(t('error'), `${t('failed_to_submit_feedback')}: ${error.message}`);
    }
  }, [t, fetchMessagesFromSupabase]);

  useEffect(() => {
    if (!currentPatientId) return;

    const sub = Notifications.addNotificationReceivedListener(() => fetchMessagesFromSupabase(true));
    const resSub = Notifications.addNotificationResponseReceivedListener(() => fetchMessagesFromSupabase(true));
    const linkSub = Linking.addEventListener('url', handleDeepLink);

    const notificationsSubscription = supabase
      .channel('realtime_patient_notifs')
      .on(
        'postgres_changes', { event: '*', schema: 'public', table: 'patient_notifications', filter: `patient_id=eq.${currentPatientId}` },
        () => fetchMessagesFromSupabase(true)
      ).subscribe();

    const bookingsSubscription = supabase
      .channel('realtime_patient_books')
      .on(
        'postgres_changes', { event: '*', schema: 'public', table: 'patient_bookings', filter: `patient_id=eq.${currentPatientId}` },
        () => fetchMessagesFromSupabase(true)
      ).subscribe();

    return () => {
      sub.remove();
      resSub.remove();
      linkSub.remove();
      supabase.removeChannel(notificationsSubscription);
      supabase.removeChannel(bookingsSubscription);
    };
  }, [currentPatientId, fetchMessagesFromSupabase, handleDeepLink]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor="#F5F7FA" />
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={handleBackPress}>
          <Ionicons name="arrow-back" size={moderateScale(24)} color="#0EB3EB" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t('header_title')}</Text>
        <View style={styles.headerIconContainer}>
          <Icon width={moderateScale(50)} height={moderateScale(50)} />
        </View>
      </View>
      
      {loading ? (
        <View style={styles.loadingOverlay}><ActivityIndicator size="large" color="#0EB3EB" /></View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.messageList}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#0EB3EB" />}
        >
       {messages.length === 0 ? (
            <View style={styles.emptyMessagesContainer}>
                <Text style={styles.emptyMessagesText}>{t("patient_messages_screen.no_messages")}</Text>
                <Text style={styles.emptyMessagesSubText}>{t("patient_messages_screen.waiting_for_updates")}</Text>
            </View>
          ) : (
            messages.map((message) => {
              const isAdminAnnouncement = message.type === 'admin_announcement';
              const isCancelledByPatient = message.type === 'cancelled_by_patient';
              
              const isPaid = message.is_paid;
              const isHeld = message.payment_status === 'hold_wait';
              const isRejected = message.booking_status === 'rejected';
              const isCompleted = message.consultation_occurred_patient; 

              const showPayButton = !isAdminAnnouncement && message.booking_status === 'confirmed' && !isPaid && !isHeld && !isCancelledByPatient;
              const showJoinMeetButton = !isAdminAnnouncement && (isPaid || isHeld) && message.meet_link && !isCompleted && !isCancelledByPatient;
              const showFeedbackButton = isPaid && isCompleted && !message.has_feedback_patient && !isCancelledByPatient;
              
              let cardStyle = [styles.messageCard];
              if (isAdminAnnouncement) cardStyle.push(styles.messageCardAdmin);
              else if (isCancelledByPatient) cardStyle.push(styles.messageCardRejected);
              else if (isCompleted) cardStyle.push(styles.messageCardCompleted);
              else if (isRejected) cardStyle.push(styles.messageCardRejected);
              else if (isPaid) cardStyle.push(styles.messageCardPaid);
              else if (isHeld) cardStyle.push(styles.messageCardHeld);
              else if (message.booking_status === 'confirmed') cardStyle.push(styles.messageCardConfirmed);
              else cardStyle.push(styles.messageCardRead);

              let displayTitle = message.title;
              let displayBody = message.body;

              if (isCancelledByPatient) {
                 displayTitle = t('cancelled_by_you_title') || 'Скасовано вами ❌';
              } else if (isCompleted && !isAdminAnnouncement) {
                 displayTitle = t('consultation_completed_title') || 'Консультацію завершено ✅';
                 
                 let formattedDate = '';
                 if (message.booking_date) {
                    const [y, m, d] = message.booking_date.split('-');
                    formattedDate = `${d}.${m}.${y}`;
                 }
                 const formattedTime = message.booking_time_slot ? message.booking_time_slot.slice(0, 5) : '';
                 const docName = message.doctor_name || 'лікарем';
                 
                 displayBody = `Ви успішно завершили консультацію з ${docName} ${formattedDate} о ${formattedTime}.`;
              }

              return (
                <View key={message.id} style={styles.messageGroup}>
                  <View style={styles.dateAndTimestamp}>
                    <Text style={styles.dateText}>{message.date}</Text>
                    <Text style={styles.timestampText}>{message.time}</Text>
                  </View>
                  <View style={cardStyle}>
                    <Text style={styles.cardTitle}>{displayTitle}</Text>
                    <Text style={styles.cardText}>{displayBody}</Text>
                    
                    {isAdminAnnouncement && (
                      <View style={styles.adminMessageIndicator}>
                        <Ionicons name="information-circle-outline" size={moderateScale(18)} color="#2196F3" />
                        <Text style={styles.adminMessageText}>{t('admin_announcement_label')}</Text>
                      </View>
                    )}
                    
                    {!isAdminAnnouncement && (
                      <>
                        {showPayButton && (
                          <View>
                            <TouchableOpacity style={styles.payButton} onPress={() => handleHoldPayment(message.booking_id)}>
                              <Text style={styles.payButtonText}>{t('pay_and_hold_funds')}</Text>
                            </TouchableOpacity>
                            
                            <TouchableOpacity 
                              style={styles.cancelPaymentContainer} 
                              onPress={() => handleCancelBooking(message.booking_id)}
                            >
                              <Text style={styles.cancelPaymentText}>{t('cancel_payment') || "відмовитись від оплати"}</Text>
                            </TouchableOpacity>
                          </View>
                        )}
                        
                        {isHeld && !isPaid && !isCompleted && !isCancelledByPatient && (
                          <View style={styles.heldInfoContainer}>
                            <Ionicons name="lock-closed-outline" size={moderateScale(16)} color="#FFA000" />
                            <Text style={styles.heldInfoText}>
                              {t('funds_are_held')}
                            </Text>
                          </View>
                        )}

                        {showJoinMeetButton && 
                          <TouchableOpacity style={styles.joinMeetButton} onPress={() => handleJoinMeet(message.meet_link)}>
                            <Ionicons name="videocam-outline" size={moderateScale(20)} color="#FFFFFF" style={styles.joinMeetIcon} />
                            <Text style={styles.joinMeetButtonText}>{t('join_meet_call')}</Text>
                          </TouchableOpacity>
                        }
                        
                        {showFeedbackButton && 
                          <TouchableOpacity 
                            style={styles.feedbackButton} 
                            onPress={() => { 
                                setCurrentBookingIdForFeedback(message.booking_id); 
                                setIsFeedbackModalVisible(true); 
                            }}
                          >
                            <Ionicons name="star-outline" size={20} color="#FFF" style={{marginRight: 8}}/>
                            <Text style={styles.feedbackButtonText}>{t('leave_feedback_button') || "Залишити відгук"}</Text>
                          </TouchableOpacity>
                        }

                        {message.has_feedback_patient && !isCancelledByPatient && (
                          <View style={styles.feedbackLeftButton}>
                             <Ionicons name="checkmark-circle" size={18} color="#757575" style={{marginRight: 6}} />
                             <Text style={styles.feedbackLeftButtonText}>{t('feedback_left') || "Відгук залишено"}</Text>
                          </View>
                        )}

                        {isPaid && !showFeedbackButton && !message.has_feedback_patient && !isCompleted && !isCancelledByPatient && (
                          <View style={styles.paidButton}>
                            <Text style={styles.paidButtonText}>{t('paid_successfully')}</Text>
                          </View>
                        )}
                      </>
                    )}
                    <View style={styles.messageActionsRow}>
                      <Text style={styles.readStatusText}>{t('read')}</Text>
                    </View>
                  </View>
                </View>
              );
            })
          )}
        </ScrollView>
      )}
      
      <FeedbackModal 
        isVisible={isFeedbackModalVisible} 
        onClose={() => setIsFeedbackModalVisible(false)} 
        onSubmit={handleSubmitFeedback} 
        initialBookingId={currentBookingIdForFeedback} 
      />
    </SafeAreaView>
  );
}

export default PatientMessages;
