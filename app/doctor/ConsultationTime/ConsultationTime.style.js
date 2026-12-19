import { StyleSheet, Platform, StatusBar, Dimensions  } from 'react-native';

const { width, height } = Dimensions.get("window");
const scale = (size) => (width / 375) * size;
const moderateScale = (size, factor = 0.5) => size + (scale(size) - size) * factor;
export const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
    paddingTop: Platform.OS === "android" ? StatusBar.currentHeight : 0,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 15,
    fontSize: 16,
    color: '#555',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 10,
  },
  backButton: {
    backgroundColor: "rgba(14, 179, 235, 0.15)",
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: "center",
    alignItems: "center",
  },
  headerTitle: {
fontFamily: "Mont-SemiBold", fontSize: moderateScale(20), color: "#333" 
  },
  scrollViewContent: {
    paddingHorizontal: 20,
    // paddingBottom тепер обчислюється динамічно в JSX
  },
  dayCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    marginBottom: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 8,
  },
  dayHeader: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#34495e',
    textAlign: 'center',
    marginBottom: 20,
  },
  slotsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  timeSlotButton: {
    width: '31%', // Триколонкова сітка
    paddingVertical: 12,
    borderRadius: 12,
    marginBottom: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    minHeight: 60,
  },
  timeSlotText: {
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
  // Стилі для двох станів: доступний (не обраний) і обраний
  availableSlot: {
    backgroundColor: '#F0F9FF',
    borderColor: '#B3E5FC',
  },
  availableText: {
    color: '#0288D1',
  },
  selectedSlot: {
    backgroundColor: '#0EB3EB',
    borderColor: '#0A8BC2',
    transform: [{ scale: 1.05 }],
  },
  selectedText: {
    color: '#FFFFFF',
  },
  // Футер з кнопкою
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 20,
    // paddingBottom буде обчислюватися динамічно в JSX з insets.bottom
    backgroundColor: 'rgba(247, 248, 250, 0.8)',
    borderTopWidth: 1,
    borderTopColor: 'rgba(0, 0, 0, 0.05)',
  },
  saveButton: {
    borderRadius: 16,
    paddingVertical: 16, // Використовуємо це значення для розрахунку paddingBottom
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: "#0EB3EB",
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 10,
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 16,
  },
});