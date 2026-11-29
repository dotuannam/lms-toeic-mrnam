import {
  collection,
  doc,
  setDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  orderBy,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "../config/firebase";

const COLLECTION_NAME = "class_feedbacks";

export const FEEDBACK_CATEGORIES = [
  { id: "teaching", labelVi: "Phương pháp giảng dạy & Giáo viên", labelEn: "Teaching & Instructor" },
  { id: "materials", labelVi: "Tài liệu, Giáo trình & Đề thi", labelEn: "Materials & Practice Tests" },
  { id: "schedule", labelVi: "Lịch học, Tốc độ & Thời lượng", labelEn: "Schedule & Pacing" },
  { id: "system", labelVi: "Hệ thống LMS, Google Meet & Kỹ thuật", labelEn: "LMS & Technical Support" },
  { id: "other", labelVi: "Đóng góp ý kiến khác", labelEn: "Other Suggestions" },
];

/**
 * Submit strictly anonymous feedback from a student.
 * PRIVACY GUARANTEE: Never stores studentId, studentName, email, phone, or uid.
 * Only stores class identity (classId, classCode, className) and feedback details.
 */
export const submitAnonymousClassFeedback = async ({
  classId,
  classCode,
  className,
  teacherName = "",
  rating = 5,
  criteriaRatings = {},
  category = "teaching",
  content = "",
}) => {
  const trimmedContent = (content || "").trim();
  if (!trimmedContent) {
    throw new Error("Vui lòng nhập nội dung đánh giá hoặc góp ý.");
  }

  const feedbackId = `FB_${Date.now()}_${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
  const numRating = Math.min(5, Math.max(1, Number(rating) || 5));

  // Explicitly construct payload WITHOUT any personal student identifiers
  const payload = {
    feedbackId,
    classId: classId || "GENERAL",
    classCode: classCode || "CHUNG",
    className: className || "Lớp học Trung tâm",
    teacherName: teacherName || "",
    rating: numRating,
    criteriaRatings: {
      teaching: Math.min(5, Math.max(1, Number(criteriaRatings.teaching) || numRating)),
      materials: Math.min(5, Math.max(1, Number(criteriaRatings.materials) || numRating)),
      support: Math.min(5, Math.max(1, Number(criteriaRatings.support) || numRating)),
    },
    category: category || "teaching",
    content: trimmedContent,
    isAnonymous: true,
    status: "unread", // "unread" | "read" | "resolved"
    adminNote: "",
    createdAtIso: new Date().toISOString(),
    createdAt: serverTimestamp(),
  };

  await setDoc(doc(db, COLLECTION_NAME, feedbackId), payload);
  return payload;
};

/**
 * Fetch all anonymous class feedbacks for Admin Dashboard
 */
export const getClassFeedbacks = async () => {
  const snap = await getDocs(collection(db, COLLECTION_NAME));
  const list = snap.docs.map((d) => ({ feedbackId: d.id, ...d.data() }));
  list.sort((a, b) => (b.createdAtIso || "").localeCompare(a.createdAtIso || ""));
  return list;
};

/**
 * Real-time subscription to anonymous class feedbacks for Admin Dashboard
 */
export const subscribeClassFeedbacks = (callback) => {
  const q = query(collection(db, COLLECTION_NAME));
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs.map((d) => ({ feedbackId: d.id, ...d.data() }));
      list.sort((a, b) => (b.createdAtIso || "").localeCompare(a.createdAtIso || ""));
      callback(list);
    },
    (err) => {
      console.warn("Could not subscribe to class_feedbacks:", err);
      callback([]);
    }
  );
};

/**
 * Update feedback status ("unread" | "read" | "resolved") or internal admin note
 */
export const updateClassFeedbackStatus = async (feedbackId, updates = {}) => {
  if (!feedbackId) return;
  const docRef = doc(db, COLLECTION_NAME, feedbackId);
  await updateDoc(docRef, {
    ...updates,
    updatedAtIso: new Date().toISOString(),
    updatedAt: serverTimestamp(),
  });
};

/**
 * Delete a feedback entry (Admin only)
 */
export const deleteClassFeedback = async (feedbackId) => {
  if (!feedbackId) return;
  await deleteDoc(doc(db, COLLECTION_NAME, feedbackId));
};
