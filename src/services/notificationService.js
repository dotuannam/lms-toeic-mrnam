import {
  collection,
  doc,
  setDoc,
  getDocs,
  deleteDoc,
  onSnapshot,
  query,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "../config/firebase";
import { PUBLIC_HOLIDAYS } from "../utils/holidayUtils";

const COLLECTION_NAME = "student_notifications";

export const NOTIFICATION_TYPES = {
  score: {
    id: "score",
    labelVi: "Điểm số mới chấm",
    labelEn: "Score Graded",
    icon: "🎯",
    numColor: "num-amber",
  },
  holiday: {
    id: "holiday",
    labelVi: "Lịch nghỉ học / Học bù",
    labelEn: "Holiday / Schedule Off",
    icon: "🗓️",
    numColor: "num-blue",
  },
  tuition: {
    id: "tuition",
    labelVi: "Nhắc nhở học phí",
    labelEn: "Tuition Reminder",
    icon: "💳",
    numColor: "num-rose",
  },
  homework: {
    id: "homework",
    labelVi: "Nhắc bài tập",
    labelEn: "Homework Alert",
    icon: "📝",
    numColor: "num-violet",
  },
  general: {
    id: "general",
    labelVi: "Thông báo lớp học",
    labelEn: "Class Notice",
    icon: "📢",
    numColor: "num-emerald",
  },
};

/**
 * Create a broadcast or targeted notification from Admin Dashboard
 * (e.g. Lịch nghỉ học, Điểm số mới chấm, Nhắc học phí)
 */
export const createStudentNotification = async ({
  type = "holiday",
  targetType = "class", // "all" | "class" | "student"
  classId = "ALL",
  classCode = "TẤT CẢ",
  className = "Toàn trung tâm",
  studentId = null,
  title = "",
  message = "",
  highlightNumber = "",
  eventDate = "",
  createdBy = "Admin",
}) => {
  const notificationId = `NOTIF_${Date.now()}_${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
  const payload = {
    notificationId,
    type,
    targetType,
    classId: classId || "ALL",
    classCode: classCode || "TẤT CẢ",
    className: className || "Toàn trung tâm",
    studentId: studentId || null,
    title: (title || "").trim(),
    message: (message || "").trim(),
    highlightNumber: String(highlightNumber || "").trim(),
    eventDate: eventDate || "",
    createdBy,
    createdAtIso: new Date().toISOString(),
    createdAt: serverTimestamp(),
  };

  await setDoc(doc(db, COLLECTION_NAME, notificationId), payload);
  return payload;
};

/**
 * Subscribe to all custom notifications in Firestore
 */
export const subscribeCustomNotifications = (callback) => {
  const q = query(collection(db, COLLECTION_NAME));
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs.map((d) => ({ notificationId: d.id, ...d.data() }));
      list.sort((a, b) => (b.createdAtIso || "").localeCompare(a.createdAtIso || ""));
      callback(list);
    },
    (err) => {
      console.warn("Could not subscribe to student_notifications:", err);
      callback([]);
    }
  );
};

/**
 * Fetch custom notifications once
 */
export const getCustomNotifications = async () => {
  try {
    const snap = await getDocs(collection(db, COLLECTION_NAME));
    const list = snap.docs.map((d) => ({ notificationId: d.id, ...d.data() }));
    list.sort((a, b) => (b.createdAtIso || "").localeCompare(a.createdAtIso || ""));
    return list;
  } catch (e) {
    console.warn("Error fetching custom notifications:", e);
    return [];
  }
};

/**
 * Delete a custom notification (Admin only)
 */
export const deleteStudentNotification = async (notificationId) => {
  if (!notificationId) return;
  await deleteDoc(doc(db, COLLECTION_NAME, notificationId));
};

/**
 * Build unified list of notifications for a specific student
 * Combines:
 * 1. Custom Admin notifications (Lịch nghỉ học, Nhắc học phí, Điểm số) targeted to student's class or all
 * 2. Newly graded test scores & Google Classroom assignments
 * 3. Tuition reminders (debt / installment plan)
 * 4. Upcoming public holidays (within 14 days) & class schedule notices
 * 5. Pending / overdue homework alerts
 */
export const buildSmartStudentNotifications = ({
  student,
  activeClass,
  enrolledClasses = [],
  scores = [],
  classroomGrades = [],
  tuition = null,
  customNotifications = [],
  isVi = true,
}) => {
  const items = [];
  const studentId = student?.studentId || "";
  const enrolledIds = new Set(
    (enrolledClasses || []).map((c) => c.classId).concat(student?.currentClassIds || [])
  );
  if (activeClass?.classId) enrolledIds.add(activeClass.classId);

  // 1. Custom Admin Broadcast Notifications matching this student
  (customNotifications || []).forEach((n) => {
    const matchesAll = n.targetType === "all" || n.classId === "ALL";
    const matchesClass = n.classId && enrolledIds.has(n.classId);
    const matchesStudent = n.studentId && n.studentId === studentId;

    if (matchesAll || matchesClass || matchesStudent) {
      items.push({
        id: `custom_${n.notificationId}`,
        type: n.type || "general",
        title: n.title || (isVi ? "Thông báo từ Trung tâm" : "Center Notification"),
        message: n.message || "",
        highlightNumber: n.highlightNumber || n.eventDate || "",
        dateLabel: n.eventDate || (n.createdAtIso ? n.createdAtIso.slice(0, 10) : ""),
        classBadge: n.classCode || "CHUNG",
        priority: n.type === "holiday" || n.type === "tuition" ? 1 : 2,
        timestamp: n.createdAtIso || new Date().toISOString(),
        actionType: n.type === "tuition" ? "open_qr" : n.type === "score" ? "view_scores" : null,
      });
    }
  });

  // 2. Tuition Debt / Installment Reminder
  const debt = tuition?.debtAmount ?? student?.tuitionOverview?.totalDebt ?? 0;
  if (debt > 0 || tuition?.tuitionStatus === "debt" || tuition?.tuitionStatus === "installment") {
    const isInstallment = tuition?.tuitionStatus === "installment";
    const formattedDebt = `${Number(debt).toLocaleString("vi-VN")} ₫`;
    items.push({
      id: `tuition_due_${activeClass?.classId || "primary"}_${debt}`,
      type: "tuition",
      title: isInstallment
        ? isVi
          ? `Nhắc lịch đóng học phí trả góp (${activeClass?.code || "Lớp học"})`
          : `Tuition Installment Reminder (${activeClass?.code || "Course"})`
        : isVi
        ? `Nhắc nhở hoàn tất học phí (${activeClass?.code || "Lớp học"})`
        : `Outstanding Tuition Reminder (${activeClass?.code || "Course"})`,
      message: tuition?.installmentNote
        ? `${isVi ? "Ghi chú kỳ hạn:" : "Note:"} ${tuition.installmentNote}. ${
            isVi ? "Bạn có thể quét mã VietQR để thanh toán nhanh." : "Scan VietQR to pay."
          }`
        : isVi
        ? `Học phí còn lại của lớp ${activeClass?.name || activeClass?.code || ""} là ${formattedDebt}. Vui lòng hoàn tất qua VietQR hoặc liên hệ bộ phận học vụ.`
        : `Remaining tuition balance is ${formattedDebt}. Please settle via VietQR.`,
      highlightNumber: formattedDebt,
      dateLabel: isVi ? "Cần thanh toán" : "Payment Due",
      classBadge: activeClass?.code || "HỌC PHÍ",
      priority: 1,
      timestamp: tuition?.updatedAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
      actionType: "open_qr",
    });
  }

  // 3. Graded Test Scores (Latest 5 scores)
  (scores || []).slice(0, 5).forEach((sc) => {
    const maxStr = sc.config?.totalScore ? ` / ${sc.config.totalScore}` : "";
    const pct =
      sc.normalizedRadarScales?.["Tổng kết (Overall)"] !== undefined
        ? `${sc.normalizedRadarScales["Tổng kết (Overall)"]}%`
        : "";
    items.push({
      id: `score_graded_${sc.scoreId || sc.testDate}_${sc.totalScore}`,
      type: "score",
      title: isVi
        ? `Điểm số đã chấm: ${sc.testTitle || "Bài kiểm tra"}`
        : `Score Graded: ${sc.testTitle || "Assessment"}`,
      message: isVi
        ? `Giảng viên đã chấm điểm bài thi ${sc.testType || "TOEIC"} (${sc.testTitle}).${
            sc.feedback ? ` Nhận xét: "${sc.feedback}"` : ""
          }`
        : `Your ${sc.testType || "TOEIC"} score for ${sc.testTitle} has been published.`,
      highlightNumber: `${sc.totalScore}${maxStr}${pct ? ` (${pct})` : ""}`,
      dateLabel: sc.testDate || "",
      classBadge: activeClass?.code || sc.testType || "ĐIỂM SỐ",
      priority: 2,
      timestamp: sc.testDate ? `${sc.testDate}T12:00:00.000Z` : new Date().toISOString(),
      actionType: "view_scores",
    });
  });

  // 4. Graded Google Classroom Homework (Latest 3 returned/graded items)
  const gradedHomeworks = (classroomGrades || []).filter(
    (g) => g.assignedGrade !== null && g.assignedGrade !== undefined
  );
  gradedHomeworks.slice(0, 3).forEach((hw, idx) => {
    items.push({
      id: `classroom_graded_${hw.courseWorkId || hw.submissionId || idx}_${hw.assignedGrade}`,
      type: "score",
      title: isVi
        ? `Đã chấm bài tập: ${hw.title || "Bài tập Classroom"}`
        : `Homework Graded: ${hw.title || "Classroom Assignment"}`,
      message: isVi
        ? `Bài tập của bạn trên hệ thống đã được chấm điểm.`
        : `Your homework submission has been graded.`,
      highlightNumber: `${hw.assignedGrade} / ${hw.maxPoints || 100}`,
      dateLabel: hw.dueDate || "Classroom",
      classBadge: activeClass?.code || "BÀI TẬP",
      priority: 2,
      timestamp: new Date(Date.now() - idx * 3600000).toISOString(),
      actionType: "view_classroom_grades",
    });
  });

  // 5. Upcoming Public Holidays & Schedule Off-Days (within next 14 days)
  const now = new Date();
  const currentYear = now.getFullYear();
  PUBLIC_HOLIDAYS.forEach((h) => {
    let holidayDate = new Date(currentYear, h.month - 1, h.day);
    // If holiday already passed more than 1 day ago this year, check next year
    if (holidayDate - now < -86400000) {
      holidayDate = new Date(currentYear + 1, h.month - 1, h.day);
    }
    const diffDays = Math.ceil((holidayDate - now) / (1000 * 60 * 60 * 24));
    if (diffDays >= 0 && diffDays <= 14) {
      const dStr = `${String(h.day).padStart(2, "0")}/${String(h.month).padStart(2, "0")}`;
      items.push({
        id: `upcoming_holiday_${h.day}_${h.month}_${holidayDate.getFullYear()}`,
        type: "holiday",
        title: isVi
          ? `Lịch nghỉ lễ sắp tới: ${h.titleVi}`
          : `Upcoming Holiday Schedule: ${h.titleEn}`,
        message: isVi
          ? `Thông báo kỳ nghỉ lễ ngày ${dStr} (${
              diffDays === 0 ? "Hôm nay" : `còn ${diffDays} ngày nữa`
            }). ${h.messageVi}`
          : `Holiday notice for ${dStr} (${
              diffDays === 0 ? "Today" : `in ${diffDays} days`
            }). ${h.messageEn}`,
        highlightNumber: dStr,
        dateLabel: diffDays === 0 ? (isVi ? "Hôm nay" : "Today") : `-${diffDays}d`,
        classBadge: activeClass?.code || "LỊCH NGHỈ",
        priority: 1,
        timestamp: new Date().toISOString(),
        actionType: null,
      });
    }
  });

  // 6. Pending / Overdue Homework Reminder
  const pendingHomeworks = (classroomGrades || []).filter(
    (g) => g.state !== "TURNED_IN" && g.state !== "RETURNED"
  );
  if (pendingHomeworks.length > 0) {
    items.push({
      id: `pending_hw_count_${pendingHomeworks.length}`,
      type: "homework",
      title: isVi
        ? `Nhắc nộp bài tập về nhà chưa hoàn thành`
        : `Pending Homework Reminder`,
      message: isVi
        ? `Bạn đang có ${pendingHomeworks.length} bài tập cần hoàn thành và nộp đúng hạn để giáo viên chấm điểm.`
        : `You have ${pendingHomeworks.length} pending homework assignments waiting to be turned in.`,
      highlightNumber: `${pendingHomeworks.length} bài`,
      dateLabel: isVi ? "Chờ nộp" : "Pending",
      classBadge: activeClass?.code || "BTVN",
      priority: 2,
      timestamp: new Date().toISOString(),
      actionType: "view_classroom_grades",
    });
  }

  return items;
};

/**
 * LocalStorage helpers for tracking read notification IDs per student
 */
export const getReadNotificationIds = (studentKey) => {
  if (!studentKey || typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(`lms_notif_read_${studentKey}`);
    return raw ? JSON.parse(raw) : {};
  } catch (e) {
    return {};
  }
};

export const markNotificationAsRead = (studentKey, notifId) => {
  if (!studentKey || !notifId || typeof window === "undefined") return {};
  try {
    const current = getReadNotificationIds(studentKey);
    const updated = { ...current, [notifId]: true };
    localStorage.setItem(`lms_notif_read_${studentKey}`, JSON.stringify(updated));
    return updated;
  } catch (e) {
    return {};
  }
};

export const markAllNotificationsAsRead = (studentKey, notifList = []) => {
  if (!studentKey || typeof window === "undefined") return {};
  try {
    const current = getReadNotificationIds(studentKey);
    const updated = { ...current };
    notifList.forEach((n) => {
      updated[n.id] = true;
    });
    localStorage.setItem(`lms_notif_read_${studentKey}`, JSON.stringify(updated));
    return updated;
  } catch (e) {
    return {};
  }
};
