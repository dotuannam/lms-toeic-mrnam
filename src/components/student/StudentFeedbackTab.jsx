import React, { useState } from "react";
import { useLanguage } from "../../context/LanguageContext";
import {
  submitAnonymousClassFeedback,
  FEEDBACK_CATEGORIES,
} from "../../services/feedbackService";

export const StudentFeedbackTab = ({ activeClass, enrolledClasses = [] }) => {
  const { lang } = useLanguage();
  const isVi = lang === "vi";

  const [selectedClassId, setSelectedClassId] = useState(
    activeClass?.classId || enrolledClasses[0]?.classId || "GENERAL"
  );
  const [rating, setRating] = useState(5);
  const [criteriaRatings, setCriteriaRatings] = useState({
    teaching: 5,
    materials: 5,
    support: 5,
  });
  const [category, setCategory] = useState("teaching");
  const [content, setContent] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submittedSuccess, setSubmittedSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [sessionSubmittedCount, setSessionSubmittedCount] = useState(0);

  const targetClass =
    enrolledClasses.find((c) => c.classId === selectedClassId) ||
    activeClass || {
      classId: "GENERAL",
      code: "CHUNG",
      name: "Lớp học Trung tâm",
      teacherName: "",
    };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");

    if (!content.trim()) {
      setErrorMsg(
        isVi
          ? "Vui lòng nhập nội dung đánh giá hoặc đóng góp ý kiến của bạn."
          : "Please enter your feedback or suggestions."
      );
      return;
    }

    setSubmitting(true);
    try {
      await submitAnonymousClassFeedback({
        classId: targetClass.classId,
        classCode: targetClass.code,
        className: targetClass.name,
        teacherName: targetClass.teacherName || "",
        rating,
        criteriaRatings,
        category,
        content,
      });

      setSubmittedSuccess(true);
      setSessionSubmittedCount((prev) => prev + 1);
      setContent("");
    } catch (err) {
      setErrorMsg(err.message || "Không thể gửi góp ý. Vui lòng thử lại.");
    } finally {
      setSubmitting(false);
    }
  };

  const renderNumberRatingSelector = (value, onChange, label) => (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3.5 rounded-xl bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800">
      <span className="text-xs font-heading font-bold text-black dark:text-white">
        {label}
      </span>
      <div className="flex items-center gap-1.5">
        {[1, 2, 3, 4, 5].map((num) => {
          const isSelected = value === num;
          const numColor =
            num >= 4 ? "num-emerald" : num === 3 ? "num-amber" : "num-rose";
          return (
            <button
              key={num}
              type="button"
              onClick={() => onChange(num)}
              className={`w-9 h-9 rounded-lg font-mono font-black text-sm transition-all cursor-pointer border-2 ${
                isSelected
                  ? "bg-black text-white border-black dark:bg-white dark:text-black dark:border-white scale-105 shadow-sm"
                  : "bg-white text-black border-neutral-300 hover:border-black dark:bg-neutral-950 dark:border-neutral-700"
              }`}
            >
              <span className={numColor}>{num}</span>
            </button>
          );
        })}
        <span className="ml-2 font-mono text-xs font-black num-amber">
          {value} / 5
        </span>
      </div>
    </div>
  );

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* 1. ANONYMOUS GUARANTEE BANNER */}
      <div className="bg-black text-white rounded-2xl p-6 sm:p-8 border-2 border-black dark:border-neutral-700 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white text-black text-[11px] font-heading font-black uppercase tracking-wider">
              <span>🕵️</span>
              <span>
                {isVi
                  ? "Chế độ Ẩn danh Tuyệt đối"
                  : "Strictly Anonymous Mode"}
              </span>
              <span className="font-mono font-black num-emerald">100%</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-heading font-black text-white uppercase tracking-tight">
              {isVi
                ? "Đánh Giá & Đóng Góp Ý Kiến Lớp Học"
                : "Anonymous Class Feedback & Review"}
            </h2>
            <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed">
              {isVi
                ? "Mọi ý kiến đóng góp của bạn được gửi trực tiếp về Admin Dashboard ở chế độ ẩn danh. Hệ thống hoàn toàn KHÔNG lưu tên, mã học viên hay email của bạn — Ban Quản Trị chỉ ghi nhận tên Lớp học để nâng cao chất lượng giảng dạy."
                : "Your feedback is sent directly to the Admin Dashboard anonymously. The system NEVER stores your name, student ID, or email — only your class code is recorded to improve teaching quality."}
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-neutral-900 border border-neutral-700 text-center shrink-0 min-w-[140px]">
            <span className="text-[10px] font-heading font-bold uppercase tracking-wider text-neutral-400 block">
              {isVi ? "Thông tin gửi đi" : "Recorded Info"}
            </span>
            <div className="text-sm font-mono font-black text-white mt-1">
              {targetClass.code || "CLASS"}
            </div>
            <span className="text-[10px] font-mono num-emerald font-bold block mt-1">
              0 Định danh cá nhân
            </span>
          </div>
        </div>
      </div>

      {/* 2. FEEDBACK FORM CARD */}
      <div className="bg-white dark:bg-[#0a0a0a] rounded-2xl border-2 border-black dark:border-neutral-700 p-6 sm:p-8 shadow-sm">
        {submittedSuccess ? (
          <div className="py-8 text-center space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-black text-white dark:bg-white dark:text-black mx-auto flex items-center justify-center text-3xl font-bold">
              ✓
            </div>
            <h3 className="text-xl font-heading font-black text-black dark:text-white uppercase">
              {isVi
                ? "Đã Gửi Đóng Góp Ý Kiến Ẩn Danh Thành Công!"
                : "Anonymous Feedback Submitted Successfully!"}
            </h3>
            <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-300 max-w-md mx-auto leading-relaxed">
              {isVi ? (
                <>
                  Cảm ơn bạn đã đóng góp ý kiến cho lớp{" "}
                  <strong className="text-black dark:text-white">
                    {targetClass.code} - {targetClass.name}
                  </strong>
                  . Phản hồi của bạn (Điểm đánh giá:{" "}
                  <strong className="font-mono num-amber">{rating} / 5</strong>)
                  đã được chuyển tới Admin Dashboard.
                </>
              ) : (
                <>
                  Thank you for your feedback for class{" "}
                  <strong>{targetClass.code}</strong>. Your rating (
                  <strong className="font-mono num-amber">{rating} / 5</strong>)
                  has been sent to the Admin Dashboard.
                </>
              )}
            </p>
            {sessionSubmittedCount > 0 && (
              <div className="text-xs font-mono text-neutral-500">
                {isVi ? "Số lượt góp ý đã gửi trong phiên này:" : "Submitted in this session:"}{" "}
                <strong className="num-emerald">{sessionSubmittedCount}</strong>
              </div>
            )}
            <div className="pt-2">
              <button
                type="button"
                onClick={() => setSubmittedSuccess(false)}
                className="px-6 py-2.5 bg-black hover:bg-neutral-800 text-white dark:bg-white dark:text-black font-heading font-bold text-xs uppercase tracking-wider rounded-xl transition cursor-pointer"
              >
                {isVi ? "Gửi Thêm Góp Ý Khác" : "Send Another Feedback"}
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Metadata Preview Strip: Class-Only Identification */}
            <div className="p-4 rounded-xl bg-neutral-100 dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-0.5">
                <span className="text-[10px] font-heading font-bold uppercase tracking-wider text-neutral-500 block">
                  {isVi
                    ? "Lớp học được ghi nhận (Ẩn danh học viên)"
                    : "Identified Class (Student Anonymous)"}
                </span>
                <div className="text-sm font-heading font-black text-black dark:text-white flex items-center gap-2">
                  <span>🏫 {targetClass.code} — {targetClass.name}</span>
                </div>
              </div>

              {enrolledClasses.length > 1 && (
                <select
                  value={selectedClassId}
                  onChange={(e) => setSelectedClassId(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-white dark:bg-black border border-black dark:border-neutral-700 text-xs font-bold text-black dark:text-white"
                >
                  {enrolledClasses.map((c) => (
                    <option key={c.classId} value={c.classId}>
                      {c.code} - {c.name}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {errorMsg && (
              <div className="p-3.5 rounded-xl bg-neutral-100 border-2 border-black text-black text-xs font-bold">
                ⚠️ {errorMsg}
              </div>
            )}

            {/* Overall Rating (1-5 with colored numbers) */}
            <div className="space-y-2">
              <label className="text-xs font-heading font-extrabold uppercase tracking-wider text-black dark:text-white block">
                {isVi
                  ? "1. Mức độ hài lòng tổng thể của bạn về lớp học"
                  : "1. Overall Class Satisfaction Score"}
              </label>
              <div className="grid grid-cols-5 gap-2 sm:gap-3">
                {[1, 2, 3, 4, 5].map((num) => {
                  const active = rating === num;
                  const numColor =
                    num >= 4
                      ? "num-emerald"
                      : num === 3
                      ? "num-amber"
                      : "num-rose";
                  const labelsVi = {
                    1: "Cần cải thiện",
                    2: "Trung bình",
                    3: "Khá ổn",
                    4: "Tốt",
                    5: "Rất xuất sắc",
                  };
                  return (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setRating(num)}
                      className={`p-3 rounded-xl border-2 text-center transition-all cursor-pointer ${
                        active
                          ? "bg-black text-white border-black dark:bg-white dark:text-black dark:border-white shadow-md scale-[1.02]"
                          : "bg-white text-black border-neutral-300 hover:border-black dark:bg-neutral-950 dark:text-white dark:border-neutral-800"
                      }`}
                    >
                      <div className={`text-2xl font-mono font-black ${numColor}`}>
                        {num} ★
                      </div>
                      <span className="text-[10px] font-bold block mt-1 opacity-85">
                        {labelsVi[num]}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Detailed Criteria Ratings */}
            <div className="space-y-2.5">
              <label className="text-xs font-heading font-extrabold uppercase tracking-wider text-black dark:text-white block">
                {isVi
                  ? "2. Đánh giá chi tiết theo tiêu chí (Thang điểm 1 - 5)"
                  : "2. Detailed Criteria Evaluation (1 - 5 Scale)"}
              </label>
              {renderNumberRatingSelector(
                criteriaRatings.teaching,
                (v) => setCriteriaRatings((p) => ({ ...p, teaching: v })),
                isVi
                  ? "👨‍🏫 Chất lượng giảng dạy & truyền đạt của Giảng viên"
                  : "👨‍🏫 Instructor Teaching Quality"
              )}
              {renderNumberRatingSelector(
                criteriaRatings.materials,
                (v) => setCriteriaRatings((p) => ({ ...p, materials: v })),
                isVi
                  ? "📚 Giáo trình, Slide bài giảng & Đề luyện tập"
                  : "📚 Courseware, Slides & Practice Tests"
              )}
              {renderNumberRatingSelector(
                criteriaRatings.support,
                (v) => setCriteriaRatings((p) => ({ ...p, support: v })),
                isVi
                  ? "⚡ Tốc độ chấm bài & Hỗ trợ giải đáp thắc mắc"
                  : "⚡ Grading Speed & Academic Support"
              )}
            </div>

            {/* Category Selector */}
            <div className="space-y-2">
              <label className="text-xs font-heading font-extrabold uppercase tracking-wider text-black dark:text-white block">
                {isVi ? "3. Chủ đề góp ý chính" : "3. Feedback Category"}
              </label>
              <div className="flex flex-wrap gap-2">
                {FEEDBACK_CATEGORIES.map((cat) => {
                  const active = category === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCategory(cat.id)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-heading font-bold transition cursor-pointer border ${
                        active
                          ? "bg-black text-white border-black dark:bg-white dark:text-black dark:border-white"
                          : "bg-neutral-50 text-neutral-700 border-neutral-300 hover:border-black dark:bg-neutral-900 dark:text-neutral-300 dark:border-neutral-700"
                      }`}
                    >
                      {isVi ? cat.labelVi : cat.labelEn}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Feedback Textarea */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-heading font-extrabold uppercase tracking-wider text-black dark:text-white">
                  {isVi
                    ? "4. Nội dung đánh giá / Đề xuất cải thiện *"
                    : "4. Your Honest Feedback & Suggestions *"}
                </label>
                <span className="text-[11px] font-mono font-bold num-blue">
                  {content.length} ký tự
                </span>
              </div>
              <textarea
                rows={5}
                required
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder={
                  isVi
                    ? "Hãy chia sẻ thẳng thắn cảm nhận của bạn về tốc độ bài giảng, bài tập, tài liệu hoặc bất kỳ điều gì bạn mong muốn lớp học cải thiện tốt hơn..."
                    : "Share your thoughts on lesson speed, homework, materials, or anything we can improve..."
                }
                className="w-full p-4 rounded-xl bg-white dark:bg-neutral-950 border-2 border-black dark:border-neutral-700 text-xs sm:text-sm text-black dark:text-white placeholder:text-neutral-400 focus:outline-none"
              />
            </div>

            {/* Submit Button */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-neutral-200 dark:border-neutral-800">
              <div className="text-[11px] text-neutral-500 flex items-center gap-1.5">
                <span>🔒</span>
                <span>
                  {isVi
                    ? "Gửi ẩn danh • Chỉ hiển thị mã lớp "
                    : "Sent anonymously • Only shows class "}
                  <strong className="text-black dark:text-white">
                    [{targetClass.code}]
                  </strong>
                </span>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-3 bg-black hover:bg-neutral-800 text-white dark:bg-white dark:hover:bg-neutral-200 dark:text-black font-heading font-black text-xs uppercase tracking-wider rounded-xl shadow-md transition cursor-pointer disabled:opacity-50"
              >
                {submitting
                  ? isVi
                    ? "Đang gửi ẩn danh..."
                    : "Sending..."
                  : isVi
                  ? "🚀 Gửi Ý Kiến Về Admin Dashboard"
                  : "🚀 Send Anonymous Feedback"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default StudentFeedbackTab;
