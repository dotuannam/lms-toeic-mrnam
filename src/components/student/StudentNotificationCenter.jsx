import React, { useState, useEffect, useMemo } from "react";
import { useLanguage } from "../../context/LanguageContext";
import {
  NOTIFICATION_TYPES,
  subscribeCustomNotifications,
  buildSmartStudentNotifications,
  getReadNotificationIds,
  markNotificationAsRead,
  markAllNotificationsAsRead,
} from "../../services/notificationService";

export const StudentNotificationCenter = ({
  student,
  activeClass,
  enrolledClasses = [],
  scores = [],
  classroomGrades = [],
  tuition = null,
  onOpenQrModal,
  onNavigateTab,
}) => {
  const { lang } = useLanguage();
  const isVi = lang === "vi";

  const [customNotifications, setCustomNotifications] = useState([]);
  const [filterType, setFilterType] = useState("all"); // "all" | "score" | "holiday" | "tuition" | "homework"
  const [isExpanded, setIsExpanded] = useState(false);

  const studentKey = student?.studentId || student?.email || "default_student";
  const [readMap, setReadMap] = useState(() => getReadNotificationIds(studentKey));

  useEffect(() => {
    setReadMap(getReadNotificationIds(studentKey));
  }, [studentKey]);

  useEffect(() => {
    const unsub = subscribeCustomNotifications((list) => {
      setCustomNotifications(list || []);
    });
    return () => {
      if (typeof unsub === "function") unsub();
    };
  }, []);

  const allNotifications = useMemo(() => {
    return buildSmartStudentNotifications({
      student,
      activeClass,
      enrolledClasses,
      scores,
      classroomGrades,
      tuition,
      customNotifications,
      isVi,
    });
  }, [
    student,
    activeClass,
    enrolledClasses,
    scores,
    classroomGrades,
    tuition,
    customNotifications,
    isVi,
  ]);

  const unreadCount = useMemo(() => {
    return allNotifications.filter((n) => !readMap[n.id]).length;
  }, [allNotifications, readMap]);

  const countsByType = useMemo(() => {
    return {
      all: allNotifications.length,
      score: allNotifications.filter((n) => n.type === "score").length,
      holiday: allNotifications.filter((n) => n.type === "holiday" || n.type === "general").length,
      tuition: allNotifications.filter((n) => n.type === "tuition").length,
      homework: allNotifications.filter((n) => n.type === "homework").length,
    };
  }, [allNotifications]);

  const filteredList = useMemo(() => {
    if (filterType === "all") return allNotifications;
    if (filterType === "holiday") {
      return allNotifications.filter((n) => n.type === "holiday" || n.type === "general");
    }
    return allNotifications.filter((n) => n.type === filterType);
  }, [allNotifications, filterType]);

  const visibleList = isExpanded ? filteredList : filteredList.slice(0, 3);

  const handleMarkRead = (notifId) => {
    const updated = markNotificationAsRead(studentKey, notifId);
    setReadMap({ ...updated });
  };

  const handleMarkAllRead = () => {
    const updated = markAllNotificationsAsRead(studentKey, allNotifications);
    setReadMap({ ...updated });
  };

  const handleActionClick = (notif) => {
    handleMarkRead(notif.id);
    if (notif.actionType === "open_qr" && onOpenQrModal) {
      onOpenQrModal();
    } else if (notif.actionType === "view_classroom_grades" && onNavigateTab) {
      onNavigateTab("classroom_grades");
    } else if (notif.actionType === "view_scores" && onNavigateTab) {
      onNavigateTab("overview");
      const el = document.getElementById("student-score-history-section");
      if (el) el.scrollIntoView({ behavior: "smooth" });
    }
  };

  if (allNotifications.length === 0) {
    return null;
  }

  return (
    <div className="bg-white dark:bg-[#0a0a0a] rounded-2xl border-2 border-black dark:border-neutral-700 shadow-sm overflow-hidden">
      {/* Top Bar */}
      <div className="p-4 sm:p-5 bg-black text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="relative w-10 h-10 rounded-xl bg-white text-black flex items-center justify-center text-lg font-bold shrink-0">
            <span>🔔</span>
            {unreadCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1 rounded-full bg-white border-2 border-black font-mono text-[11px] font-black num-rose flex items-center justify-center shadow-sm">
                {unreadCount}
              </span>
            )}
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm sm:text-base font-heading font-black uppercase tracking-wide text-white">
                {isVi
                  ? "Trung Tâm Thông Báo Học Viên"
                  : "Student Notification Center"}
              </h3>
              <span className="px-2 py-0.5 rounded-full bg-neutral-800 border border-neutral-700 text-[11px] font-mono font-black num-amber">
                {unreadCount} {isVi ? "chưa đọc" : "unread"} / {allNotifications.length}
              </span>
            </div>
            <p className="text-[11px] text-neutral-300 mt-0.5">
              {isVi
                ? "Cập nhật tự động: Điểm số mới chấm, Lịch nghỉ học / Học bù và Nhắc nhở học phí"
                : "Automatic updates: Graded scores, Class holiday notices, and Tuition reminders"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={handleMarkAllRead}
              className="px-3 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-white text-[11px] font-heading font-bold uppercase tracking-wider border border-neutral-700 transition cursor-pointer"
            >
              ✓ {isVi ? "Đánh dấu đã đọc" : "Mark all read"}
            </button>
          )}
          {filteredList.length > 3 && (
            <button
              type="button"
              onClick={() => setIsExpanded(!isExpanded)}
              className="px-3 py-1.5 rounded-xl bg-white text-black hover:bg-neutral-200 text-[11px] font-heading font-black uppercase tracking-wider transition cursor-pointer"
            >
              {isExpanded
                ? isVi
                  ? "Thu gọn ↑"
                  : "Collapse ↑"
                : isVi
                ? `Xem tất cả (${filteredList.length}) ↓`
                : `View all (${filteredList.length}) ↓`}
            </button>
          )}
        </div>
      </div>

      {/* Category Filter Tabs */}
      <div className="px-4 py-2.5 bg-neutral-100 dark:bg-neutral-900 border-b border-neutral-200 dark:border-neutral-800 flex items-center gap-1.5 overflow-x-auto scrollbar-none">
        {[
          {
            id: "all",
            label: isVi ? "Tất cả" : "All",
            count: countsByType.all,
            numClass: "num-emerald",
          },
          {
            id: "score",
            label: isVi ? "🎯 Điểm số đã chấm" : "🎯 Graded Scores",
            count: countsByType.score,
            numClass: "num-amber",
          },
          {
            id: "holiday",
            label: isVi ? "🗓️ Lịch nghỉ / Thông báo" : "🗓️ Holidays & Schedule",
            count: countsByType.holiday,
            numClass: "num-blue",
          },
          {
            id: "tuition",
            label: isVi ? "💳 Nhắc học phí" : "💳 Tuition",
            count: countsByType.tuition,
            numClass: "num-rose",
          },
          {
            id: "homework",
            label: isVi ? "📝 Bài tập" : "📝 Homework",
            count: countsByType.homework,
            numClass: "num-violet",
          },
        ].map((tab) => {
          const active = filterType === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterType(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-heading font-bold whitespace-nowrap transition flex items-center gap-1.5 cursor-pointer border ${
                active
                  ? "bg-black text-white border-black dark:bg-white dark:text-black dark:border-white shadow-2xs"
                  : "bg-white text-black border-neutral-300 hover:border-black dark:bg-neutral-950 dark:text-white dark:border-neutral-800"
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`px-1.5 py-0.2 rounded bg-neutral-100 dark:bg-neutral-800 font-mono text-[11px] font-black ${tab.numClass}`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Notification List */}
      <div className="divide-y divide-neutral-200 dark:divide-neutral-800">
        {visibleList.length === 0 ? (
          <div className="py-8 text-center text-xs text-neutral-500">
            {isVi
              ? "Không có thông báo nào trong mục này."
              : "No notifications in this category."}
          </div>
        ) : (
          visibleList.map((notif) => {
            const isRead = Boolean(readMap[notif.id]);
            const meta =
              NOTIFICATION_TYPES[notif.type] || NOTIFICATION_TYPES.general;

            return (
              <div
                key={notif.id}
                onClick={() => handleMarkRead(notif.id)}
                className={`p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition cursor-pointer ${
                  isRead
                    ? "bg-white dark:bg-[#0a0a0a] opacity-80 hover:opacity-100"
                    : "bg-neutral-50/90 dark:bg-neutral-900/70 hover:bg-neutral-100 dark:hover:bg-neutral-900"
                }`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-black text-white dark:bg-white dark:text-black flex items-center justify-center text-base shrink-0 mt-0.5">
                    {meta.icon}
                  </div>
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      {!isRead && (
                        <span className="w-2 h-2 rounded-full bg-black dark:bg-white shrink-0" />
                      )}
                      <span className="px-2 py-0.5 rounded bg-black text-white dark:bg-white dark:text-black font-heading font-bold text-[10px] uppercase tracking-wider">
                        {notif.classBadge}
                      </span>
                      <span className="text-[11px] font-heading font-bold text-neutral-500 uppercase">
                        {isVi ? meta.labelVi : meta.labelEn}
                      </span>
                      {notif.dateLabel && (
                        <span className="text-[11px] font-mono font-bold num-blue">
                          • {notif.dateLabel}
                        </span>
                      )}
                    </div>
                    <h4 className="text-xs sm:text-sm font-heading font-extrabold text-black dark:text-white">
                      {notif.title}
                    </h4>
                    <p className="text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed">
                      {notif.message}
                    </p>
                  </div>
                </div>

                {/* Right: Colored Metric Number & Action Button */}
                <div className="flex items-center gap-2.5 self-end sm:self-center shrink-0">
                  {notif.highlightNumber && (
                    <div className="px-3 py-1.5 rounded-xl bg-neutral-100 dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 text-right">
                      <span
                        className={`font-mono font-black text-sm sm:text-base ${meta.numColor}`}
                      >
                        {notif.highlightNumber}
                      </span>
                    </div>
                  )}

                  {notif.actionType === "open_qr" && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleActionClick(notif);
                      }}
                      className="px-3 py-2 rounded-xl bg-black hover:bg-neutral-800 text-white dark:bg-white dark:text-black font-heading font-black text-[11px] uppercase tracking-wider transition cursor-pointer"
                    >
                      {isVi ? "Đóng học phí →" : "Pay QR →"}
                    </button>
                  )}

                  {notif.actionType === "view_scores" && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleActionClick(notif);
                      }}
                      className="px-3 py-2 rounded-xl bg-black hover:bg-neutral-800 text-white dark:bg-white dark:text-black font-heading font-black text-[11px] uppercase tracking-wider transition cursor-pointer"
                    >
                      {isVi ? "Xem điểm →" : "View Score →"}
                    </button>
                  )}

                  {notif.actionType === "view_classroom_grades" && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleActionClick(notif);
                      }}
                      className="px-3 py-2 rounded-xl bg-black hover:bg-neutral-800 text-white dark:bg-white dark:text-black font-heading font-black text-[11px] uppercase tracking-wider transition cursor-pointer"
                    >
                      {isVi ? "Chi tiết →" : "Details →"}
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default StudentNotificationCenter;
