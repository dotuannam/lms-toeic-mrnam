import {
  formatVND,
  formatDateVN,
  formatDateTimeVN,
  translateRole,
  translateAction,
  truncate,
  buildZaloLink,
} from "./formatters.js";

const DIVIDER = "──────────────────────";

const resolveTimestamp = (docOrLog) => {
  if (docOrLog?.submittedAt?.toDate) return docOrLog.submittedAt.toDate();
  if (docOrLog?.createdAt?.toDate) return docOrLog.createdAt.toDate();
  if (docOrLog?.timestamp) return new Date(docOrLog.timestamp);
  return new Date();
};

export const appendFooter = (body, footerText = "TOEIC MR.NAM LMS • Quản Trị Thời Gian Thực", ts = new Date()) => {
  const cleanFooter = (footerText || "TOEIC MR.NAM LMS • Quản Trị Thời Gian Thực").trim();
  return `${body}\n${DIVIDER}\n🕒 ${formatDateTimeVN(ts)} • ${cleanFooter}`;
};

/**
 * Message for TOEIC Placement Test Submission (17 questions)
 */
export const buildPlacementTestMessage = (docOrLog) => {
  const meta = docOrLog.metadata || docOrLog;
  const candidateName = meta.candidateName || docOrLog.targetName || "Thí sinh";
  const phone = meta.phone || "Chưa cung cấp";
  const zaloUrl = buildZaloLink(phone);
  const email = meta.email || "Chưa cung cấp";
  const targetGoal = meta.targetGoal || "Chưa chọn";
  const score = meta.score ?? 0;
  const total = meta.totalQuestions || 17;
  const tier = meta.tier || "Foundation";
  const course = meta.recommendedCourse || "Khóa học TOEIC Foundation";
  const percent = meta.percentage ?? Math.round((score / total) * 100);
  const timeSpent =
    meta.timeSpentSeconds != null
      ? `${Math.floor(meta.timeSpentSeconds / 60)}p ${meta.timeSpentSeconds % 60}s`
      : "N/A";

  const lines = [
    `🎯 **HỌC VIÊN VỪA HOÀN THÀNH KIỂM TRA ĐẦU VÀO!**`,
    `Thí sinh **${candidateName}** vừa nộp bài **TOEIC Mini Placement Test (${total} câu)**`,
    `🏆 Điểm số: **${score}/${total}** (${percent}%) • Xếp lớp: **${tier}** • Thời gian: **${timeSpent}**`,
    ``,
    `👤 **Thông tin liên hệ:**`,
    `- Họ tên: **${candidateName}**`,
    `- SĐT / Zalo: **${phone}**${zaloUrl ? ` (${zaloUrl})` : ""}`,
    `- Email: ${email}`,
    `- Mục tiêu: ${targetGoal}`,
    `- Khóa đề xuất: **${course}**`,
  ];

  const results = Array.isArray(meta.results) ? meta.results : [];
  if (results.length > 0) {
    const formatItem = (r) => {
      const icon = r.isCorrect ? "✅" : "❌";
      const userAns = truncate(r.userChoice || "Trống", 22);
      const corrAns = truncate((r.correctChoice || "").split("(")[0].trim(), 22);
      return r.isCorrect
        ? `${icon} C${r.qNum}: ${userAns}`
        : `${icon} C${r.qNum}: ${userAns} → ĐA: ${corrAns}`;
    };

    const listeningItems = results.filter((r) => r.section === "listening" || Number(r.qNum) <= 10);
    const readingItems = results.filter((r) => r.section !== "listening" && Number(r.qNum) > 10);

    if (listeningItems.length > 0) {
      const lCorrect = listeningItems.filter((r) => r.isCorrect).length;
      lines.push(``, `🎧 **Nghe Part 3 Cloze (${lCorrect}/${listeningItems.length} đúng):**`);
      lines.push(...listeningItems.map(formatItem));
    }

    if (readingItems.length > 0) {
      const rCorrect = readingItems.filter((r) => r.isCorrect).length;
      lines.push(``, `📖 **Đọc Part 5–7 (${rCorrect}/${readingItems.length} đúng):**`);
      lines.push(...readingItems.map(formatItem));
    }
  }

  return {
    body: lines.join("\n"),
    timestamp: resolveTimestamp(docOrLog),
  };
};

/**
 * Message when a student clicks to OPEN or START the Placement Test
 */
export const buildPlacementStartMessage = (log) => {
  const meta = log.metadata || {};
  const isStart = log.action === "PLACEMENT_TEST_START";
  const candidateName = meta.candidateName || log.targetName || "Khách truy cập";
  const phone = meta.phone || "Đang nhập thông tin...";
  const zaloUrl = buildZaloLink(meta.phone);
  const email = meta.email || "Chưa nhập";
  const targetGoal = meta.targetGoal || "Đang chọn mục tiêu";

  const lines = [
    isStart
      ? `▶️ **HỌC VIÊN VỪA BẮT ĐẦU LÀM BÀI KIỂM TRA ĐẦU VÀO!**`
      : `👀 **CÓ HỌC VIÊN VỪA MỞ TRANG KIỂM TRA ĐẦU VÀO**`,
    isStart
      ? `Thí sinh **${candidateName}** vừa điền thông tin và bắt đầu làm đề **TOEIC Placement Test (10 phút - 17 câu)**!`
      : `Một học viên vừa bấm nút **Kiểm Tra Đầu Vào** trên Landing Page (${meta.triggerSource || "Trang chủ"}).`,
    ``,
    `👤 **Thông tin thí sinh:**`,
    `- Họ tên: **${candidateName}**`,
    `- SĐT / Zalo: **${phone}**${zaloUrl ? ` (${zaloUrl})` : ""}`,
    `- Email: ${email}`,
    `- Mục tiêu: ${targetGoal}`,
  ];

  return {
    body: lines.join("\n"),
    timestamp: resolveTimestamp(log),
  };
};

/**
 * Message when a student submits the 1-1 Consultation Booking Form
 */
export const buildConsultationBookingMessage = (booking) => {
  const name = booking.name || "Học viên";
  const phone = booking.phone || "Chưa cung cấp";
  const zaloUrl = buildZaloLink(phone);
  const email = booking.email || "Chưa cung cấp";
  const program = booking.program || "Tư vấn lộ trình TOEIC";
  const notes = booking.notes || "Không có ghi chú thêm";

  const lines = [
    `📞 **HỌC VIÊN ĐĂNG KÝ CẦN TƯ VẤN LỘ TRÌNH 1-1!**`,
    `Học viên **${name}** vừa gửi biểu mẫu tư vấn khóa học trên Landing Page!`,
    ``,
    `👤 **Thông tin học viên:**`,
    `- Họ và tên: **${name}**`,
    `- SĐT / Zalo: **${phone}**${zaloUrl ? `\n👉 Nhắn Zalo ngay: ${zaloUrl}` : ""}`,
    `- Email: ${email}`,
    ``,
    `🎓 **Khóa học & Ưu đãi quan tâm:**`,
    `**${program}**`,
    ``,
    `📝 **Ghi chú / Mức học phí đã chọn:**`,
    `${truncate(notes, 450)}`,
  ];

  if (booking.quizScore !== null && booking.quizScore !== undefined) {
    lines.push(
      ``,
      `📊 **Kết quả Mini Test đính kèm:** **${booking.quizScore}/${booking.quizMaxScore || 17}** câu đúng • Trình độ: **${booking.quizLevel || "N/A"}**`
    );
  }

  return {
    body: lines.join("\n"),
    timestamp: resolveTimestamp(booking),
  };
};

/**
 * Message when a visitor clicks a Consultation / Package CTA button on Landing Page
 */
export const buildConsultationClickMessage = (log) => {
  const meta = log.metadata || {};
  const visitorName = meta.studentName || log.targetName || "Khách truy cập trên web";
  const phone = meta.phone || "Đang điền form tư vấn...";
  const zaloUrl = buildZaloLink(meta.phone);
  const program = meta.program || "Tư vấn lộ trình học TOEIC";
  const selectionSummary = meta.selectionSummary || "Chưa chọn ưu đãi cụ thể";
  const buttonLabel = meta.buttonLabel || "Nút Cần tư vấn";

  const lines = [
    `💬 **CÓ HỌC VIÊN VỪA BẤM NÚT CẦN TƯ VẤN TRÊN WEB!**`,
    `**${visitorName}** vừa bấm nút **${buttonLabel}** và đang mở form đăng ký tư vấn!`,
    ``,
    `🎯 **Gói học / Mục bấm chọn:**`,
    `- Khóa quan tâm: **${program}**`,
    `- Chi tiết ưu đãi: ${truncate(selectionSummary, 300)}`,
    ``,
    `👤 **Thông tin nhận diện:**`,
    `- Tên: ${visitorName}`,
    `- SĐT / Zalo: ${phone}${zaloUrl ? ` (${zaloUrl})` : ""}`,
  ];

  if (meta.email) {
    lines.push(`- Email: ${meta.email}`);
  }

  return {
    body: lines.join("\n"),
    timestamp: resolveTimestamp(log),
  };
};

/**
 * Message for Direct Contact Message
 */
export const buildContactMessage = (msg) => {
  const lines = [
    `✉️ **TIN NHẮN LIÊN HỆ MỚI TỪ WEBSITE!**`,
    `Học viên **${msg.name || "Khách"}** vừa gửi lời nhắn trực tiếp cho Mr. Nam:`,
    ``,
    `👤 **Người gửi:** ${msg.name || "N/A"} (${msg.email || "N/A"})`,
    `💬 **Nội dung:**`,
    `${truncate(msg.message || "(Trống)", 800)}`,
  ];

  return {
    body: lines.join("\n"),
    timestamp: resolveTimestamp(msg),
  };
};

/**
 * Message for real-time Audit Log
 */
export const buildAuditLogMessage = (log) => {
  if (log.action === "PLACEMENT_TEST_SUBMISSION") {
    return buildPlacementTestMessage(log);
  }
  if (log.action === "PLACEMENT_TEST_START" || log.action === "PLACEMENT_TEST_OPEN") {
    return buildPlacementStartMessage(log);
  }
  if (log.action === "CONSULTATION_CLICK") {
    return buildConsultationClickMessage(log);
  }

  const actionLabel = translateAction(log.action);
  const roleLabel = translateRole(log.actor?.role);

  const lines = [
    `**${actionLabel}**`,
    `${log.details || "Không có ghi chú chi tiết"}`,
    ``,
    `👤 **Thực hiện bởi:** **${log.actor?.name || "N/A"}** (${log.actor?.email || "N/A"}) — ${roleLabel}`,
    `🎯 **Phân hệ:** \`${log.resource || "system"}\` • **ID:** \`${log.targetId || "N/A"}\``,
  ];

  if (log.metadata && Object.keys(log.metadata).length > 0) {
    const metaEntries = Object.entries(log.metadata)
      .filter(([k]) => k !== "userAgent" && k !== "url")
      .slice(0, 4);
    if (metaEntries.length > 0) {
      lines.push(``, `🔍 **Chi tiết bổ sung:**`);
      for (const [k, v] of metaEntries) {
        lines.push(`- ${k}: ${truncate(typeof v === "object" ? JSON.stringify(v) : String(v), 140)}`);
      }
    }
  }

  return {
    body: lines.join("\n"),
    timestamp: resolveTimestamp(log),
  };
};

/**
 * Message for Student Profile lookup (/student)
 */
export const buildStudentMessage = (student, classData = null) => {
  const debt = Number(student.tuitionOverview?.totalDebt || student.debtAmount || 0);
  const isDebt = debt > 0;
  const zaloUrl = buildZaloLink(student.phone);
  const className = classData
    ? `${classData.name} (${classData.code || classData.classId})`
    : student.enrolledClasses?.[0]?.className || "Chưa xếp lớp";

  const lines = [
    `🎓 **HỒ SƠ HỌC VIÊN: ${student.fullName}**`,
    `Mã học viên: **${student.studentId || student.id}**`,
    ``,
    `📞 **Liên hệ:**`,
    `- SĐT / Zalo: **${student.phone || "Chưa có"}**${zaloUrl ? ` (${zaloUrl})` : ""}`,
    `- Email: ${student.email || "Chưa có"}`,
    `🏫 **Lớp theo học:** **${className}**`,
    `💰 **Học phí & Công nợ:** ${isDebt ? `⚠️ Còn nợ **${formatVND(debt)}**` : "✅ Đã hoàn thành học phí"}`,
  ];

  if (student.latestScoreSummary) {
    const s = student.latestScoreSummary;
    lines.push(
      ``,
      `📊 **Điểm thi gần nhất:** **${s.testTitle || s.testType}** (${formatDateVN(s.examDate)})`,
      `- Tổng điểm: **${s.totalScore}** (Mục tiêu: ${s.targetScore || 0}) • ${s.passed ? "🎉 Đạt" : "⏳ Chưa đạt"}`
    );
  }

  return { body: lines.join("\n"), timestamp: new Date() };
};

/**
 * Message for Class Info lookup (/class)
 */
export const buildClassMessage = (classData, studentCount = 0) => {
  const schedule = classData.schedule
    ? `${classData.schedule.days || "N/A"} (${classData.schedule.time || "N/A"})`
    : classData.daysOfWeek
    ? `${classData.daysOfWeek.join(", ")} (${classData.timeSlot || ""})`
    : "Chưa cấu hình";

  const lines = [
    `🏫 **THÔNG TIN LỚP HỌC: ${classData.name}**`,
    `Mã lớp: **${classData.code || classData.classId || classData.id}**`,
    ``,
    `- 👨‍🏫 Giảng viên: **${classData.instructorName || classData.teacher || "Chưa phân công"}**`,
    `- 👥 Sĩ số: **${studentCount || classData.studentCount || 0}** học viên`,
    `- ⏰ Lịch học: **${schedule}**`,
    `- 💵 Học phí khóa: **${formatVND(classData.tuitionFee || 0)}**`,
    `- 📍 Trạng thái: ${classData.status === "active" ? "🟢 Đang mở lớp" : "⚪ Đã kết thúc"}`,
  ];

  return { body: lines.join("\n"), timestamp: new Date() };
};

/**
 * Message for Attendance Summary (/attendance)
 */
export const buildAttendanceMessage = (session, classData = null) => {
  const summary = session.summary || {
    total: 0,
    present: 0,
    late: 0,
    excused: 0,
    unexcused: 0,
  };
  const presentRate = summary.total > 0 ? Math.round((summary.present / summary.total) * 100) : 0;

  const lines = [
    `📋 **ĐIỂM DANH LỚP: ${classData?.name || session.classId}**`,
    `Ngày: **${formatDateVN(session.date)}** • Điểm danh bởi: **${session.takenBy || "Giáo viên"}**`,
    ``,
    `- 📊 Chuyên cần: **${presentRate}%** (${summary.present}/${summary.total} học viên)`,
    `- ⏰ Đi muộn: **${summary.late}** bạn`,
    `- ❌ Vắng mặt: Có phép **${summary.excused}** | Không phép **${summary.unexcused}**`,
  ];

  if (session.records) {
    const absentList = Object.values(session.records)
      .filter((r) => r.status === "unexcused" || r.status === "excused")
      .slice(0, 10)
      .map(
        (r) =>
          `- **${r.studentName || r.studentId}**: ${r.status === "unexcused" ? "❌ Không phép" : "⚠️ Có phép"}${
            r.note ? ` (${r.note})` : ""
          }`
      );
    if (absentList.length > 0) {
      lines.push(``, `📌 **Danh sách vắng mặt:**`, ...absentList);
    }
  }

  return { body: lines.join("\n"), timestamp: new Date() };
};

/**
 * Message for Student Scores (/score)
 */
export const buildScoreMessage = (student, scores = []) => {
  const lines = [
    `📊 **BẢNG ĐIỂM HỌC VIÊN: ${student.fullName}**`,
    `Mã HV: **${student.studentId || student.id}** | Lớp: **${student.enrolledClasses?.[0]?.className || "N/A"}**`,
    ``,
  ];

  if (scores.length === 0) {
    lines.push(`ℹ️ Học viên này chưa có dữ liệu bài kiểm tra nào trên hệ thống.`);
  } else {
    scores.slice(0, 6).forEach((sc, idx) => {
      const skillsText = sc.skills
        ? Object.entries(sc.skills)
            .map(([k, v]) => `${k.toUpperCase()}: ${v}`)
            .join(" | ")
        : "";
      lines.push(
        `**${idx + 1}. ${sc.testTitle || sc.testType || "Bài Test"}** (${formatDateVN(sc.testDate)})`,
        `   🎯 Tổng điểm: **${sc.totalScore || 0}**${skillsText ? ` (${skillsText})` : ""}${
          sc.feedback ? `\n   💬 Nhận xét: *${truncate(sc.feedback, 120)}*` : ""
        }`
      );
    });
  }

  return { body: lines.join("\n"), timestamp: new Date() };
};

/**
 * Message for Financial Report (/finance)
 */
export const buildFinanceMessage = (summary) => {
  const periodLabel =
    summary.period === "today"
      ? "HÔM NAY"
      : summary.period === "this_week"
      ? "7 NGÀY GẦN NHẤT"
      : "THÁNG NÀY";

  const lines = [
    `💵 **BÁO CÁO TÀI CHÍNH — ${periodLabel}**`,
    `Cập nhật đến ngày **${formatDateVN(new Date())}**`,
    ``,
    `- 📈 Thu vào (Income): **${formatVND(summary.income)}**`,
    `- 📉 Chi ra (Expense): **${formatVND(summary.expense)}**`,
    `- 💰 Lợi nhuận ròng: **${formatVND(summary.net)}**`,
    `- ⚠️ Công nợ tồn đọng: **${formatVND(summary.totalOutstandingDebt)}** (${summary.debtStudentsCount} học viên)`,
  ];

  if (summary.recentTxs && summary.recentTxs.length > 0) {
    lines.push(``, `🧾 **Giao dịch gần nhất:**`);
    summary.recentTxs.forEach((t) => {
      lines.push(
        `- **${formatVND(t.amount)}** (${t.type === "income" ? "Thu" : "Chi"}) — ${
          t.description || t.category || "Giao dịch"
        }`
      );
    });
  }

  return { body: lines.join("\n"), timestamp: new Date() };
};

/**
 * Message for Morning Briefing (07:30 sáng)
 */
export const buildMorningBriefingMessage = (todayClasses = []) => {
  const lines = [
    `🌅 **BÁO CÁO ĐẦU NGÀY — LỊCH HỌC TRUNG TÂM**`,
    `Hôm nay ngày **${formatDateVN(new Date())}** có **${todayClasses.length}** lớp học diễn ra.`,
    ``,
  ];

  if (todayClasses.length === 0) {
    lines.push(`🎉 Hôm nay trung tâm không có lớp học nào theo lịch cố định.`);
  } else {
    todayClasses.slice(0, 12).forEach((c, idx) => {
      lines.push(
        `**${idx + 1}. ${c.name}** (${c.code || c.classId})`,
        `   👨‍🏫 GV: ${c.instructorName || "Chưa phân công"} | ⏰ Ca: ${c.timeSlot || c.schedule?.time || "N/A"}`,
        `   👥 Sĩ số: **${c.studentCount || 0}** HV | 📍 Phòng: ${c.room || "Cơ sở chính"}`
      );
    });
  }

  return { body: lines.join("\n"), timestamp: new Date() };
};

/**
 * Message for Evening Briefing (22:00 tối)
 */
export const buildEveningBriefingMessage = (stats) => {
  const lines = [
    `🌙 **BÁO CÁO TỔNG KẾT NGÀY — ĐIỀU HÀNH TRUNG TÂM**`,
    `Tổng hợp chỉ số vận hành ngày **${formatDateVN(new Date())}**`,
    ``,
    `💰 **Tài chính & Học phí trong ngày:**`,
    `- Học phí thu được: **${formatVND(stats.todayIncome || 0)}**`,
    `- Số giao dịch mới: **${stats.paymentCount || 0}** lượt`,
    ``,
    `📋 **Tình hình Chuyên cần:**`,
    `- Số lớp đã điểm danh: **${stats.attendedClassesCount || 0}** lớp`,
    `- Tổng lượt đi học: **${stats.totalPresent || 0}** • Tổng lượt vắng: **${stats.totalAbsent || 0}**`,
    ``,
    `👥 **Học viên & Vận hành:**`,
    `- Học viên mới đăng ký: **${stats.newStudentsToday || 0}**`,
    `- Hoạt động hệ thống ghi nhận: **${stats.todayActivityCount || 0}** sự kiện`,
  ];

  return { body: lines.join("\n"), timestamp: new Date() };
};

/**
 * Message for Instant Alerts (Nghỉ học liên tiếp, thu học phí, công nợ...)
 */
export const buildAlertMessage = (type, title, description, fields = []) => {
  const prefixIcon =
    type === "danger" ? "🚨" : type === "success" ? "✅" : type === "info" ? "ℹ️" : "⚠️";
  const lines = [`${prefixIcon} **${title}**`, `${description}`];

  if (fields.length > 0) {
    lines.push(``);
    fields.forEach((f) => {
      lines.push(`**${f.name}:** ${f.value}`);
    });
  }

  return { body: lines.join("\n"), timestamp: new Date() };
};
