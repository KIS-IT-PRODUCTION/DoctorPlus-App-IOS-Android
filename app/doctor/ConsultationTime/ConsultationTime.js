import "react-native-url-polyfill/auto";
import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView, Dimensions,
  Alert, ActivityIndicator, SafeAreaView,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { supabase } from '../../../providers/supabaseClient';
import { LinearGradient } from 'expo-linear-gradient';
import { DateTime } from 'luxon';
import Icon from "../../../assets/icon.svg";
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { styles } from "./ConsultationTime.style";

const CONSULTATION_DURATION_MINUTES = 45;

const ConsultationTime = ({ route }) => {
  const navigation = useNavigation();
  const { t } = useTranslation();
  const doctorId = route.params?.doctorId;
  const insets = useSafeAreaInsets(); // <-- Отримуємо insets

  const [doctorAvailableSlots, setDoctorAvailableSlots] = useState({});
  const [scheduleData, setScheduleData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [doctorTimezone, setDoctorTimezone] = useState(null);

  const fetchDoctorTimezone = useCallback(async () => {
    const systemTimezone = DateTime.local().zoneName;
    if (!doctorId) {
      setDoctorTimezone(systemTimezone);
      return systemTimezone;
    }
    try {
      const { data, error } = await supabase
        .from('anketa_doctor').select('country_timezone').eq('user_id', doctorId).single();

      if (error && error.code !== "PGRST116") throw error;
      
      let tz = data?.country_timezone;
      if (!tz || !DateTime.local().setZone(tz).isValid) {
        tz = systemTimezone;
      }
      
      setDoctorTimezone(tz);
      return tz;
    } catch (err) {
      setDoctorTimezone(systemTimezone);
      return systemTimezone;
    }
  }, [doctorId]);

  const generateSchedule = useCallback((tz) => {
    if (!tz) return [];
    const schedule = [];
    const now = DateTime.local();
    const startOfToday = now.startOf('day');

    for (let i = 0; i < 14; i++) {
      const currentDay = startOfToday.plus({ days: i });
      const displayDate = currentDay.setZone(tz).toLocaleString(DateTime.DATE_FULL);
      const daySlots = [];

      for (let hour = 0; hour < 24; hour++) {
        const startTimeInDoctorTZ = currentDay.set({ hour, minute: 0, second: 0, millisecond: 0 }).setZone(tz, { keepLocalTime: true });

        if (!startTimeInDoctorTZ.isValid || startTimeInDoctorTZ < now) continue;

        const endTimeInDoctorTZ = startTimeInDoctorTZ.plus({ minutes: CONSULTATION_DURATION_MINUTES });
        const utcTime = startTimeInDoctorTZ.toUTC();
        const dateStringForDB = utcTime.toFormat('yyyy-MM-dd');
        const rawTimeForDB = utcTime.toFormat('HH:mm:ss');
        const slotId = `${dateStringForDB}-${rawTimeForDB}`;
        const displayTime = `${startTimeInDoctorTZ.toFormat('HH:mm')} - ${endTimeInDoctorTZ.toFormat('HH:mm')}`;

        daySlots.push({ time: displayTime, id: slotId, date: dateStringForDB, rawTime: rawTimeForDB });
      }
      if (daySlots.length > 0) {
        schedule.push({ displayDate: displayDate, slots: daySlots });
      }
    }
    return schedule;
  }, []);

  const fetchDoctorSchedule = useCallback(async () => {
    setLoading(true);
    try {
      const timezone = await fetchDoctorTimezone();
      if (!timezone) throw new Error("Timezone could not be determined.");
      if (!doctorId) {
        setScheduleData(generateSchedule(timezone));
        return;
      }
      
      const todayDateStringUTC = DateTime.utc().toFormat('yyyy-MM-dd');
      const { data, error } = await supabase
        .from('doctor_availability').select('date, time_slot').eq('doctor_id', doctorId)
        .gte('date', todayDateStringUTC);

      if (error) throw error;

      const fetchedSlots = {};
      if (Array.isArray(data)) {
        data.forEach(item => {
          if (item && item.date && item.time_slot) {
            fetchedSlots[`${item.date}-${item.time_slot}`] = true;
          }
        });
      }
      
      setDoctorAvailableSlots(fetchedSlots);
      setScheduleData(generateSchedule(timezone));
    } catch (err) {
      console.error("Error fetching doctor schedule:", err.message);
      Alert.alert(t('error_title'), t('failed_to_load_schedule'));
    } finally {
      setLoading(false);
    }
  }, [doctorId, t, generateSchedule, fetchDoctorTimezone]);
  
  useEffect(() => { fetchDoctorSchedule() }, [fetchDoctorSchedule]);

  const handleSlotPress = (slot) => {
    setDoctorAvailableSlots(prevSlots => {
      const newSlots = { ...prevSlots };
      if (newSlots[slot.id]) {
        delete newSlots[slot.id];
      } else {
        newSlots[slot.id] = true;
      }
      return newSlots;
    });
  };

  const saveDoctorAvailability = async () => {
    if (!doctorId) return Alert.alert(t('error_title'), t('doctor_id_missing'));
    setSaving(true);
    try {
      const slotsToInsert = Object.keys(doctorAvailableSlots).map(slotId => {
        const [date, time] = slotId.split(/-(?=[^-]*$)/);
        return { doctor_id: doctorId, date, time_slot: time };
      });

      const todayDateStringUTC = DateTime.utc().toFormat('yyyy-MM-dd');
      
      const { error: deleteError } = await supabase
        .from('doctor_availability').delete().eq('doctor_id', doctorId).gte('date', todayDateStringUTC);
      if (deleteError) throw deleteError;

      if (slotsToInsert.length > 0) {
        const { error: insertError } = await supabase.from('doctor_availability').insert(slotsToInsert);
        if (insertError) throw insertError;
      }

      Alert.alert(t('success_title'), t('schedule_saved_successfully'));
    } catch (err) {
      console.error("Error saving doctor availability:", err.message);
      Alert.alert(t('error_title'), `${t('failed_to_save_schedule')}: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const handleBackPress = () => navigation.goBack();

  if (loading) {
    return (
      <LinearGradient colors={['#F7F8FA', '#E8F2F8']} style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#0EB3EB" />
        <Text style={styles.loadingText}>{t('loading_schedule')}</Text>
      </LinearGradient>
    );
  }

  return (
    <LinearGradient colors={['#F7F8FA', '#E8F2F8']} style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
         <View style={styles.header}>
                <TouchableOpacity style={styles.backButton} onPress={handleBackPress}>
                  <Ionicons name="arrow-back" size={24} color="#000" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>{t("choose_consultation_time")}</Text>
                <View>
                  <Icon width={50} height={50} />
                </View>
              </View>

        <ScrollView contentContainerStyle={[
          styles.scrollViewContent,
          { paddingBottom: styles.footer.paddingBottom + styles.saveButton.paddingVertical * 2 + insets.bottom } // Динамічний paddingBottom
        ]}>
          {scheduleData.map((dayData, dayIndex) => (
            <View key={dayIndex} style={styles.dayCard}>
              <Text style={styles.dayHeader}>{dayData.displayDate}</Text>
              <View style={styles.slotsContainer}>
                {dayData.slots.map((slot) => {
                  const isSlotSelected = doctorAvailableSlots[slot.id];
                  return (
                    <TouchableOpacity 
                      key={slot.id} 
                      style={[
                          styles.timeSlotButton,
                          isSlotSelected ? styles.selectedSlot : styles.availableSlot,
                      ]}
                      onPress={() => handleSlotPress(slot)} 
                    >
                      <Text style={[
                          styles.timeSlotText,
                          isSlotSelected ? styles.selectedText : styles.availableText,
                      ]}>
                          {slot.time}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          ))}
        </ScrollView>
        
        <View style={[styles.footer, { paddingBottom: insets.bottom + 20 }]}> 
          <TouchableOpacity onPress={saveDoctorAvailability} disabled={saving}>
            <LinearGradient
                colors={['#0EB3EB', '#0A8BC2']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.saveButton}
            >
              {saving ? <ActivityIndicator color="#FFFFFF" /> : 
              <Text style={styles.saveButtonText}>{t('save_schedule')}</Text>}
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </LinearGradient>
  );
};


export default ConsultationTime;