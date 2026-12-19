import React, { useEffect, useState, useCallback, useRef } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  SafeAreaView,
  Alert,
  ActivityIndicator,
  Dimensions,
  Platform,
  RefreshControl,
  TextInput,
  Linking,
  StatusBar,
  Modal,
  KeyboardAvoidingView,
  TouchableWithoutFeedback,
  Keyboard,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Icon from "../../../assets/icon.svg";
import { useNavigation, useFocusEffect } from "@react-navigation/native";
import { useTranslation } from "react-i18next";
import * as Notifications from "expo-notifications";
import { supabase } from "../../../providers/supabaseClient";
import { parseISO, format } from "date-fns";
import { uk, enUS } from "date-fns/locale";
import ConsultationCompletionModal from "../../../components/ConsultationCompletionModal";
import { styles } from "./Messege.style";

const { width } = Dimensions.get("window");
const moderateScale = (size, factor = 0.5) => size + (((width / 375) * size) - size) * factor;

export default function DoctorMessages() {
  const navigation = useNavigation();
  const { t, i18n } = useTranslation();

  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [currentDoctorUserId, setCurrentDoctorUserId] = useState(null);
  const [doctorFullName, setDoctorFullName] = useState(t("doctor"));
  
  const [loadingCompletion, setLoadingCompletion] = useState(false);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [selectedMessageForCompletion, setSelectedMessageForCompletion] = useState(null);

  const [isFeedbackModalVisible, setIsFeedbackModalVisible] = useState(false);
  const [feedbackMessageRef, setFeedbackMessageRef] = useState(null);
  const [feedbackConducted, setFeedbackConducted] = useState(true);
  const [feedbackOnTime, setFeedbackOnTime] = useState(true);
  const [feedbackText, setFeedbackText] = useState("");
  const [submittingFeedback, setSubmittingFeedback] = useState(false);

  const notificationReceivedListener = useRef(null);
  const locale = i18n.language === "uk" ? uk : enUS;
  
  const handleBackPress = () => {
    navigation.goBack();
  };

  const fetchMessagesFromSupabase = useCallback(
    async (doctorUserId, isRefreshing = false) => {
      if (!doctorUserId) {
        if (!isRefreshing) setLoading(false);
        else setRefreshing(false);
        return;
      }

      if (!isRefreshing) setLoading(true);
      else setRefreshing(true);

      try {
        const { data: doctorNotifications, error: doctorError } = await supabase
          .from("doctor_notifications")
          .select("*, booking_id")
          .eq("doctor_id", doctorUserId)
          .order("created_at", { ascending: false });

        if (doctorError) throw doctorError;

        const unreadIds = doctorNotifications
          .filter((n) => !n.is_read)
          .map((n) => n.id);

        if (unreadIds.length > 0) {
          await supabase
            .from("doctor_notifications")
            .update({ is_read: true })
            .in("id", unreadIds);
        }

        const bookingIds = doctorNotifications
          .map((n) => n.booking_id || n.data?.booking_id)
          .filter((id) => id);

        let bookingsMap = {};
        if (bookingIds.length > 0) {
          const { data: freshBookings } = await supabase
            .from("patient_bookings")
            .select("id, meet_link, status, is_paid, status_meet, doctor_feedback, consultation_conducted, consultation_started_on_time, patient_id, booking_date, booking_time_slot, consultation_duration_minutes")
            .in("id", bookingIds);

          if (freshBookings) {
            freshBookings.forEach((b) => {
              bookingsMap[b.id] = b;
            });
          }
        }

        const formattedMessages = [];
        const processedBookingIds = new Set();

        doctorNotifications.forEach((notif) => {
          const rawData = notif.data || {};
          const bookingId = notif.booking_id || rawData.booking_id;
          
          if (bookingId) {
            if (processedBookingIds.has(bookingId)) {
                return; 
            }
            processedBookingIds.add(bookingId);
          }

          const messageType = rawData.type || notif.notification_type || "general";
          const freshBooking = bookingId ? (bookingsMap[bookingId] || {}) : {};
          
          const actualStatus = freshBooking.status || rawData.status || "pending";
          const actualMeetLink = freshBooking.meet_link || rawData.meet_link || "";
          const actualIsPaid = freshBooking.is_paid !== undefined ? freshBooking.is_paid : rawData.is_paid;
          const actualStatusMeet = freshBooking.status_meet !== undefined ? freshBooking.status_meet : rawData.status_meet;
          const actualDoctorFeedback = freshBooking.doctor_feedback !== undefined ? freshBooking.doctor_feedback : rawData.doctor_feedback;

          let formattedDate = "", formattedTime = "";
          try {
            const createdAtDate = parseISO(notif.created_at);
            formattedDate = format(createdAtDate, "PPP", { locale });
            formattedTime = format(createdAtDate, "p", { locale });
          } catch (dateError) {
            const d = new Date(notif.created_at);
            formattedDate = d.toLocaleDateString();
            formattedTime = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
          }

          formattedMessages.push({
            id: notif.id,
            title: notif.title,
            body: notif.body,
            date: formattedDate,
            time: formattedTime,
            type: messageType,
            rawData: { 
                ...rawData, 
                ...freshBooking,
                status: actualStatus, 
                meet_link: actualMeetLink,
                is_paid: actualIsPaid,
                messageType: messageType,
                booking_id: bookingId,
                status_meet: actualStatusMeet,
                doctor_feedback: actualDoctorFeedback
            },
            meetLinkInput: actualMeetLink,
            booking_id: bookingId,
          });
        });

        setMessages(formattedMessages);
        await Notifications.setBadgeCountAsync(0);
      } catch (error) {
        Alert.alert(t("error"), error.message);
      } finally {
        if (!isRefreshing) setLoading(false);
        else setRefreshing(false);
      }
    },
    [t, i18n.language, locale]
  );

  const onRefresh = useCallback(() => {
    if (currentDoctorUserId) fetchMessagesFromSupabase(currentDoctorUserId, true);
    else setRefreshing(false);
  }, [currentDoctorUserId, fetchMessagesFromSupabase]);

  useEffect(() => {
    const getDoctorData = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        setCurrentDoctorUserId(user.id);
        const { data: doctorProfile } = await supabase.from("profile_doctor").select("full_name").eq("user_id", user.id).single();
        if (doctorProfile?.full_name) setDoctorFullName(doctorProfile.full_name);
      }
    };
    getDoctorData();
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (currentDoctorUserId) fetchMessagesFromSupabase(currentDoctorUserId);
      Notifications.setBadgeCountAsync(0);
    }, [currentDoctorUserId, fetchMessagesFromSupabase])
  );

  useEffect(() => {
    notificationReceivedListener.current = Notifications.addNotificationReceivedListener(() => {
      if (currentDoctorUserId) fetchMessagesFromSupabase(currentDoctorUserId, true);
    });
    return () => {
      if (notificationReceivedListener.current) Notifications.removeNotificationSubscription(notificationReceivedListener.current);
    };
  }, [currentDoctorUserId, fetchMessagesFromSupabase]);

  const updateBookingStatusAndNotify = useCallback(async (message, newStatus) => {
      let bookingId = message.booking_id;
      let patientId = message.rawData.patient_id;
      
      setMessages(prev => prev.map(m => m.id === message.id ? { 
          ...m, 
          rawData: { ...m.rawData, status: newStatus },
          is_read: true 
      } : m));

      if (!bookingId || !currentDoctorUserId) return Alert.alert(t("error"), t("invalid_booking_data_for_update"));

      let { booking_date, booking_time_slot, consultation_duration_minutes } = message.rawData;

      if (!patientId || !booking_date || !booking_time_slot) {
         const { data: bd } = await supabase.from('patient_bookings').select('*').eq('id', bookingId).single();
         if (bd) {
            patientId = bd.patient_id;
            booking_date = bd.booking_date;
            booking_time_slot = bd.booking_time_slot;
            consultation_duration_minutes = bd.consultation_duration_minutes;
         }
      }

      try {
        await supabase.from("patient_bookings").update({ status: newStatus }).eq("id", bookingId);

        if (newStatus === "rejected") {
          const { data: doc } = await supabase.from("profile_doctor").select("doctor_points").eq("user_id", currentDoctorUserId).single();
          if (doc) {
             await supabase.from("profile_doctor").update({ doctor_points: Math.max(0, (doc.doctor_points || 0) - 50) }).eq("user_id", currentDoctorUserId);
          }
        }

        const { data: { session } } = await supabase.auth.getSession();
        
        const payload = {
          booking: {
            id: bookingId,
            patient_id: patientId,
            doctor_id: currentDoctorUserId,
            status: newStatus,
            booking_date, booking_time_slot, consultation_duration_minutes,
            amount: 0, is_paid: false, meet_link: null
          },
          doctor_name: doctorFullName,
        };
        
        if (newStatus === 'confirmed') {
            const { data: bDetails } = await supabase.from("patient_bookings").select("amount, is_paid, meet_link").eq("id", bookingId).maybeSingle();
            if (bDetails) {
                payload.booking.amount = bDetails.amount;
                payload.booking.is_paid = bDetails.is_paid;
                payload.booking.meet_link = bDetails.meet_link;
            }
        }

        await fetch("https://yslchkbmupuyxgidnzrb.supabase.co/functions/v1/handle-booking-status-update", {
            method: "POST",
            headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` },
            body: JSON.stringify(payload),
        });

        Alert.alert(t("success"), newStatus === "confirmed" ? t("booking_confirmed_successfully_message") : t("booking_rejected_successfully_message"));
        fetchMessagesFromSupabase(currentDoctorUserId);

      } catch (error) {
        Alert.alert(t("error"), error.message);
        fetchMessagesFromSupabase(currentDoctorUserId);
      }
  }, [t, currentDoctorUserId, doctorFullName, fetchMessagesFromSupabase]);

  const handleConfirmBooking = (msg) => {
    Alert.alert(t("confirm_booking_title"), t("confirm_booking_message_doctor"), [
      { text: t("cancel"), style: "cancel" },
      { text: t("confirm"), onPress: () => updateBookingStatusAndNotify(msg, "confirmed") },
    ]);
  };

  const handleRejectBooking = (msg) => {
    Alert.alert(t("reject_booking_title"), t("reject_booking_message_doctor"), [
      { text: t("cancel"), style: "cancel" },
      { text: t("reject"), onPress: () => updateBookingStatusAndNotify(msg, "rejected") },
    ]);
  };

  const handleSendMeetLink = async (message) => {
    const meetLink = message.meetLinkInput;
    if (!meetLink || !meetLink.trim().startsWith("https://")) return Alert.alert(t("error"), t("invalid_meet_link_format"));

    const bookingId = message.booking_id;
    setMessages(prev => prev.map(m => m.id === message.id ? { ...m, rawData: { ...m.rawData, meet_link: meetLink } } : m));

    try {
        await supabase.from("patient_bookings").update({ meet_link: meetLink }).eq("id", bookingId);
        
        const { data: { session } } = await supabase.auth.getSession();
        await fetch("https://yslchkbmupuyxgidnzrb.supabase.co/functions/v1/send-meet-link-notification", {
            method: "POST",
            headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` },
            body: JSON.stringify({
                type: "meet_link_update",
                patient_id: message.rawData.patient_id,
                booking_id: bookingId,
                meet_link: meetLink,
                doctor_name: doctorFullName,
                booking_date: message.rawData.booking_date,
                booking_time_slot: message.rawData.booking_time_slot,
            }),
        });

        Alert.alert(t("success"), t("meet_link_sent_successfully"));
        fetchMessagesFromSupabase(currentDoctorUserId);
    } catch (e) {
        Alert.alert(t("error"), e.message);
    }
  };

  const handleCompleteConsultation = (message) => {
    setSelectedMessageForCompletion(message);
    setIsModalVisible(true);
  };

  const handleModalSubmit = async (data) => {
      setLoadingCompletion(true);
      try {
          const { data: { session } } = await supabase.auth.getSession();
          const msg = selectedMessageForCompletion;
          const bookingId = msg.booking_id || msg.rawData.booking_id;
          
          if (!bookingId) throw new Error("Booking ID is missing");

          const { error: dbError } = await supabase
            .from("patient_bookings")
            .update({
                status_meet: true,
                consultation_ended_at: new Date().toISOString(),
                consultation_conducted: data.conducted,
                consultation_started_on_time: data.onTime,
                doctor_feedback: data.feedback
            })
            .eq("id", bookingId);

          if (dbError) throw dbError;
          
          await fetch("https://yslchkbmupuyxgidnzrb.supabase.co/functions/v1/send-meet-link-notification", {
              method: "POST",
              headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` },
              body: JSON.stringify({
                  type: "consultation_completed",
                  booking_id: bookingId,
                  patient_id: msg.rawData.patient_id,
                  doctor_name: doctorFullName,
                  booking_date: msg.rawData.booking_date,
                  booking_time_slot: msg.rawData.booking_time_slot,
                  ...data
              }),
          });
          
          Alert.alert(t("success"), t("consultation_completed_successfully"));
          
          setMessages(prev => prev.map(m => m.id === msg.id ? { 
              ...m, 
              rawData: { 
                  ...m.rawData, 
                  status_meet: true,
                  doctor_feedback: data.feedback 
              } 
          } : m));

          fetchMessagesFromSupabase(currentDoctorUserId);
      } catch (e) {
          Alert.alert(t("error"), e.message);
      } finally {
          setLoadingCompletion(false);
          setIsModalVisible(false);
      }
  };

  const openFeedbackModal = (message) => {
    setFeedbackMessageRef(message);
    setFeedbackConducted(true);
    setFeedbackOnTime(true);
    setFeedbackText("");
    setIsFeedbackModalVisible(true);
  };

  const submitFeedbackData = async () => {
    if (!feedbackMessageRef) return;
    setSubmittingFeedback(true);
    
    const bookingId = feedbackMessageRef.booking_id || feedbackMessageRef.rawData.booking_id;
    const finalFeedbackText = feedbackText.trim() === "" ? " " : feedbackText.trim();

    try {
      const { error } = await supabase
        .from("patient_bookings")
        .update({
          consultation_conducted: feedbackConducted,
          consultation_started_on_time: feedbackOnTime,
          doctor_feedback: finalFeedbackText
        })
        .eq("id", bookingId);

      if (error) throw error;

      setMessages(prev => prev.map(m => m.id === feedbackMessageRef.id ? {
          ...m,
          rawData: { 
              ...m.rawData, 
              consultation_conducted: feedbackConducted,
              consultation_started_on_time: feedbackOnTime,
              doctor_feedback: finalFeedbackText 
          }
      } : m));

      Alert.alert(t("success"), "Відгук успішно збережено!");
      setIsFeedbackModalVisible(false);
    } catch (err) {
      Alert.alert(t("error"), err.message);
    } finally {
      setSubmittingFeedback(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor="#f0f2f5" />
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={handleBackPress}>
          <Ionicons name="arrow-back" size={moderateScale(24)} color="#0EB3EB" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t("messages_screen.header_title")}</Text>
        <View style={{ width: 48 }}><Icon width={moderateScale(40)} height={moderateScale(40)} /></View>
      </View>

      {loading && !refreshing ? (
        <View style={styles.loadingContainer}><ActivityIndicator size="large" color="#0EB3EB" /></View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.messageList}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#0EB3EB" />}
          keyboardShouldPersistTaps="handled" 
        >
          {messages.length === 0 ? (
            <View style={styles.emptyMessagesContainer}>
               <Text style={styles.emptyMessagesText}>{t("messages_screen.no_messages")}</Text>
               <Text style={styles.emptyMessagesSubText}>{t("messages_screen.waiting_for_bookings")}</Text>
            </View>
          ) : (
            messages.map((message) => {
              const { status, type, is_paid, meet_link, status_meet, messageType, doctor_feedback } = message.rawData;
              
              const isPaymentMsg = messageType === "payment_hold" || type === "payment_hold";
              const isPending = type === "new_booking" && status === "pending";
              const isConfirmed = status === "confirmed";
              const isRejected = status === "rejected";
              const isAdminAnnouncement = type === "admin_announcement";
              const isCompleted = status_meet === true;
              const isHeld = status === "hold_wait" || isPaymentMsg;
              
              const canInteractWithLink = (is_paid === true || isHeld) && !isCompleted && !isRejected && !isPaymentMsg;

              let cardStyle = [styles.messageCard];
              if (isAdminAnnouncement) cardStyle.push(styles.messageCardAdmin);
              else if (isRejected) cardStyle.push(styles.messageCardRejected);
              else if (isCompleted) cardStyle.push(styles.messageCardCompleted);
              else if (isPaymentMsg) cardStyle.push({ borderLeftColor: '#4CAF50', borderLeftWidth: 5, backgroundColor: '#F1F8E9' });
              else if (is_paid || isConfirmed) cardStyle.push(styles.messageCardConfirmed);

              return (
                <View key={message.id} style={styles.messageGroup}>
                  <View style={styles.dateAndTimestamp}>
                    <Text style={styles.dateText}>{message.date}</Text>
                    <Text style={styles.timestampText}>{message.time}</Text>
                  </View>

                  <View style={cardStyle}>
                    <Text style={styles.messageTitle}>{message.title}</Text>
                    <Text style={styles.messageBody}>{message.body}</Text>

                    {!isAdminAnnouncement && (
                        <>
                            {isPending && (
                                  <View style={styles.bookingActionButtons}>
                                        <TouchableOpacity 
                                            style={[
                                                styles.actionButtonContainer, 
                                                { 
                                                    backgroundColor: '#4CAF50', 
                                                    paddingVertical: 12, // Додаємо висоту кнопці
                                                    alignItems: 'center', 
                                                    justifyContent: 'center' 
                                                }
                                            ]} 
                                            onPress={() => handleConfirmBooking(message)}
                                        >
                                            <Text style={styles.actionButtonText} adjustsFontSizeToFit numberOfLines={1}>
                                                {t("confirm")}
                                            </Text>
                                        </TouchableOpacity>
                                        
                                        <TouchableOpacity 
                                            style={[
                                                styles.actionButtonContainer, 
                                                { 
                                                    backgroundColor: '#D32F2F', 
                                                    paddingVertical: 12, // Додаємо висоту кнопці
                                                    alignItems: 'center', 
                                                    justifyContent: 'center' 
                                                }
                                            ]} 
                                            onPress={() => handleRejectBooking(message)}
                                        >
                                            <Text style={styles.actionButtonText} adjustsFontSizeToFit numberOfLines={1}>
                                                {t("reject")}
                                            </Text>
                                        </TouchableOpacity>
                                  </View>
                              )}
                             {canInteractWithLink && (
                                 <View style={styles.meetLinkInputContainer}>
                                      <TextInput 
                                         style={styles.meetLinkInput}
                                         placeholder={t("enter_meet_link_placeholder")}
                                         value={message.meetLinkInput}
                                         onChangeText={(text) => setMessages(prev => prev.map(m => m.id === message.id ? { ...m, meetLinkInput: text } : m))}
                                         autoCapitalize="none"
                                      />
                                      <TouchableOpacity style={styles.sendMeetLinkButton} onPress={() => handleSendMeetLink(message)}>
                                          <Ionicons name="send" size={18} color="#FFF" />
                                      </TouchableOpacity>
                                 </View>
                             )}

                             {meet_link && meet_link.length > 5 && !isCompleted && !isRejected && !isPaymentMsg && (
                                <TouchableOpacity style={[styles.meetLinkButton, { backgroundColor: '#34A853' }]} onPress={() => Linking.openURL(meet_link)}>
                                    <Ionicons name="videocam-outline" size={20} color="#FFF" style={{marginRight: 8}}/>
                                    <Text style={styles.meetLinkButtonText}>{t("join_meet")}</Text>
                                </TouchableOpacity>
                             )}

                             {canInteractWithLink && meet_link && meet_link.length > 5 && (
                                 <TouchableOpacity style={[styles.completeConsultationButton, { backgroundColor: '#FFC107' }]} onPress={() => handleCompleteConsultation(message)}>
                                      <Text style={styles.completeConsultationButtonText}>{t("complete_consultation")}</Text>
                                 </TouchableOpacity>
                             )}

                             {isCompleted && (
                                 <>
                                     <View style={styles.consultationCompletedIndicator}>
                                         <Ionicons name="checkmark-done-circle" size={18} color="#00897B" />
                                         <Text style={styles.consultationCompletedText}>{t("consultation_completed_indicator")}</Text>
                                     </View>
                                     {!doctor_feedback ? (
                                         <TouchableOpacity style={styles.leaveFeedbackButton} onPress={() => openFeedbackModal(message)}>
                                             <Text style={styles.leaveFeedbackButtonText}>{t("leave_feedback")}</Text>
                                         </TouchableOpacity>
                                     ) : (
                                         <View style={styles.feedbackLeftButton}>
                                             <Ionicons name="checkmark-circle" size={18} color="#757575" />
                                             <Text style={styles.feedbackLeftButtonText}>{t("feedback_left")}</Text>
                                         </View>
                                     )}
                                 </>
                             )}
                        </>
                    )}
                  </View>
                </View>
              );
            })
          )}
        </ScrollView>
      )}

      <Modal visible={isFeedbackModalVisible} transparent animationType="fade" onRequestClose={() => setIsFeedbackModalVisible(false)}>
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          <KeyboardAvoidingView style={styles.modalOverlay} behavior={Platform.OS === "ios" ? "padding" : "height"}>
            <View style={styles.modalContent}>
              <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
                <Text style={styles.modalTitle}>{t("consultation_feedback")}</Text>
                <Text style={styles.questionText}>{t("did_consultation_occur")}</Text>
                <View style={styles.optionsRow}>
                  <TouchableOpacity style={[styles.optionBtn, feedbackConducted && styles.optionBtnActive]} onPress={() => setFeedbackConducted(true)}>
                    <Text style={[styles.optionText, feedbackConducted && styles.optionTextActive]}>{t("yes")}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={[styles.optionBtn, !feedbackConducted && styles.optionBtnActive]} onPress={() => setFeedbackConducted(false)}>
                    <Text style={[styles.optionText, !feedbackConducted && styles.optionTextActive]}>{t("no")}</Text>
                  </TouchableOpacity>
                </View>
                <Text style={styles.questionText}>{t("did_start_on_time")}</Text>
                <View style={styles.optionsRow}>
                  <TouchableOpacity style={[styles.optionBtn, feedbackOnTime && styles.optionBtnActive]} onPress={() => setFeedbackOnTime(true)}>
                    <Text style={[styles.optionText, feedbackOnTime && styles.optionTextActive]}>{t("yes")}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={[styles.optionBtn, !feedbackOnTime && styles.optionBtnActive]} onPress={() => setFeedbackOnTime(false)}>
                    <Text style={[styles.optionText, !feedbackOnTime && styles.optionTextActive]}>{t("no")}</Text>
                  </TouchableOpacity>
                </View>
                <TextInput style={styles.modalTextInput} placeholder={t("feedback_placeholder")} value={feedbackText} onChangeText={setFeedbackText} multiline />
                <View style={styles.modalActions}>
                  <TouchableOpacity style={styles.modalCancelBtn} onPress={() => setIsFeedbackModalVisible(false)} disabled={submittingFeedback}>
                    <Text style={styles.modalCancelText}>{t("cancel")}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.modalSubmitBtn} onPress={submitFeedbackData} disabled={submittingFeedback}>
                    {submittingFeedback ? <ActivityIndicator size="small" color="#FFF" /> : <Text style={styles.modalSubmitText}>{t("submit")}</Text>}
                  </TouchableOpacity>
                </View>
              </ScrollView>
            </View>
          </KeyboardAvoidingView>
        </TouchableWithoutFeedback>
      </Modal>

      <ConsultationCompletionModal isVisible={isModalVisible} onClose={() => setIsModalVisible(false)} onSubmit={handleModalSubmit} isLoading={loadingCompletion} />
    </SafeAreaView>
  );
}