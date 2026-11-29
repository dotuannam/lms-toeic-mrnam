import React, { useState, useEffect, useMemo } from "react";
import { useLanguage } from "../../context/LanguageContext";
import { useAuth } from "../../context/AuthContext";
import {
  FEEDBACK_CATEGORIES,
  subscribeClassFeedbacks,
  updateClassFeedbackStatus,
  deleteClassFeedback,
} from "../../services/feedbackService";
import {
  NOTIFICATION_TYPES,
  createStudentNotification,
  subscribeCustomNotifications,
  deleteStudentNotification,
} from "../../services/notificationService";
import { subscribeClasses } from "../../services/classService";

export const FeedbackAdminPage = () => {
  const { lang } = useLanguage();
  const { currentUser } = useAuth();
  const isVi = lang === "vi";

  const [subTab, setSubTab] = useState("feedbacks"); // "feedbacks" | "notifications"
  const [feedbacks, setFeedbacks] = useState([]);
  const [classes, setClasses] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters for Feedbacks
  const [filterClass, setFilterClass] = useState("ALL");
  const [filterCategory, setFilterCategory] = useState("ALL");
  const [filterStatus, setFilterStatus] = useState("ALL");
  const [editingNoteId, setEditingNoteId] = useState(null);
  const [noteDraft, setNoteDraft] = useState("");

  // Form for Broadcasting Student Notification (Holiday, Score, Tuition, etc.)
  const [notifForm, setNotifForm] = useState({
    type: "holiday",
    classId: "ALL",
    title: "",
    message: "",
    highlightNumber: "",
    eventDate: new Date().toISOString().slice(0, 10),
  });
  const [sendingNotif, setSendingNotif] = useState(false);
  const [notifBanner, setNotifBanner] = useState("");

  useEffect(() => {
    const unsubFb = subscribeClassFeedbacks((list) => {
      setFeedbacks(list || []);
      setLoading(false);
    });
    const unsubCls = subscribeClasses((clsList) => {
      setClasses(clsList || []);
    });
    const unsubNotif = subscribeCustomNotifications((nList) => {
      setNotifications(nList || []);
    });

    return () => {
      if (typeof unsubFb === "function") unsubFb();
      if (typeof unsubCls === "function") unsubCls();
      if (typeof unsubNotif === "function") unsubNotif();
    };
  }, []);

  // Summary metrics
  const stats = useMemo(() => {
    const total = feedbacks.length;
    const unread = feedbacks.filter((f) => f.status === "unread").length;
    const resolved = feedbacks.filter((f) => f.status === "resolved").length;
    const sumRating = feedbacks.reduce((acc, f) => acc + (Number(f.rating) || 5), 0);
    const avg = total > 0 ? (sumRating / total).toFixed(1) : "5.0";

    // Group by classCode
    const byClassMap = {};
    feedbacks.forEach((f) => {
      const code = f.classCode || "CHUNG";
      if (!byClassMap[code]) {
        byClassMap[code] = {
          classCode: code,
          className: f.className || code,
          count: 0,
          ratingSum: 0,
        };
      }
      byClassMap[code].count += 1;
      byClassMap[code].ratingSum += Number(f.rating) || 5;
    });

    const byClass = Object.values(byClassMap).map((item) => ({
      ...item,
      avgRating: (item.ratingSum / item.count).toFixed(1),
    }));

    return { total, unread, resolved, avg, byClass };
  }, [feedbacks]);

  const uniqueClassCodes = useMemo(() => {
    const codes = new Set();
    feedbacks.forEach((f) => {
      if (f.classCode) codes.add(f.classCode);
    });
    classes.forEach((c) => {
      if (c.code) codes.add(c.code);
    });
    return Array.from(codes);
  }, [feedbacks, classes]);

  const filteredFeedbacks = useMemo(() => {
    return feedbacks.filter((f) => {
      if (filterClass !== "ALL" && f.classCode !== filterClass) return false;
      if (filterCategory !== "ALL" && f.category !== filterCategory) return false;
      if (filterStatus !== "ALL" && f.status !== filterStatus) return false;
      return true;
    });
  }, [feedbacks, filterClass, filterCategory, filterStatus]);

  const handleStatusChange = async (feedbackId, status) => {
    try {
      await updateClassFeedbackStatus(feedbackId, { status });
    } catch (e) {
      console.error("Failed to update feedback status:", e);
    }
  };

  const handleSaveAdminNote = async (feedbackId) => {
    try {
      await updateClassFeedbackStatus(feedbackId, {
        adminNote: noteDraft,
        status: "resolved",
      });
      setEditingNoteId(null);
      setNoteDraft("");
    } catch (e) {
      console.error("Failed to save admin note:", e);
    }
  };

  const handleDeleteFeedback = async (feedbackId) => {
    if (!window.confirm("Bạn có chắc chắn muốn xóa góp ý ẩn danh này?")) return;
    try {
      await deleteClassFeedback(feedbackId);
    } catch (e) {
      console.error("Failed to delete feedback:", e);
    }
  };

  const applyNotificationPreset = (presetType) => {
    const todayStr = new Date().toISOString().slice(0, 10);
    if (presetType === "holiday") {
      setNotifForm((prev) => ({
        ...prev,
        type: "holiday",
        title: "Thông báo lịch nghỉ học & Lịch học bù",
        message:
          "Lớp học sẽ tạm nghỉ buổi học sắp tới theo lịch của trung tâm. Lịch học bù và tài liệu tự ôn tập đã được cập nhật trong thư mục lớp.",
        highlightNumber: "Nghỉ 1 buổi",
        eventDate: todayStr,
      }));
    } else if (presetType === "score") {
      setNotifForm((prev) => ({
        ...prev,
        type: "score",
        title: "Đã công bố điểm bài kiểm tra định kỳ mới",
        message:
          "Giảng viên vừa hoàn tất chấm điểm và nhận xét chi tiết bài kiểm tra mới nhất. Học viên vui lòng vào mục Điểm số để xem kết quả.",
        highlightNumber: "100% Đã chấm",
        eventDate: todayStr,
      }));
    } else if (presetType === "tuition") {
      setNotifForm((prev) => ({
        ...prev,
        type: "tuition",
        title: "Nhắc nhở hoàn tất học phí khóa học",
        message:
          "Kính mời học viên kiểm tra số dư học phí trên cổng Student Portal và quét mã VietQR để hoàn tất đúng hạn.",
        highlightNumber: "VietQR 24/7",
        eventDate: todayStr,
      }));
    }
  };

  const handleSendNotification = async (e) => {
    e.preventDefault();
    if (!notifForm.title.trim() || !notifForm.message.trim()) return;

    setSendingNotif(true);
    setNotifBanner("");
    try {
      const selectedClass = classes.find((c) => c.classId === notifForm.classId);
      await createStudentNotification({
        type: notifForm.type,
        targetType: notifForm.classId === "ALL" ? "all" : "class",
        classId: notifForm.classId,
        classCode: selectedClass ? selectedClass.code : "TẤT CẢ",
        className: selectedClass ? selectedClass.name : "Toàn trung tâm",
        title: notifForm.title,
        message: notifForm.message,
        highlightNumber: notifForm.highlightNumber,
        eventDate: notifForm.eventDate,
        createdBy: currentUser?.email || "Admin",
      });

      setNotifBanner("✓ Đã phát thông báo tới Student Portal thành công!");
      setNotifForm((prev) => ({
        ...prev,
        title: "",
        message: "",
        highlightNumber: "",
      }));
      setTimeout(() => setNotifBanner(""), 5000);
    } catch (err) {
      alert("Lỗi khi gửi thông báo: " + err.message);
    } finally {
      setSendingNotif(false);
    }
  };

  const getCategoryLabel = (catId) => {
    const found = FEEDBACK_CATEGORIES.find((c) => c.id === catId);
    if (!found) return catId;
    return isVi ? found.labelVi : found.labelEn;
  };

  return (
    <div className="space-y-6">
      {/* Top Sub-Navigation Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-[#0a0a0a] p-4 rounded-2xl border-2 border-black dark:border-neutral-700 shadow-xs">
        <div>
          <h2 className="text-lg font-heading font-black text-black dark:text-white uppercase tracking-tight">
            {isVi
              ? "Hộp Thư Góp Ý Ẩn Danh & Phát Thông Báo Học Viên"
              : "Anonymous Class Feedbacks & Student Notifications"}
          </h2>
          <p className="text-xs text-neutral-500 mt-0.5">
            {isVi
              ? "Tiếp nhận đánh giá ẩn danh theo từng lớp học và gửi thông báo lịch nghỉ học, điểm số, nhắc học phí tới Student Portal"
              : "Review class-only anonymous feedback and broadcast holiday, score, and tuition alerts to Student Portal"}
          </p>
        </div>

        <div className="inline-flex p-1 bg-neutral-100 dark:bg-neutral-900 rounded-xl border border-neutral-300 dark:border-neutral-800 gap-1 self-start sm:self-center shrink-0">
          <button
            type="button"
            onClick={() => setSubTab("feedbacks")}
            className={`px-4 py-2 rounded-lg text-xs font-heading font-black uppercase tracking-wider transition flex items-center gap-2 cursor-pointer ${
              subTab === "feedbacks"
                ? "bg-black text-white dark:bg-white dark:text-black shadow-xs"
                : "text-neutral-700 dark:text-neutral-300 hover:text-black"
            }`}
          >
            <span>🕵️ Góp Ý Ẩn Danh</span>
            <span className="px-1.5 py-0.2 rounded bg-white text-black dark:bg-neutral-800 font-mono text-[11px] font-black num-rose">
              {stats.unread}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab("notifications")}
            className={`px-4 py-2 rounded-lg text-xs font-heading font-black uppercase tracking-wider transition flex items-center gap-2 cursor-pointer ${
              subTab === "notifications"
                ? "bg-black text-white dark:bg-white dark:text-black shadow-xs"
                : "text-neutral-700 dark:text-neutral-300 hover:text-black"
            }`}
          >
            <span>🔔 Phát Thông Báo Portal</span>
            <span className="px-1.5 py-0.2 rounded bg-white text-black dark:bg-neutral-800 font-mono text-[11px] font-black num-blue">
              {notifications.length}
            </span>
          </button>
        </div>
      </div>

      {subTab === "feedbacks" ? (
        <div className="space-y-6">
          {/* 1. SUMMARY METRICS WITH COLORED NUMBERS */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 bg-white dark:bg-[#0a0a0a] rounded-2xl border-2 border-black dark:border-neutral-700 shadow-xs">
              <span className="text-[11px] font-heading font-bold uppercase tracking-wider text-neutral-500 block">
                {isVi ? "Tổng lượt góp ý ẩn danh" : "Total Anonymous Feedbacks"}
              </span>
              <div className="text-3xl font-mono font-black num-blue mt-1">
                {stats.total}
              </div>
              <span className="text-[11px] text-neutral-500">
                {isVi ? "Chỉ định danh theo lớp" : "Class-only identified"}
              </span>
            </div>

            <div className="p-5 bg-white dark:bg-[#0a0a0a] rounded-2xl border-2 border-black dark:border-neutral-700 shadow-xs">
              <span className="text-[11px] font-heading font-bold uppercase tracking-wider text-neutral-500 block">
                {isVi ? "Điểm hài lòng trung bình" : "Average Class Rating"}
              </span>
              <div className="text-3xl font-mono font-black num-amber mt-1">
                {stats.avg} / 5.0 ★
              </div>
              <span className="text-[11px] text-neutral-500">
                {isVi ? "Thang điểm 5 sao" : "5-star evaluation"}
              </span>
            </div>

            <div className="p-5 bg-white dark:bg-[#0a0a0a] rounded-2xl border-2 border-black dark:border-neutral-700 shadow-xs">
              <span className="text-[11px] font-heading font-bold uppercase tracking-wider text-neutral-500 block">
                {isVi ? "Góp ý mới chưa đọc" : "Unread Feedbacks"}
              </span>
              <div className="text-3xl font-mono font-black num-rose mt-1">
                {stats.unread}
              </div>
              <span className="text-[11px] text-neutral-500">
                {isVi ? "Cần Ban Quản Trị xem xét" : "Awaiting review"}
              </span>
            </div>

            <div className="p-5 bg-white dark:bg-[#0a0a0a] rounded-2xl border-2 border-black dark:border-neutral-700 shadow-xs">
              <span className="text-[11px] font-heading font-bold uppercase tracking-wider text-neutral-500 block">
                {isVi ? "Đã tiếp nhận & xử lý" : "Resolved Feedbacks"}
              </span>
              <div className="text-3xl font-mono font-black num-emerald mt-1">
                {stats.resolved}
              </div>
              <span className="text-[11px] text-neutral-500">
                {isVi ? "Đã phản hồi cải thiện" : "Action taken"}
              </span>
            </div>
          </div>

          {/* 2. CLASS RATING BREAKDOWN STRIP */}
          {stats.byClass.length > 0 && (
            <div className="p-5 bg-white dark:bg-[#0a0a0a] rounded-2xl border border-neutral-300 dark:border-neutral-800 space-y-3">
              <h3 className="text-xs font-heading font-extrabold uppercase tracking-wider text-black dark:text-white">
                📊 {isVi ? "Thống kê điểm đánh giá theo từng Lớp học" : "Rating Breakdown by Class"}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                {stats.byClass.map((cls) => (
                  <button
                    key={cls.classCode}
                    type="button"
                    onClick={() =>
                      setFilterClass(
                        filterClass === cls.classCode ? "ALL" : cls.classCode
                      )
                    }
                    className={`p-3.5 rounded-xl border text-left transition cursor-pointer flex items-center justify-between ${
                      filterClass === cls.classCode
                        ? "bg-black text-white border-black dark:bg-white dark:text-black"
                        : "bg-neutral-50 dark:bg-neutral-900 border-neutral-300 dark:border-neutral-800 hover:border-black"
                    }`}
                  >
                    <div className="min-w-0 pr-2">
                      <div className="font-heading font-black text-xs truncate">
                        🏫 {cls.classCode}
                      </div>
                      <div className="text-[11px] opacity-75 truncate">
                        {cls.className}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-mono font-black text-sm num-amber">
                        {cls.avgRating} ★
                      </div>
                      <div className="font-mono text-[10px] font-bold num-blue">
                        {cls.count} {isVi ? "góp ý" : "items"}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* 3. FILTER BAR */}
          <div className="p-4 bg-white dark:bg-[#0a0a0a] rounded-2xl border border-neutral-300 dark:border-neutral-800 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={filterClass}
                onChange={(e) => setFilterClass(e.target.value)}
                className="px-3 py-2 rounded-xl bg-white dark:bg-black border border-neutral-300 dark:border-neutral-700 text-xs font-bold"
              >
                <option value="ALL">
                  {isVi ? "🏫 Tất cả các lớp" : "🏫 All Classes"}
                </option>
                {uniqueClassCodes.map((code) => (
                  <option key={code} value={code}>
                    Lớp: {code}
                  </option>
                ))}
              </select>

              <select
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
                className="px-3 py-2 rounded-xl bg-white dark:bg-black border border-neutral-300 dark:border-neutral-700 text-xs font-bold"
              >
                <option value="ALL">
                  {isVi ? "📂 Tất cả chủ đề" : "📂 All Categories"}
                </option>
                {FEEDBACK_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {isVi ? c.labelVi : c.labelEn}
                  </option>
                ))}
              </select>

              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="px-3 py-2 rounded-xl bg-white dark:bg-black border border-neutral-300 dark:border-neutral-700 text-xs font-bold"
              >
                <option value="ALL">
                  {isVi ? "📌 Tất cả trạng thái" : "📌 All Statuses"}
                </option>
                <option value="unread">{isVi ? "Chưa đọc (Mới)" : "Unread"}</option>
                <option value="read">{isVi ? "Đã xem" : "Read"}</option>
                <option value="resolved">{isVi ? "Đã xử lý" : "Resolved"}</option>
              </select>
            </div>

            <span className="text-xs font-mono font-bold">
              {isVi ? "Hiển thị:" : "Showing:"}{" "}
              <strong className="num-blue">{filteredFeedbacks.length}</strong> /{" "}
              <strong className="num-emerald">{feedbacks.length}</strong>
            </span>
          </div>

          {/* 4. FEEDBACK LIST */}
          {loading ? (
            <div className="py-16 text-center text-xs text-neutral-500">
              Đang tải dữ liệu góp ý ẩn danh...
            </div>
          ) : filteredFeedbacks.length === 0 ? (
            <div className="p-12 bg-white dark:bg-[#0a0a0a] rounded-2xl border border-neutral-300 dark:border-neutral-800 text-center space-y-2">
              <div className="text-3xl">🕵️</div>
              <h3 className="text-sm font-heading font-bold text-black dark:text-white">
                {isVi
                  ? "Chưa có đóng góp ý kiến ẩn danh nào trong bộ lọc này"
                  : "No anonymous feedbacks found"}
              </h3>
              <p className="text-xs text-neutral-500">
                {isVi
                  ? "Khi học viên gửi đánh giá từ Student Portal, ý kiến sẽ xuất hiện tại đây kèm theo Mã lớp."
                  : "When students submit feedback from the Student Portal, it will appear here with their Class code."}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredFeedbacks.map((fb) => {
                const numColor =
                  fb.rating >= 4
                    ? "num-emerald"
                    : fb.rating === 3
                    ? "num-amber"
                    : "num-rose";

                return (
                  <div
                    key={fb.feedbackId}
                    className={`p-5 sm:p-6 bg-white dark:bg-[#0a0a0a] rounded-2xl border-2 transition shadow-xs ${
                      fb.status === "unread"
                        ? "border-black dark:border-white"
                        : "border-neutral-200 dark:border-neutral-800"
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-neutral-200 dark:border-neutral-800">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="px-2.5 py-1 rounded-lg bg-black text-white dark:bg-white dark:text-black font-heading font-black text-xs uppercase tracking-wider">
                          🏫 Lớp: {fb.classCode || "CHUNG"}
                        </span>
                        <span className="text-xs font-bold text-black dark:text-white">
                          {fb.className}
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-neutral-100 dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 text-[11px] font-bold">
                          🕵️ Học viên ẩn danh
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-neutral-100 dark:bg-neutral-900 text-[11px] font-medium">
                          {getCategoryLabel(fb.category)}
                        </span>
                      </div>

                      <div className="flex items-center gap-3 self-end sm:self-center">
                        <span className="text-[11px] font-mono text-neutral-500">
                          {fb.createdAtIso
                            ? fb.createdAtIso.replace("T", " ").slice(0, 16)
                            : ""}
                        </span>
                        <div
                          className={`px-3 py-1 rounded-xl bg-neutral-100 dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 font-mono font-black text-sm ${numColor}`}
                        >
                          {fb.rating} / 5 ★
                        </div>
                      </div>
                    </div>

                    {/* Criteria Sub-ratings */}
                    {fb.criteriaRatings && (
                      <div className="grid grid-cols-3 gap-2 my-3 p-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-900 text-xs">
                        <div>
                          <span className="text-neutral-500">Giảng dạy:</span>{" "}
                          <strong className="font-mono num-emerald">
                            {fb.criteriaRatings.teaching || fb.rating}/5
                          </strong>
                        </div>
                        <div>
                          <span className="text-neutral-500">Tài liệu:</span>{" "}
                          <strong className="font-mono num-amber">
                            {fb.criteriaRatings.materials || fb.rating}/5
                          </strong>
                        </div>
                        <div>
                          <span className="text-neutral-500">Hỗ trợ:</span>{" "}
                          <strong className="font-mono num-blue">
                            {fb.criteriaRatings.support || fb.rating}/5
                          </strong>
                        </div>
                      </div>
                    )}

                    {/* Feedback Content */}
                    <p className="text-xs sm:text-sm text-black dark:text-white leading-relaxed whitespace-pre-line my-3 font-medium">
                      &ldquo;{fb.content}&rdquo;
                    </p>

                    {/* Admin Note if present */}
                    {fb.adminNote && (
                      <div className="p-3 rounded-xl bg-neutral-100 dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 text-xs mb-3">
                        <strong className="font-heading uppercase">
                          📌 Ghi chú xử lý của Admin:
                        </strong>{" "}
                        <span>{fb.adminNote}</span>
                      </div>
                    )}

                    {editingNoteId === fb.feedbackId && (
                      <div className="mt-3 p-3 rounded-xl bg-neutral-50 dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 space-y-2">
                        <textarea
                          rows={2}
                          value={noteDraft}
                          onChange={(e) => setNoteDraft(e.target.value)}
                          placeholder="Nhập ghi chú xử lý nội bộ của Ban Quản Trị..."
                          className="w-full p-2.5 rounded-lg bg-white dark:bg-black border border-neutral-300 dark:border-neutral-700 text-xs"
                        />
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingNoteId(null)}
                            className="px-3 py-1 rounded-lg border border-neutral-300 text-xs font-bold"
                          >
                            Hủy
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSaveAdminNote(fb.feedbackId)}
                            className="px-3 py-1 rounded-lg bg-black text-white dark:bg-white dark:text-black text-xs font-bold"
                          >
                            Lưu ghi chú
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Action Footer */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-neutral-100 dark:border-neutral-800 text-xs">
                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2 py-0.5 rounded font-heading font-bold text-[10px] uppercase ${
                            fb.status === "unread"
                              ? "bg-black text-white dark:bg-white dark:text-black"
                              : fb.status === "resolved"
                              ? "bg-neutral-200 text-black dark:bg-neutral-800 dark:text-white"
                              : "bg-neutral-100 text-neutral-600"
                          }`}
                        >
                          {fb.status === "unread"
                            ? "● Chưa đọc"
                            : fb.status === "resolved"
                            ? "✓ Đã xử lý"
                            : "Đã xem"}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        {fb.status === "unread" && (
                          <button
                            type="button"
                            onClick={() =>
                              handleStatusChange(fb.feedbackId, "read")
                            }
                            className="px-3 py-1.5 rounded-lg border border-neutral-300 dark:border-neutral-700 hover:border-black text-xs font-bold cursor-pointer"
                          >
                            Đánh dấu đã xem
                          </button>
                        )}
                        {fb.status !== "resolved" && (
                          <button
                            type="button"
                            onClick={() =>
                              handleStatusChange(fb.feedbackId, "resolved")
                            }
                            className="px-3 py-1.5 rounded-lg bg-black text-white dark:bg-white dark:text-black text-xs font-bold cursor-pointer"
                          >
                            ✓ Đánh dấu Đã xử lý
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setEditingNoteId(fb.feedbackId);
                            setNoteDraft(fb.adminNote || "");
                          }}
                          className="px-3 py-1.5 rounded-lg border border-neutral-300 dark:border-neutral-700 text-xs font-bold cursor-pointer"
                        >
                          📝 Ghi chú
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteFeedback(fb.feedbackId)}
                          className="px-2.5 py-1.5 rounded-lg text-neutral-500 hover:text-black dark:hover:text-white text-xs font-bold cursor-pointer"
                        >
                          Xóa
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* TAB 2: BROADCAST STUDENT NOTIFICATIONS (HOLIDAYS, SCORES, TUITION) */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Create Notification Form */}
          <div className="lg:col-span-6 bg-white dark:bg-[#0a0a0a] p-6 rounded-2xl border-2 border-black dark:border-neutral-700 space-y-5">
            <div>
              <h3 className="text-base font-heading font-black text-black dark:text-white uppercase">
                🔔 Phát Thông Báo Tới Student Portal
              </h3>
              <p className="text-xs text-neutral-500 mt-0.5">
                Gửi thông báo Lịch nghỉ học / Học bù, Điểm số mới chấm, hoặc Nhắc học phí trực tiếp tới bảng thông báo của học viên.
              </p>
            </div>

            {/* Quick Template Presets */}
            <div className="space-y-1.5">
              <span className="text-[10px] font-heading font-bold uppercase tracking-wider text-neutral-500 block">
                Mẫu điền nhanh (1-Click):
              </span>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => applyNotificationPreset("holiday")}
                  className="px-3 py-1.5 rounded-xl bg-neutral-100 hover:bg-black hover:text-white dark:bg-neutral-900 text-xs font-bold border border-neutral-300 dark:border-neutral-700 transition cursor-pointer"
                >
                  🗓️ Mẫu Lịch nghỉ học
                </button>
                <button
                  type="button"
                  onClick={() => applyNotificationPreset("score")}
                  className="px-3 py-1.5 rounded-xl bg-neutral-100 hover:bg-black hover:text-white dark:bg-neutral-900 text-xs font-bold border border-neutral-300 dark:border-neutral-700 transition cursor-pointer"
                >
                  🎯 Mẫu Đã chấm điểm
                </button>
                <button
                  type="button"
                  onClick={() => applyNotificationPreset("tuition")}
                  className="px-3 py-1.5 rounded-xl bg-neutral-100 hover:bg-black hover:text-white dark:bg-neutral-900 text-xs font-bold border border-neutral-300 dark:border-neutral-700 transition cursor-pointer"
                >
                  💳 Mẫu Nhắc học phí
                </button>
              </div>
            </div>

            {notifBanner && (
              <div className="p-3 rounded-xl bg-black text-white text-xs font-bold">
                {notifBanner}
              </div>
            )}

            <form onSubmit={handleSendNotification} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-heading font-bold uppercase block mb-1">
                    Loại thông báo
                  </label>
                  <select
                    value={notifForm.type}
                    onChange={(e) =>
                      setNotifForm({ ...notifForm, type: e.target.value })
                    }
                    className="w-full px-3 py-2.5 rounded-xl border border-black dark:border-neutral-700 text-xs font-bold"
                  >
                    <option value="holiday">🗓️ Lịch nghỉ học / Học bù</option>
                    <option value="score">🎯 Điểm số được chấm</option>
                    <option value="tuition">💳 Nhắc nhở học phí</option>
                    <option value="homework">📝 Nhắc bài tập về nhà</option>
                    <option value="general">📢 Thông báo chung</option>
                  </select>
                </div>

                <div>
                  <label className="text-[11px] font-heading font-bold uppercase block mb-1">
                    Gửi tới Lớp học
                  </label>
                  <select
                    value={notifForm.classId}
                    onChange={(e) =>
                      setNotifForm({ ...notifForm, classId: e.target.value })
                    }
                    className="w-full px-3 py-2.5 rounded-xl border border-black dark:border-neutral-700 text-xs font-bold"
                  >
                    <option value="ALL">🌐 Toàn bộ học viên Trung tâm</option>
                    {classes.map((c) => (
                      <option key={c.classId} value={c.classId}>
                        🏫 {c.code} - {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="text-[11px] font-heading font-bold uppercase block mb-1">
                  Tiêu đề thông báo *
                </label>
                <input
                  type="text"
                  required
                  value={notifForm.title}
                  onChange={(e) =>
                    setNotifForm({ ...notifForm, title: e.target.value })
                  }
                  placeholder="VD: Thông báo nghỉ học Thứ 6 (30/11) & Lịch học bù"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-black dark:border-neutral-700 text-xs font-bold"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-heading font-bold uppercase block mb-1">
                    Con số / Mốc nổi bật (Có màu)
                  </label>
                  <input
                    type="text"
                    value={notifForm.highlightNumber}
                    onChange={(e) =>
                      setNotifForm({
                        ...notifForm,
                        highlightNumber: e.target.value,
                      })
                    }
                    placeholder="VD: Nghỉ 30/11, 850/990, 1.500.000 ₫"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-black dark:border-neutral-700 text-xs font-mono font-bold"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-heading font-bold uppercase block mb-1">
                    Ngày áp dụng
                  </label>
                  <input
                    type="date"
                    value={notifForm.eventDate}
                    onChange={(e) =>
                      setNotifForm({ ...notifForm, eventDate: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-black dark:border-neutral-700 text-xs font-mono font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] font-heading font-bold uppercase block mb-1">
                  Nội dung thông báo chi tiết *
                </label>
                <textarea
                  rows={4}
                  required
                  value={notifForm.message}
                  onChange={(e) =>
                    setNotifForm({ ...notifForm, message: e.target.value })
                  }
                  placeholder="Nhập nội dung chi tiết hiển thị trên Student Portal..."
                  className="w-full p-3.5 rounded-xl border border-black dark:border-neutral-700 text-xs"
                />
              </div>

              <button
                type="submit"
                disabled={sendingNotif}
                className="w-full py-3 rounded-xl bg-black hover:bg-neutral-800 text-white dark:bg-white dark:text-black font-heading font-black text-xs uppercase tracking-wider transition cursor-pointer"
              >
                {sendingNotif
                  ? "Đang gửi..."
                  : "🚀 Phát Thông Báo Tới Student Portal"}
              </button>
            </form>
          </div>

          {/* Right: Active Custom Notifications History */}
          <div className="lg:col-span-6 bg-white dark:bg-[#0a0a0a] p-6 rounded-2xl border border-neutral-300 dark:border-neutral-800 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-heading font-black text-black dark:text-white uppercase">
                📋 Lịch Sử Thông Báo Đã Phát
              </h3>
              <span className="font-mono text-xs font-black num-blue">
                {notifications.length} thông báo
              </span>
            </div>

            {notifications.length === 0 ? (
              <div className="py-12 text-center text-xs text-neutral-500">
                Chưa có thông báo thủ công nào được phát. (Hệ thống vẫn luôn tự động báo điểm mới, học phí và ngày lễ cho học viên).
              </div>
            ) : (
              <div className="space-y-3 max-h-[540px] overflow-y-auto pr-1">
                {notifications.map((n) => {
                  const meta =
                    NOTIFICATION_TYPES[n.type] || NOTIFICATION_TYPES.general;
                  return (
                    <div
                      key={n.notificationId}
                      className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 flex items-start justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span>{meta.icon}</span>
                          <span className="px-2 py-0.5 rounded bg-black text-white dark:bg-white dark:text-black font-heading font-bold text-[10px] uppercase">
                            {n.classCode || "TẤT CẢ"}
                          </span>
                          {n.highlightNumber && (
                            <span
                              className={`font-mono font-black text-xs ${meta.numColor}`}
                            >
                              {n.highlightNumber}
                            </span>
                          )}
                          {n.eventDate && (
                            <span className="font-mono text-[11px] text-neutral-500">
                              • {n.eventDate}
                            </span>
                          )}
                        </div>
                        <h4 className="text-xs font-heading font-bold text-black dark:text-white">
                          {n.title}
                        </h4>
                        <p className="text-xs text-neutral-600 dark:text-neutral-400">
                          {n.message}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          deleteStudentNotification(n.notificationId)
                        }
                        className="text-xs text-neutral-400 hover:text-black dark:hover:text-white font-bold shrink-0 cursor-pointer"
                      >
                        ✕
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default FeedbackAdminPage;
