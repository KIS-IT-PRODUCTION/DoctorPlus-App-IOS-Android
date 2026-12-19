// components/SpecializationModal.js
import React, { useMemo } from "react";
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  ActivityIndicator,
  FlatList,
  StyleSheet,
  Dimensions,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { getSpecName } from "../app/doctor/constant/specializations.js"; // Перевірте правильність шляху

const { width, height } = Dimensions.get("window");
const scale = (size) => (width / 375) * size;
const verticalScale = (size) => (height / 812) * size;
const moderateScale = (size, factor = 0.5) => size + (scale(size) - size) * factor;

const SpecializationModal = ({
  visible,
  onClose,
  onSelect,
  specializations,
  loading,
  error,
  onRetry,
  t,
  language,
}) => {
  
const sortedSpecializations = useMemo(() => {
    if (!specializations || specializations.length === 0) return [];
    
    return [...specializations].sort((a, b) => {
      // Перевіряємо, чи існує поле, і перетворюємо його на число (на випадок, якщо БД віддає рядок)
      const orderA = (a.display_order !== undefined && a.display_order !== null) ? Number(a.display_order) : 999999;
      const orderB = (b.display_order !== undefined && b.display_order !== null) ? Number(b.display_order) : 999999;
      
      return orderA - orderB;
    });
  }, [specializations]);

  const renderItem = ({ item }) => (
    <TouchableOpacity style={styles.specializationGridItem} onPress={() => onSelect(item)}>
      <Text style={styles.specializationGridText} numberOfLines={2}>
        {getSpecName(item, language, t)}
      </Text>
    </TouchableOpacity>
  );

  return (
    <Modal animationType="fade" transparent={true} visible={visible} onRequestClose={onClose}>
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.modalOverlay}>
          <TouchableWithoutFeedback>
            <View style={styles.specializationModalContent}>
              <View style={styles.specializationModalHeader}>
                <Text style={styles.specializationModalTitle} numberOfLines={1} adjustsFontSizeToFit>
                  {t("selectSpecialization")}
                </Text>
                <TouchableOpacity style={styles.modalCloseButton} onPress={onClose}>
                  <Ionicons name="close-circle" size={moderateScale(30)} color="#E0E0E0" />
                </TouchableOpacity>
              </View>

              {loading ? (
                <ActivityIndicator size="large" color="#0EB3EB" style={{ marginVertical: 20 }} />
              ) : error ? (
                <View style={styles.errorContainer}>
                  <Text style={styles.errorText}>{error}</Text>
                  <TouchableOpacity onPress={onRetry} style={styles.retryButton}>
                    <Text style={styles.retryButtonText}>{t("retry")}</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <FlatList
                  data={sortedSpecializations}
                  renderItem={renderItem}
                  keyExtractor={(item) => String(item.value || item.id)}
                  numColumns={2}
                  showsVerticalScrollIndicator={false}
                  contentContainerStyle={styles.specializationGridContainer}
                />
              )}
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "rgba(0, 0, 0, 0.4)" },
  specializationModalContent: { backgroundColor: "white", borderRadius: moderateScale(20), padding: moderateScale(15), width: width * 0.9, maxHeight: height * 0.8, shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.25, shadowRadius: 4, elevation: 5 },
  specializationModalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingBottom: verticalScale(10), borderBottomWidth: 1, borderBottomColor: '#F0F0F0', marginBottom: verticalScale(15) },
  specializationModalTitle: { fontSize: moderateScale(20), fontFamily: "Mont-Bold", color: "#333", flex: 1, textAlign: 'left', marginLeft: moderateScale(10) },
  modalCloseButton: { padding: moderateScale(5) },
  specializationGridContainer: { paddingBottom: verticalScale(20) },
  specializationGridItem: { flex: 1, margin: moderateScale(5), backgroundColor: '#FFFFFF', borderRadius: moderateScale(15), padding: moderateScale(15), alignItems: 'center', justifyContent: 'center', shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 5, elevation: 3, borderWidth: 1, borderColor: '#F0F0F0', minHeight: verticalScale(80) },
  specializationGridText: { fontSize: moderateScale(14), fontFamily: "Mont-SemiBold", color: "#424242", textAlign: 'center' },
  errorContainer: { alignItems: 'center', padding: moderateScale(20) },
  errorText: { color: '#546E7A', marginBottom: moderateScale(10), textAlign: 'center', fontFamily: 'Mont-Regular' },
  retryButton: { backgroundColor: '#0EB3EB', paddingHorizontal: moderateScale(20), paddingVertical: verticalScale(10), borderRadius: moderateScale(20) },
  retryButtonText: { color: '#fff', fontFamily: 'Mont-Bold' },
});

export default SpecializationModal;