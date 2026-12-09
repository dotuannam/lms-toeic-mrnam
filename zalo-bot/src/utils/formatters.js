import { format } from "date-fns";

/**
 * Format currency to Vietnamese Dong (VND)
 */
export const formatVND = (amount) => {
  const num = Number(amount) || 0;
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
  }).format(num);
};

/**
 * Format timestamp or ISO string to VN date (DD/MM/YYYY)
 */
export const formatDateVN = (dateInput) => {
  if (!dateInput) return "N/A";
  try {
    const d =
      typeof dateInput.toDate === "function"
        ? dateInput.toDate()
        : new Date(dateInput);
    if (isNaN(d.getTime())) return String(dateInput);
    return format(d, "dd/MM/yyyy");
  } catch {
    return String(dateInput);
  }
};

/**
 * Format timestamp or ISO string to VN date-time (HH:mm:ss DD/MM/YYYY)
 */
export const formatDateTimeVN = (dateInput) => {
  if (!dateInput) return "N/A";
  try {
    const d =
      typeof dateInput.toDate === "function"
        ? dateInput.toDate()
        : new Date(dateInput);
    if (isNaN(d.getTime())) return String(dateInput);
    return format(d, "HH:mm:ss dd/MM/yyyy");
  } catch {
    return String(dateInput);
  }
};

/**
 * Safe string truncate for Zalo message readability
 */
export const truncate = (text, maxLength = 120) => {
  if (!text) return "";
  const str = String(text);
  if (str.length <= maxLength) return str;
  return str.slice(0, maxLength - 3) + "...";
};

/**
 * Human readable role labels
 */
export const translateRole = (role) => {
  const map = {
    superadmin: "👑 Tổng Quản trị (Super Admin)",
    admin: "⭐ Quản trị viên (Admin)",
    instructor: "👨‍🏫 Giảng viên (Instructor)",
    consultant: "💬 Tư vấn viên (Consultant)",
    student: "🎓 Học viên (Student)",
  };
  return map[role?.toLowerCase()] || role || "Người dùng";
};

/**
 * Human readable action descriptions with emojis
 */
export const translateAction = (action) => {
  const map = {
    USER_LOGIN: "🔑 Đăng nhập hệ thống",
    USER_LOGOUT: "🚪 Đăng xuất",
    STUDENT_CREATE: "➕ Thêm học viên mới",
    STUDENT_UPDATE: "✏️ Cập nhật học viên",
    STUDENT_DELETE: "🗑️ Xóa học viên",
    CLASS_CREATE: "🏫 Tạo lớp học mới",
    CLASS_UPDATE: "📝 Sửa thông tin lớp",
    ATTENDANCE_SAVE: "📋 Điểm danh lớp học",
    SCORE_SAVE: "📊 Nhập điểm bài thi",
    SCORE_DELETE: "❌ Xóa điểm bài thi",
    PAYMENT_RECORD: "💰 Thu học phí",
    LEDGER_ADD: "📒 Ghi sổ Thu/Chi",
    VOCAB_PRACTICE: "📚 Luyện tập từ vựng",
    CONSULTATION_CLICK: "💬 Học viên bấm Cần tư vấn",
    CONSULTATION_BOOKING: "📞 Đăng ký Tư vấn Lộ trình 1-1",
    CONTACT_MESSAGE: "✉️ Tin nhắn Liên hệ mới",
    PLACEMENT_TEST_OPEN: "👀 Mở trang Kiểm tra đầu vào",
    PLACEMENT_TEST_START: "▶️ Bắt đầu làm Kiểm tra đầu vào",
    PLACEMENT_TEST_SUBMISSION: "🎯 Nộp bài Mini Placement Test",
    ZALO_BOT_REMOTE_ACTION: "🤖 Lệnh điều khiển Zalo Bot từ xa",
    GENERIC_ACTION: "⚙️ Thao tác hệ thống",
  };
  return map[action] || `⚡ ${action}`;
};

export const buildZaloLink = (rawPhone) => {
  if (!rawPhone) return null;
  const digits = String(rawPhone).replace(/\D/g, "");
  return digits.length >= 8 ? `https://zalo.me/${digits}` : null;
};
