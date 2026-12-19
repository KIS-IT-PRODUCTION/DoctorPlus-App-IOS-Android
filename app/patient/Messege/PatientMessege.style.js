import { StyleSheet, Dimensions, Platform, StatusBar } from "react-native";

const { width, height } = Dimensions.get("window");
const scale = (size) => (width / 375) * size;
const verticalScale = (size) => (height / 812) * size;
const moderateScale = (size, factor = 0.5) => size + (scale(size) - size) * factor;

export const styles = StyleSheet.create({
  safeArea: { flex: 1, paddingTop: Platform.OS === "android" ? StatusBar.currentHeight + 5 : 10, backgroundColor: '#F5F7FA' },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: moderateScale(15), paddingVertical: verticalScale(5) },
  backButton: { backgroundColor: "#F0F0F0", borderRadius: moderateScale(25), width: moderateScale(48), height: moderateScale(48), justifyContent: "center", alignItems: "center" },
  headerTitle: { fontFamily: "Mont-SemiBold", fontSize: moderateScale(20), color: "#333" },
  headerIconContainer: { width: moderateScale(50), height: moderateScale(50), justifyContent: 'center', alignItems: 'center' },
  loadingOverlay: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F5F7FA' },
  emptyMessagesContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', marginTop: height * 0.2 },
  emptyMessagesText: { fontFamily: 'Mont-Bold', fontSize: moderateScale(20), color: '#777', marginBottom: verticalScale(12), textAlign: 'center' },
  emptyMessagesSubText: { fontFamily: 'Mont-Regular', fontSize: moderateScale(16), color: '#999', textAlign: 'center', paddingHorizontal: moderateScale(30), lineHeight: moderateScale(24) },
  messageList: { paddingVertical: verticalScale(20), paddingHorizontal: moderateScale(15), flexGrow: 1, backgroundColor: '#F5F7FA' },
  messageGroup: { marginBottom: verticalScale(20) },
  dateAndTimestamp: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: verticalScale(8), paddingHorizontal: moderateScale(5) },
  dateText: { fontSize: moderateScale(14), fontWeight: '600', color: '#666', fontFamily: 'Mont-SemiBold' },
  timestampText: { fontSize: moderateScale(14), color: '#888', fontFamily: 'Mont-Regular' },
  
  messageCard: { backgroundColor: '#FFFFFF', borderRadius: moderateScale(15), padding: moderateScale(18), shadowColor: '#000', shadowOffset: { width: 0, height: verticalScale(2) }, shadowOpacity: 0.15, shadowRadius: moderateScale(5), elevation: 5, borderLeftWidth: moderateScale(5) },
  messageCardRead: { borderLeftColor: '#cccccc' },
  messageCardConfirmed: { borderLeftColor: '#4CAF50', backgroundColor: '#F1F8E9' },
  messageCardRejected: { borderLeftColor: '#D32F2F', backgroundColor: '#FFEBEE' },
  messageCardPaid: { borderLeftColor: '#2E7D32', backgroundColor: '#E8F5E9' },
  messageCardHeld: { borderLeftColor: '#FFA000', backgroundColor: '#FFF8E1' },
  messageCardAdmin: { borderLeftColor: '#2196F3', backgroundColor: '#E3F2FD' },
  
  messageCardCompleted: { borderLeftColor: '#7E57C2', backgroundColor: '#EDE7F6' },
  
  cardTitle: { fontSize: moderateScale(18), fontFamily: 'Mont-Bold', color: '#333', marginBottom: verticalScale(8) },
  cardText: { fontSize: moderateScale(15), fontFamily: 'Mont-Regular', color: '#555', lineHeight: moderateScale(22) },
  meetLinkContainer: { flexDirection: 'row', alignItems: 'center', marginTop: verticalScale(10), backgroundColor: '#F0FDF4', padding: moderateScale(10), borderRadius: moderateScale(8), borderWidth: 1, borderColor: '#A5D6A7' },
  meetLinkText: { fontSize: moderateScale(14), fontFamily: 'Mont-Medium', color: '#2E7D32', marginLeft: moderateScale(8), flexShrink: 1, textDecorationLine: 'underline' },
  
  payButton: { marginTop: verticalScale(15), backgroundColor: '#0EB3EB', paddingVertical: verticalScale(12), borderRadius: moderateScale(10), alignItems: 'center', justifyContent: 'center', shadowColor: '#0EB3EB', shadowOffset: { width: 0, height: verticalScale(4) }, shadowOpacity: 0.3, shadowRadius: moderateScale(5), elevation: 8 },
  payButtonText: { color: '#FFFFFF', fontSize: moderateScale(16), fontFamily: 'Mont-SemiBold' },
  
  joinMeetButton: { marginTop: verticalScale(15), backgroundColor: '#34A853', paddingVertical: verticalScale(12), borderRadius: moderateScale(10), alignItems: 'center', justifyContent: 'center', shadowColor: '#34A853', shadowOffset: { width: 0, height: verticalScale(4) }, shadowOpacity: 0.3, shadowRadius: moderateScale(5), elevation: 8 },
  joinMeetIcon: { marginRight: moderateScale(8) },
  joinMeetButtonText: { color: '#FFFFFF', fontSize: moderateScale(16), fontFamily: 'Mont-SemiBold' },
  
  feedbackButton: { marginTop: verticalScale(15), backgroundColor: '#FFB300', paddingVertical: verticalScale(12), borderRadius: moderateScale(10), alignItems: 'center', justifyContent: 'center', shadowColor: '#FFB300', shadowOffset: { width: 0, height: verticalScale(4) }, shadowOpacity: 0.3, shadowRadius: moderateScale(5), elevation: 8, flexDirection: 'row' },
  feedbackButtonText: { color: '#FFFFFF', fontSize: moderateScale(16), fontFamily: 'Mont-SemiBold' },
  
  feedbackLeftButton: { marginTop: verticalScale(15), backgroundColor: '#EEEEEE', paddingVertical: verticalScale(12), borderRadius: moderateScale(10), alignItems: 'center', justifyContent: 'center', flexDirection: 'row', borderWidth: 1, borderColor: '#E0E0E0' },
  feedbackLeftButtonText: { color: '#757575', fontSize: moderateScale(15), fontFamily: 'Mont-SemiBold' },
  
  paidButton: { marginTop: verticalScale(15), backgroundColor: '#A5D6A7', paddingVertical: verticalScale(12), borderRadius: moderateScale(10), alignItems: 'center', justifyContent: 'center' },
  paidButtonText: { color: '#1B5E20', fontSize: moderateScale(16), fontFamily: 'Mont-SemiBold' },
  
  messageActionsRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: verticalScale(15), borderTopWidth: 1, borderTopColor: '#EEEEEE', paddingTop: verticalScale(10) },
  readStatusText: { fontSize: moderateScale(13), fontFamily: 'Mont-Medium', color: '#757575' },
  
  adminMessageIndicator: { flexDirection: 'row', alignItems: 'center', marginTop: verticalScale(10), paddingVertical: verticalScale(5), paddingHorizontal: moderateScale(10), backgroundColor: 'rgba(33, 150, 243, 0.1)', borderRadius: moderateScale(8), alignSelf: 'flex-start' },
  adminMessageText: { fontFamily: "Mont-SemiBold", fontSize: moderateScale(13), color: '#2196F3', marginLeft: moderateScale(5) },
  
  heldInfoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: verticalScale(15),
    paddingVertical: verticalScale(10),
    paddingHorizontal: moderateScale(15),
    backgroundColor: 'rgba(255, 160, 0, 0.1)',
    borderRadius: moderateScale(8),
  },
  heldInfoText: {
    fontFamily: 'Mont-SemiBold',
    fontSize: moderateScale(14),
    color: '#FFA000',
    marginLeft: moderateScale(10),
  },
  cancelPaymentContainer: {
    marginTop: verticalScale(10),
    alignItems: 'flex-end', // Вирівнювання по правому краю
    paddingRight: moderateScale(5),
  },
  cancelPaymentText: {
    color: '#D32F2F', // Червоний колір для акценту на скасуванні
    fontSize: moderateScale(13),
    fontFamily: 'Mont-Medium',
    textDecorationLine: 'underline',
  },
});