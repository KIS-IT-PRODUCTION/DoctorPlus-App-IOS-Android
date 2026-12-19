import { StyleSheet, Platform, StatusBar, Dimensions } from 'react-native';
const { width, height } = Dimensions.get("window");
const verticalScale = (size) => (height / 812) * size;
const moderateScale = (size, factor = 0.5) => size + (scale(size) - size) * factor;
const scale = (size) => (width / 375) * size;


export const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#f0f2f5", paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: moderateScale(16), paddingVertical: verticalScale(2), backgroundColor: "#f0f2f5" },
  backButton: { backgroundColor: "#F0F0F0", borderRadius: moderateScale(25), width: 48, height: 48, justifyContent: "center", alignItems: "center" },
  headerTitle: { fontFamily: "Mont-SemiBold", fontSize: moderateScale(20), color: "#333" },
  
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f0f2f5' },
  messageList: { padding: moderateScale(16), paddingBottom: verticalScale(100) },
  messageGroup: { marginBottom: verticalScale(20) },
  
  dateAndTimestamp: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: verticalScale(8), paddingHorizontal: moderateScale(10) },
  dateText: { fontFamily: "Mont-Medium", fontSize: moderateScale(13), color: "#777" },
  timestampText: { fontFamily: "Mont-Regular", fontSize: moderateScale(11), color: "#999" },
  
  messageCard: { borderRadius: moderateScale(12), padding: moderateScale(18), backgroundColor: '#FFF', shadowColor: "#000", shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.15, shadowRadius: 8, elevation: 5, position: 'relative', overflow: 'hidden', borderWidth: 1.5, borderColor: '#e0e0e0', borderLeftWidth: 5 },
  
  messageCardRead: { borderLeftColor: '#cccccc' },
  messageCardConfirmed: { borderLeftColor: '#4CAF50', backgroundColor: '#F1F8E9' },
  messageCardRejected: { borderLeftColor: '#B71C1C', backgroundColor: '#FFEBEE' },
  messageCardHeld: { borderLeftColor: '#FFA000', backgroundColor: '#FFF8E1' },
  messageCardAdmin: { borderLeftColor: '#2196F3', backgroundColor: '#E3F2FD' },
  messageCardCompleted: { borderLeftColor: '#00897B', backgroundColor: '#E0F2F1', opacity: 0.95 },

  messageTitle: { fontFamily: "Mont-SemiBold", fontSize: moderateScale(16), color: "#222", flexShrink: 1, marginBottom: 5 },
  messageBody: { fontFamily: "Mont-Regular", fontSize: moderateScale(15), color: "#555", lineHeight: moderateScale(22), marginBottom: verticalScale(10) },
  
  bookingActionButtons: { flexDirection: 'row', justifyContent: 'space-around', marginTop: verticalScale(15) },
  actionButtonContainer: { flex: 1, marginHorizontal: moderateScale(7), borderRadius: moderateScale(30), overflow: 'hidden' },
actionButtonGradient: { 
    paddingVertical: verticalScale(12), 
    paddingHorizontal: moderateScale(6), // Зменшено відступи, щоб дати більше місця тексту
    alignItems: 'center', 
    justifyContent: 'center', 
    borderRadius: moderateScale(30), 
    flexDirection: 'row' 
  },
  actionButtonText: { 
    color: '#fff', 
    fontFamily: "Mont-SemiBold", 
    fontSize: moderateScale(13.5), // Трохи зменшено шрифт для довгих слів
    marginLeft: moderateScale(4), 
    flexShrink: 1, // Дозволяє тексту стискатися або переноситися, запобігає обрізанню
    textAlign: 'center' 
  },
  
  statusText: { fontFamily: "Mont-SemiBold", fontSize: moderateScale(15), marginTop: verticalScale(15), textAlign: 'center' },
  confirmedText: { color: '#2E7D32' },
  rejectedText: { color: '#B71C1C' },
  
  emptyMessagesContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', marginTop: height * 0.2 },
  emptyMessagesText: { fontFamily: 'Mont-Bold', fontSize: moderateScale(20), color: '#777', marginBottom: verticalScale(12), textAlign: 'center' },
  emptyMessagesSubText: { fontFamily: 'Mont-Regular', fontSize: moderateScale(16), color: '#999', textAlign: 'center', paddingHorizontal: moderateScale(30), lineHeight: moderateScale(24) },
  
  meetLinkInputContainer: { flexDirection: 'row', alignItems: 'center', marginTop: verticalScale(15), marginBottom: verticalScale(8), borderWidth: 1, borderColor: '#d0d0d0', borderRadius: moderateScale(10), overflow: 'hidden', backgroundColor: '#f9f9f9' },
  meetLinkInput: { flex: 1, paddingVertical: verticalScale(10), paddingHorizontal: moderateScale(12), fontFamily: "Mont-Regular", fontSize: moderateScale(15), color: '#333' },
  sendMeetLinkButton: { padding: moderateScale(0) },
  sendMeetLinkButtonGradient: { paddingVertical: verticalScale(12), paddingHorizontal: moderateScale(15), alignItems: 'center', justifyContent: 'center', flexDirection: 'row', borderRadius: moderateScale(10) },
  sendMeetLinkButtonText: { color: '#fff', fontFamily: "Mont-SemiBold", fontSize: moderateScale(14) },
  
  meetLinkButtonGradient: { paddingVertical: verticalScale(12), paddingHorizontal: moderateScale(15), alignItems: 'center', justifyContent: 'center', borderRadius: moderateScale(10), flexDirection: 'row' },
meetLinkButton: {
    flexDirection: 'row',       // Places the icon and text side-by-side
    alignItems: 'center',       // Centers them vertically within the button
    justifyContent: 'center',   // Centers them horizontally within the button
    paddingVertical: 12,        // Gives the button proper height
    paddingHorizontal: 16,      // Gives the button proper width
    borderRadius: 8,            // Rounds the corners
    marginTop: 10,              // Spacing from the element above
    // backgroundColor: '#34A853', // (You already set this inline in the component)
},
meetLinkButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'center',        // Ensures text itself is centered
    // Remove any margins here unless strictly necessary for spacing from the icon
},
  completeConsultationButton: { marginTop: verticalScale(15), borderRadius: moderateScale(10), overflow: 'hidden', alignSelf: 'stretch', marginHorizontal: moderateScale(0) },
  completeConsultationButtonGradient: { paddingVertical: verticalScale(12), paddingHorizontal: moderateScale(15), alignItems: 'center', justifyContent: 'center', borderRadius: moderateScale(10) },
  completeConsultationButtonText: { color: '#fff', fontFamily: "Mont-SemiBold", fontSize: moderateScale(15) },
  
  consultationCompletedIndicator: { flexDirection: 'row', alignItems: 'center', marginTop: verticalScale(15), paddingVertical: verticalScale(10), paddingHorizontal: moderateScale(15), backgroundColor: 'rgba(0, 137, 123, 0.1)', borderRadius: moderateScale(10), borderWidth: 1, borderColor: 'rgba(0, 137, 123, 0.3)' },
  consultationCompletedText: { fontFamily: "Mont-SemiBold", fontSize: moderateScale(15), color: '#00695C', marginLeft: moderateScale(8) },
  
  adminMessageIndicator: { flexDirection: 'row', alignItems: 'center', marginTop: verticalScale(10), paddingVertical: verticalScale(5), paddingHorizontal: moderateScale(10), backgroundColor: 'rgba(33, 150, 243, 0.1)', borderRadius: moderateScale(8), alignSelf: 'flex-start' },
  adminMessageText: { fontFamily: "Mont-SemiBold", fontSize: moderateScale(13), color: '#2196F3', marginLeft: moderateScale(5) },
  
  heldInfoContainer: { flexDirection: 'row', alignItems: 'center', marginTop: verticalScale(10), padding: moderateScale(10), backgroundColor: '#FFF3E0', borderRadius: moderateScale(8) },
  heldInfoText: { fontFamily: 'Mont-Medium', fontSize: moderateScale(13), color: '#EF6C00', marginLeft: 8, flexShrink: 1 },

  markAsReadButton: { marginTop: verticalScale(12), alignItems: 'flex-end' },
  markAsReadButtonText: { fontSize: moderateScale(13), color: '#2196F3', fontFamily: 'Mont-SemiBold' },

  leaveFeedbackButton: { marginTop: verticalScale(15), backgroundColor: '#0EB3EB', paddingVertical: verticalScale(12), borderRadius: moderateScale(10), alignItems: 'center', justifyContent: 'center' },
  leaveFeedbackButtonText: { color: '#fff', fontFamily: "Mont-SemiBold", fontSize: moderateScale(15) },
  feedbackLeftButton: { marginTop: verticalScale(15), backgroundColor: '#EEEEEE', paddingVertical: verticalScale(12), borderRadius: moderateScale(10), alignItems: 'center', justifyContent: 'center', flexDirection: 'row', borderWidth: 1, borderColor: '#E0E0E0' },
  feedbackLeftButtonText: { color: '#757575', fontSize: moderateScale(15), fontFamily: 'Mont-SemiBold' },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
  modalContent: { width: '85%', maxHeight: '80%', backgroundColor: '#fff', borderRadius: moderateScale(15), padding: moderateScale(20), elevation: 5, shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.25, shadowRadius: 3.84 },
  modalTitle: { fontFamily: 'Mont-Bold', fontSize: moderateScale(18), marginBottom: verticalScale(15), textAlign: 'center', color: '#333' },
  questionText: { fontFamily: 'Mont-SemiBold', fontSize: moderateScale(14), marginBottom: verticalScale(10), marginTop: verticalScale(10), color: '#444' },
  optionsRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: verticalScale(5) },
  optionBtn: { flex: 1, paddingVertical: verticalScale(10), borderRadius: moderateScale(8), borderWidth: 1, borderColor: '#0EB3EB', alignItems: 'center', marginHorizontal: moderateScale(5) },
  optionBtnActive: { backgroundColor: '#0EB3EB' },
  optionText: { fontFamily: 'Mont-Medium', color: '#0EB3EB', fontSize: moderateScale(14) },
  optionTextActive: { color: '#fff' },
  modalTextInput: { borderWidth: 1, borderColor: '#ddd', borderRadius: moderateScale(8), padding: moderateScale(10), minHeight: verticalScale(80), textAlignVertical: 'top', fontFamily: 'Mont-Regular', fontSize: moderateScale(14), marginTop: verticalScale(5), marginBottom: verticalScale(20), backgroundColor: '#f9f9f9' },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', marginTop: verticalScale(10) },
  modalCancelBtn: { paddingVertical: verticalScale(10), paddingHorizontal: moderateScale(15), marginRight: moderateScale(10), justifyContent: 'center' },
  modalCancelText: { color: '#777', fontFamily: 'Mont-Medium', fontSize: moderateScale(14) },
  modalSubmitBtn: { backgroundColor: '#0EB3EB', paddingVertical: verticalScale(10), paddingHorizontal: moderateScale(20), borderRadius: moderateScale(8), justifyContent: 'center' },
  modalSubmitText: { color: '#fff', fontFamily: 'Mont-SemiBold', fontSize: moderateScale(14) }
});