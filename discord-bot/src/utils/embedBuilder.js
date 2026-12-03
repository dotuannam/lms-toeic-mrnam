import { EmbedBuilder } from "discord.js";
import {
  formatVND,
  formatDateVN,
  formatDateTimeVN,
  translateRole,
  translateAction,
  truncate,
} from "./formatters.js";

export const COLORS = {
  PRIMARY: 0x3b82f6, // Blue
  SUCCESS: 0x10b981, // Green
  WARNING: 0xf59e0b, // Amber
  DANGER: 0xef4444,  // Red
  PURPLE: 0x8b5cf6,  // Purple
  CYAN: 0x06b6d4,    // Cyan
  DARK: 0x1e293b,    // Slate dark
};

const buildZaloLink = (rawPhone) => {
  if (!rawPhone) return null;
  const digits = String(rawPhone).replace(/\D/g, "");
  return digits.length >= 8 ? `https://zalo.me/${digits}` : null;
};

/**
 * Embed for TOEIC Placement Test Submission (supports both placement_test_submissions doc & activity_logs doc)
 */
export const buildPlacementTestEmbed = (docOrLog) => {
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
  const timeSpent = meta.timeSpentSeconds != null
    ? `${Math.floor(meta.timeSpentSeconds / 60)}p ${meta.timeSpentSeconds % 60}s`
    : "N/A";

  const color = score >= 13 ? COLORS.SUCCESS : score >= 8 ? COLORS.PRIMARY : COLORS.WARNING;

  const embed = new EmbedBuilder()
    .setTitle("🎯 HỌC VIÊN VỪA HOÀN THÀNH KIỂM TRA ĐẦU VÀO!")
    .setColor(color)
    .setDescription(
      `Thí sinh **${candidateName}** vừa nộp bài **TOEIC Mini Placement Test (${total} câu)**!\n` +
      `🏆 Điểm số: **${score}/${total}** (${percent}%) • Xếp lớp: **${tier}** • Thời gian làm: **${timeSpent}**`
    )
    .addFields(
      {
        name: "👤 Thông tin liên hệ",
        value: truncate(
          `• **Họ tên:** ${candidateName}\n` +
          `• **SĐT / Zalo:** \`${phone}\`${zaloUrl ? ` ([Mở Zalo](${zaloUrl}))` : ""}\n` +
          `• **Email:** \`${email}\`\n` +
          `• **Mục tiêu:** ${targetGoal}`,
          1000
        ),
        inline: true,
      },
      {
        name: "📊 Đánh giá & Xếp lớp",
        value: truncate(
          `• **Kết quả:** **${score}/${total}** câu đúng (${percent}%)\n` +
          `• **Trình độ:** ${tier}\n` +
          `• **Khóa đề xuất:** ${course}`,
          1000
        ),
        inline: true,
      }
    )
    .setTimestamp(
      docOrLog.submittedAt?.toDate
        ? docOrLog.submittedAt.toDate()
        : docOrLog.createdAt?.toDate
        ? docOrLog.createdAt.toDate()
        : new Date(docOrLog.timestamp || Date.now())
    )
    .setFooter({
      text: "TOEIC MR.NAM Placement Monitor • LMS Realtime",
    });

  const results = Array.isArray(meta.results) ? meta.results : [];
  if (results.length > 0) {
    const formatLine = (r) => {
      const icon = r.isCorrect ? "✅" : "❌";
      const userAns = truncate(r.userChoice || "Trống", 24);
      const corrAns = truncate((r.correctChoice || "").split("(")[0].trim(), 24);
      const ansText = r.isCorrect
        ? `\`${userAns}\``
        : `\`${userAns}\` → ĐA: \`${corrAns}\``;
      return `${icon} **C${r.qNum}**: ${ansText}`;
    };

    const listeningItems = results.filter((r) => r.section === "listening" || Number(r.qNum) <= 10);
    const readingItems = results.filter((r) => r.section !== "listening" && Number(r.qNum) > 10);

    if (listeningItems.length > 0) {
      const lCorrect = listeningItems.filter((r) => r.isCorrect).length;
      embed.addFields({
        name: `🎧 Nghe Part 3 Cloze (${lCorrect}/${listeningItems.length} đúng)`,
        value: truncate(listeningItems.map(formatLine).join("\n"), 980),
        inline: false,
      });
    }

    if (readingItems.length > 0) {
      const rCorrect = readingItems.filter((r) => r.isCorrect).length;
      embed.addFields({
        name: `📖 Đọc Part 5–7 (${rCorrect}/${readingItems.length} đúng)`,
        value: truncate(readingItems.map(formatLine).join("\n"), 980),
        inline: false,
      });
    }
  }

  return embed;
};

/**
 * Embed when a student clicks to OPEN or START the Placement Test
 */
export const buildPlacementStartEmbed = (log) => {
  const meta = log.metadata || {};
  const isStart = log.action === "PLACEMENT_TEST_START";
  const candidateName = meta.candidateName || log.targetName || "Khách truy cập";
  const phone = meta.phone || "Đang nhập thông tin...";
  const zaloUrl = buildZaloLink(meta.phone);
  const email = meta.email || "Chưa nhập";
  const targetGoal = meta.targetGoal || "Đang chọn mục tiêu";

  return new EmbedBuilder()
    .setTitle(
      isStart
        ? "▶️ HỌC VIÊN VỪA BẮT ĐẦU LÀM BÀI KIỂM TRA ĐẦU VÀO!"
        : "👀 CÓ HỌC VIÊN VỪA BẤM MỞ TRANG KIỂM TRA ĐẦU VÀO"
    )
    .setColor(isStart ? COLORS.CYAN : COLORS.PRIMARY)
    .setDescription(
      isStart
        ? `Thí sinh **${candidateName}** vừa điền thông tin và bấm bắt đầu làm đề **TOEIC Placement Test (10 phút - 17 câu)**!`
        : `Một học viên vừa bấm nút **Kiểm Tra Đầu Vào** trên Landing Page (${meta.triggerSource || "Trang chủ"}).`
    )
    .addFields(
      {
        name: "👤 Thông tin thí sinh",
        value: truncate(
          `• **Họ tên:** ${candidateName}\n` +
          `• **SĐT / Zalo:** \`${phone}\`${zaloUrl ? ` ([Mở Zalo](${zaloUrl}))` : ""}\n` +
          `• **Email:** \`${email}\``,
          1000
        ),
        inline: true,
      },
      {
        name: "🎯 Mục tiêu đăng ký",
        value: truncate(`• **Mục tiêu:** ${targetGoal}\n• **Nguồn:** \`${meta.triggerSource || "Placement Test"}\``, 1000),
        inline: true,
      }
    )
    .setTimestamp(
      log.createdAt?.toDate ? log.createdAt.toDate() : new Date(log.timestamp || Date.now())
    )
    .setFooter({ text: "TOEIC MR.NAM Live Placement Tracker" });
};

/**
 * Embed when a student submits the 1-1 Consultation Booking Form (consultation_bookings)
 */
export const buildConsultationBookingEmbed = (booking) => {
  const name = booking.name || "Học viên";
  const phone = booking.phone || "Chưa cung cấp";
  const zaloUrl = buildZaloLink(phone);
  const email = booking.email || "Chưa cung cấp";
  const program = booking.program || "Tư vấn lộ trình TOEIC";
  const notes = booking.notes || "Không có ghi chú thêm";

  const embed = new EmbedBuilder()
    .setTitle("📞 HỌC VIÊN VỪA ĐĂNG KÝ CẦN TƯ VẤN LỘ TRÌNH 1-1!")
    .setColor(COLORS.SUCCESS)
    .setDescription(
      `Học viên **${name}** vừa gửi yêu cầu tư vấn khóa học trực tiếp qua Zalo trên Landing Page!`
    )
    .addFields(
      {
        name: "👤 Thông tin học viên",
        value: truncate(
          `• **Họ và tên:** **${name}**\n` +
          `• **SĐT / Zalo:** \`${phone}\`${zaloUrl ? ` 👉 **[Nhắn Zalo ngay](${zaloUrl})**` : ""}\n` +
          `• **Email:** \`${email}\``,
          1000
        ),
        inline: false,
      },
      {
        name: "🎓 Khóa học & Ưu đãi quan tâm",
        value: truncate(`**${program}**`, 1000),
        inline: false,
      },
      {
        name: "📝 Ghi chú / Mức học phí đã chọn",
        value: truncate(notes, 1000),
        inline: false,
      }
    )
    .setTimestamp(
      booking.createdAt?.toDate ? booking.createdAt.toDate() : new Date()
    )
    .setFooter({ text: "TOEIC MR.NAM Consultation Alert • LMS Realtime" });

  if (booking.quizScore !== null && booking.quizScore !== undefined) {
    embed.addFields({
      name: "📊 Kết quả Mini Test đính kèm",
      value: `**${booking.quizScore}/${booking.quizMaxScore || 17}** câu đúng • Trình độ ước tính: **${booking.quizLevel || "N/A"}**`,
      inline: false,
    });
  }

  return embed;
};

/**
 * Embed when a student clicks any "Cần tư vấn / Đăng ký gói học" CTA button on Landing Page
 */
export const buildConsultationClickEmbed = (log) => {
  const meta = log.metadata || {};
  const visitorName = meta.studentName || log.targetName || "Khách truy cập trên web";
  const phone = meta.phone || "Đang điền form tư vấn...";
  const zaloUrl = buildZaloLink(meta.phone);
  const program = meta.program || "Tư vấn lộ trình học TOEIC";
  const selectionSummary = meta.selectionSummary || "Chưa chọn ưu đãi cụ thể";
  const buttonLabel = meta.buttonLabel || "Nút Cần tư vấn";

  return new EmbedBuilder()
    .setTitle("💬 CÓ HỌC VIÊN VỪA BẤM NÚT CẦN TƯ VẤN TRÊN WEB!")
    .setColor(COLORS.WARNING)
    .setDescription(
      `**${visitorName}** vừa bấm nút **${buttonLabel}** trên Landing Page và đang mở form đăng ký tư vấn!`
    )
    .addFields(
      {
        name: "🎯 Gói học / Mục bấm chọn",
        value: truncate(`• **Khóa quan tâm:** ${program}\n• **Chi tiết ưu đãi:** ${selectionSummary}`, 1000),
        inline: false,
      },
      {
        name: "👤 Thông tin nhận diện (nếu đã có)",
        value: truncate(
          `• **Tên:** ${visitorName}\n` +
          `• **SĐT / Zalo:** \`${phone}\`${zaloUrl ? ` ([Mở Zalo](${zaloUrl}))` : ""}` +
          (meta.email ? `\n• **Email:** \`${meta.email}\`` : ""),
          1000
        ),
        inline: false,
      }
    )
    .setTimestamp(
      log.createdAt?.toDate ? log.createdAt.toDate() : new Date(log.timestamp || Date.now())
    )
    .setFooter({ text: "TOEIC MR.NAM Live Lead Radar" });
};

/**
 * Embed for Direct Contact Message (contact_messages)
 */
export const buildContactMessageEmbed = (msg) => {
  return new EmbedBuilder()
    .setTitle("✉️ TIN NHẮN LIÊN HỆ / CẦN TƯ VẤN MỚI TỪ WEBSITE!")
    .setColor(COLORS.PRIMARY)
    .setDescription(`Học viên **${msg.name || "Khách"}** vừa gửi lời nhắn trực tiếp cho Mr. Nam:`)
    .addFields(
      {
        name: "👤 Người gửi",
        value: truncate(`• **Họ tên:** ${msg.name || "N/A"}\n• **Email:** \`${msg.email || "N/A"}\``, 1000),
        inline: false,
      },
      {
        name: "💬 Nội dung lời nhắn",
        value: truncate(msg.message || "(Trống)", 1000),
        inline: false,
      }
    )
    .setTimestamp(msg.createdAt?.toDate ? msg.createdAt.toDate() : new Date())
    .setFooter({ text: "TOEIC MR.NAM Contact Inbox • LMS Realtime" });
};

/**
 * Embed for real-time Audit Log
 */
export const buildAuditLogEmbed = (log) => {
  if (log.action === "PLACEMENT_TEST_SUBMISSION") {
    return buildPlacementTestEmbed(log);
  }
  if (log.action === "PLACEMENT_TEST_START" || log.action === "PLACEMENT_TEST_OPEN") {
    return buildPlacementStartEmbed(log);
  }
  if (log.action === "CONSULTATION_CLICK") {
    return buildConsultationClickEmbed(log);
  }

  const actionLabel = translateAction(log.action);
  const roleLabel = translateRole(log.actor?.role);
  const isDanger =
    log.action.includes("DELETE") || log.action === "USER_LOGOUT";
  const isSuccess =
    log.action === "PAYMENT_RECORD" || log.action === "STUDENT_CREATE";

  const color = isDanger
    ? COLORS.DANGER
    : isSuccess
    ? COLORS.SUCCESS
    : COLORS.PRIMARY;

  const embed = new EmbedBuilder()
    .setTitle(`${actionLabel}`)
    .setColor(color)
    .setDescription(log.details || "Không có ghi chú chi tiết")
    .addFields(
      {
        name: "👤 Người thực hiện",
        value: `**${log.actor?.name || "N/A"}** (${log.actor?.email || "N/A"})\n${roleLabel}`,
        inline: true,
      },
      {
        name: "🎯 Đối tượng / Phân hệ",
        value: `**Phân hệ:** \`${log.resource || "system"}\`\n**ID:** \`${log.targetId || "N/A"}\``,
        inline: true,
      }
    )
    .setTimestamp(
      log.createdAt?.toDate ? log.createdAt.toDate() : new Date(log.timestamp || Date.now())
    )
    .setFooter({
      text: "LMS Activity Monitor • TOEIC MR.NAM",
    });

  if (log.metadata && Object.keys(log.metadata).length > 0) {
    const metaStr = Object.entries(log.metadata)
      .filter(([k]) => k !== "userAgent" && k !== "url")
      .map(([k, v]) => `• **${k}**: ${typeof v === "object" ? JSON.stringify(v) : v}`)
      .slice(0, 4)
      .join("\n");
    if (metaStr) {
      embed.addFields({ name: "🔍 Thông tin bổ sung", value: metaStr });
    }
  }

  return embed;
};

/**
 * Embed for Student Information
 */
export const buildStudentEmbed = (student, classData = null) => {
  const isDebt = Number(student.tuitionOverview?.totalDebt || student.debtAmount || 0) > 0;
  const debt = Number(student.tuitionOverview?.totalDebt || student.debtAmount || 0);

  const embed = new EmbedBuilder()
    .setTitle(`🎓 Hồ sơ Học viên: ${student.fullName}`)
    .setColor(isDebt ? COLORS.WARNING : COLORS.SUCCESS)
    .setDescription(`Mã học viên: **${student.studentId}**`)
    .addFields(
      {
        name: "📞 Liên hệ",
        value: `Email: \`${student.email || "Chưa có"}\`\nSĐT: **${student.phone || "Chưa có"}**`,
        inline: true,
      },
      {
        name: "🏫 Lớp theo học",
        value: classData ? `**${classData.name}** (\`${classData.code || classData.classId}\`)` : (student.enrolledClasses?.[0]?.className || "Chưa xếp lớp"),
        inline: true,
      },
      {
        name: "💰 Học phí & Công nợ",
        value: isDebt
          ? `⚠️ Còn nợ: **${formatVND(debt)}**`
          : "✅ Đã hoàn thành học phí",
        inline: false,
      }
    )
    .setFooter({ text: "TOEIC MR.NAM LMS Portal" })
    .setTimestamp();

  if (student.latestScoreSummary) {
    const s = student.latestScoreSummary;
    embed.addFields({
      name: "📊 Điểm thi gần nhất",
      value: `**${s.testTitle || s.testType}** (${formatDateVN(s.examDate)})\nTổng điểm: **${s.totalScore}** (Mục tiêu: ${s.targetScore || 0}) • ${s.passed ? "🎉 Đạt" : "⏳ Chưa đạt"}`,
    });
  }

  return embed;
};

/**
 * Embed for Class Info
 */
export const buildClassEmbed = (classData, studentCount = 0) => {
  const schedule = classData.schedule
    ? `${classData.schedule.days || "N/A"} (${classData.schedule.time || "N/A"})`
    : classData.daysOfWeek
    ? `${classData.daysOfWeek.join(", ")} (${classData.timeSlot || ""})`
    : "Chưa cấu hình";

  return new EmbedBuilder()
    .setTitle(`🏫 Lớp học: ${classData.name}`)
    .setColor(COLORS.CYAN)
    .setDescription(`Mã lớp: **${classData.code || classData.classId}**`)
    .addFields(
      {
        name: "👨‍🏫 Giảng viên",
        value: classData.instructorName || classData.teacher || "Chưa phân công",
        inline: true,
      },
      {
        name: "👥 Sĩ số",
        value: `**${studentCount || classData.studentCount || 0}** học viên`,
        inline: true,
      },
      {
        name: "⏰ Lịch học & Ca học",
        value: schedule,
        inline: false,
      },
      {
        name: "💵 Học phí khóa",
        value: formatVND(classData.tuitionFee || 0),
        inline: true,
      },
      {
        name: "📍 Trạng thái",
        value: classData.status === "active" ? "🟢 Đang mở lớp" : "⚪ Đã kết thúc",
        inline: true,
      }
    )
    .setFooter({ text: "TOEIC MR.NAM LMS Portal" })
    .setTimestamp();
};

/**
 * Embed for Attendance Summary
 */
export const buildAttendanceEmbed = (session, classData = null) => {
  const summary = session.summary || {
    total: 0,
    present: 0,
    late: 0,
    excused: 0,
    unexcused: 0,
  };

  const presentRate = summary.total > 0
    ? Math.round((summary.present / summary.total) * 100)
    : 0;

  const color =
    summary.unexcused > 0 ? COLORS.WARNING : COLORS.SUCCESS;

  const embed = new EmbedBuilder()
    .setTitle(`📋 Kết quả Điểm danh: ${classData?.name || session.classId}`)
    .setColor(color)
    .setDescription(`Ngày: **${formatDateVN(session.date)}** • Điểm danh bởi: **${session.takenBy || "Giáo viên"}**`)
    .addFields(
      {
        name: "📊 Tỷ lệ chuyên cần",
        value: `**${presentRate}%** (${summary.present}/${summary.total} học viên)`,
        inline: true,
      },
      {
        name: "⏰ Đi muộn",
        value: `${summary.late} bạn`,
        inline: true,
      },
      {
        name: "❌ Vắng mặt",
        value: `Có phép: **${summary.excused}** | Không phép: **${summary.unexcused}**`,
        inline: false,
      }
    )
    .setFooter({ text: "Hệ thống Quản lý Chuyên cần LMS" })
    .setTimestamp();

  if (session.records) {
    const absentList = Object.values(session.records)
      .filter((r) => r.status === "unexcused" || r.status === "excused")
      .map((r) => `• **${r.studentName || r.studentId}**: ${r.status === "unexcused" ? "❌ Không phép" : "⚠️ Có phép"}${r.note ? ` (${r.note})` : ""}`)
      .slice(0, 10)
      .join("\n");

    if (absentList) {
      embed.addFields({ name: "Danh sách vắng mặt", value: absentList });
    }
  }

  return embed;
};

/**
 * Embed for Morning Briefing (07:30 sáng)
 */
export const buildMorningBriefingEmbed = (todayClasses = []) => {
  const embed = new EmbedBuilder()
    .setTitle("🌅 BÁO CÁO ĐẦU NGÀY - LỊCH HỌC TRUNG TÂM")
    .setColor(COLORS.CYAN)
    .setDescription(`Hôm nay ngày **${formatDateVN(new Date())}** có **${todayClasses.length}** lớp học diễn ra.`)
    .setFooter({ text: "TOEIC MR.NAM Management Bot" })
    .setTimestamp();

  if (todayClasses.length === 0) {
    embed.addFields({
      name: "Lịch học",
      value: "🎉 Hôm nay trung tâm không có lớp học nào theo lịch cố định.",
    });
  } else {
    todayClasses.slice(0, 10).forEach((c, idx) => {
      embed.addFields({
        name: `${idx + 1}. ${c.name} (${c.code || c.classId})`,
        value: `👨‍🏫 **GV:** ${c.instructorName || "Chưa phân công"} | ⏰ **Ca:** ${c.timeSlot || c.schedule?.time || "N/A"}\n👥 **Sĩ số:** ${c.studentCount || 0} học viên | 📍 **Phòng:** ${c.room || "Cơ sở chính"}`,
      });
    });
  }

  return embed;
};

/**
 * Embed for Evening Briefing (22:00 tối)
 */
export const buildEveningBriefingEmbed = (stats) => {
  return new EmbedBuilder()
    .setTitle("🌙 BÁO CÁO TỔNG KẾT NGÀY - ĐIỀU HÀNH TRUNG TÂM")
    .setColor(COLORS.PURPLE)
    .setDescription(`Tổng hợp toàn bộ chỉ số vận hành ngày **${formatDateVN(new Date())}**`)
    .addFields(
      {
        name: "💰 Tài chính & Học phí trong ngày",
        value: `• Học phí thu được: **${formatVND(stats.todayIncome || 0)}**\n• Số giao dịch mới: **${stats.paymentCount || 0}** lượt`,
        inline: false,
      },
      {
        name: "📋 Tình hình Chuyên cần",
        value: `• Số lớp đã điểm danh: **${stats.attendedClassesCount || 0}** lớp\n• Tổng lượt đi học: **${stats.totalPresent || 0}**\n• Tổng lượt vắng: **${stats.totalAbsent || 0}**`,
        inline: false,
      },
      {
        name: "👥 Học viên & Vận hành",
        value: `• Học viên mới đăng ký: **${stats.newStudentsToday || 0}**\n• Hoạt động hệ thống ghi nhận: **${stats.todayActivityCount || 0}** sự kiện`,
        inline: false,
      }
    )
    .setFooter({ text: "TOEIC MR.NAM Executive Briefing" })
    .setTimestamp();
};

/**
 * Embed for Instant Alerts (Nghỉ học liên tiếp, quá hạn học phí...)
 */
export const buildAlertEmbed = (type, title, description, fields = []) => {
  const isDanger = type === "danger";
  const embed = new EmbedBuilder()
    .setTitle(`🚨 CẢNH BÁO: ${title}`)
    .setColor(isDanger ? COLORS.DANGER : COLORS.WARNING)
    .setDescription(description)
    .setFooter({ text: "TOEIC MR.NAM Automated Alert System" })
    .setTimestamp();

  if (fields.length > 0) {
    fields.forEach((f) => embed.addFields(f));
  }

  return embed;
};
