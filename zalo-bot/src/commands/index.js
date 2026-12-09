import { format } from "date-fns";
import config from "../config/env.js";
import {
  getLiveBotConfig,
  recordDiscoveredChat,
  bindChatToRoute,
} from "../services/botConfigSync.js";
import {
  findStudent,
  findClass,
  getAttendanceToday,
  getStudentScores,
  getFinanceSummary,
  checkAbsentAlerts,
  checkTuitionDebtAlerts,
} from "../services/lmsQueryService.js";
import {
  getUserLogs,
  getTodayLogs,
  generateLogsCsv,
} from "../services/auditService.js";
import {
  appendFooter,
  buildStudentMessage,
  buildClassMessage,
  buildAttendanceMessage,
  buildScoreMessage,
  buildFinanceMessage,
  buildAuditLogMessage,
  buildAlertMessage,
} from "../utils/messageBuilder.js";
import { formatVND } from "../utils/formatters.js";

/**
 * Strip leading or inline @Bot mentions when users invoke commands in Zalo Groups
 */
const normalizeIncomingCommandText = (rawText, botInfo = null) => {
  if (!rawText) return "";
  let cleaned = String(rawText).trim();

  const candidates = [
    botInfo?.display_name,
    botInfo?.account_name,
    "Bot LMS TOEIC",
    "bot.rCHuRQlR",
  ].filter(Boolean);

  for (const name of candidates) {
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    cleaned = cleaned.replace(new RegExp(`@${escaped}\\b`, "gi"), " ");
  }

  // Also strip leading @mention token if command follows immediately (e.g. "@Bot /id")
  cleaned = cleaned.replace(/^@\S+\s+(?=\/)/, "");
  return cleaned.replace(/\s+/g, " ").trim();
};

const getAuthorizedIdsSet = () => {
  const liveCfg = getLiveBotConfig();
  const ids = [
    liveCfg.adminChatId,
    liveCfg.channels?.alerts,
    liveCfg.channels?.dailyReports,
    liveCfg.channels?.auditLog,
    config.zalo.adminChatId,
    config.zalo.channels.alerts,
    config.zalo.channels.dailyReports,
    config.zalo.channels.auditLog,
  ]
    .map((v) => String(v || "").trim())
    .filter(Boolean);
  return new Set(ids);
};

const isChatAuthorized = (chatId, senderId) => {
  const authSet = getAuthorizedIdsSet();
  if (authSet.size === 0) return false;
  return authSet.has(String(chatId)) || authSet.has(String(senderId));
};

const buildHelpText = (msg, botInfo) => {
  const liveCfg = getLiveBotConfig();
  const chatId = msg.chat?.id || "N/A";
  const chatType = msg.chat?.chat_type || "PRIVATE";
  const senderId = msg.from?.id || "N/A";
  const botName = botInfo?.display_name || liveCfg.botDisplayName || "Bot LMS TOEIC";
  const authorized = isChatAuthorized(chatId, senderId);
  const authSet = getAuthorizedIdsSet();

  const lines = [
    `🤖 **${botName.toUpperCase()} — TRỢ LÝ ĐIỀU HÀNH LMS TOEIC MR.NAM**`,
    ``,
    `📌 **Định danh cuộc trò chuyện hiện tại:**`,
    `- Mã Chat ID: \`${chatId}\` (${chatType === "GROUP" ? "Nhóm Zalo" : "Chat riêng 1-1"})`,
    `- Mã Zalo người gửi: \`${senderId}\``,
    `- Quyền truy cập LMS: ${
      authorized
        ? "✅ **Đã xác thực Quản trị**"
        : authSet.size === 0
        ? "⏳ **Chưa gắn kênh — Gõ `/bind all` để kích hoạt ngay**"
        : "🔒 **Chưa cấp quyền (Dán Chat ID vào Admin Dashboard)**"
    }`,
    ``,
    `⚡ **Lệnh kết nối & cấu hình nhanh:**`,
    `- \`/id\` — Xem nhanh Mã Chat ID để dán vào LMS Admin Dashboard`,
    `- \`/bind all\` — Gắn cuộc trò chuyện này nhận toàn bộ thông báo & quyền tra cứu`,
    `- \`/bind alerts\` | \`/bind reports\` | \`/bind audit\` | \`/bind admin\` — Gắn từng kênh riêng`,
    `- \`/status\` — Kiểm tra trạng thái cấu hình, lịch báo cáo & kết nối`,
    ``,
    `📊 **Lệnh tra cứu & điều hành trung tâm:**`,
    `- \`/student <mã HV | SĐT | tên>\` — Hồ sơ, lớp học, học phí & điểm thi học viên`,
    `- \`/class <mã lớp | tên lớp>\` — Thông tin lớp, giảng viên, lịch học & sĩ số`,
    `- \`/attendance [mã lớp]\` — Tình hình điểm danh & danh sách vắng hôm nay`,
    `- \`/score <mã HV | SĐT | tên>\` — Bảng điểm chi tiết các bài kiểm tra`,
    `- \`/finance [today|week|month]\` — Báo cáo thu/chi, lợi nhuận & công nợ`,
    `- \`/check-alerts\` — Quét học viên vắng nhiều buổi & nợ học phí`,
    `- \`/logs [today | user <từ khóa>]\` — Tra cứu nhật ký hoạt động hệ thống`,
    `- \`/export-logs [số_ngày]\` — Xuất & tải trực tiếp file Excel/CSV lịch sử hoạt động`,
    ``,
    `🔗 **Mời Bot vào Nhóm Zalo điều hành:** ${config.zalo.groupInviteUrl}`,
    `*(Trong Nhóm Zalo, hãy gõ \`@${botName} /tên_lệnh\` hoặc trả lời tin nhắn của Bot)*`,
  ];

  return appendFooter(lines.join("\n"), liveCfg.branding?.footerText);
};

/**
 * Main handler for incoming Zalo Bot events (from Long Polling or Webhook)
 */
export const handleIncomingZaloEvent = async (zaloClient, event) => {
  if (!event || !event.message) return;
  const msg = event.message;
  if (msg.from?.is_bot) return;

  const chatId = String(msg.chat?.id || "").trim();
  const senderId = String(msg.from?.id || "").trim();
  if (!chatId) return;

  // Always record chat metadata so Admin Dashboard can offer 1-click Chat ID assignment
  await recordDiscoveredChat(msg);

  if (event.event_name && event.event_name !== "message.text.received" && !msg.text) {
    return;
  }

  const normalized = normalizeIncomingCommandText(msg.text, zaloClient.botInfo);
  if (!normalized) return;

  // In private chats, support both "/id" and bare "id" / "help"; in groups, require "/" or mention
  const isPrivate = (msg.chat?.chat_type || "PRIVATE") === "PRIVATE";
  const startsWithSlash = normalized.startsWith("/");
  if (!startsWithSlash && !isPrivate) {
    // If bot was @mentioned in a group without slash command, check if first word matches a known command
    const firstToken = normalized.split(" ")[0].toLowerCase();
    const knownBare = [
      "start",
      "help",
      "id",
      "bind",
      "status",
      "student",
      "class",
      "attendance",
      "score",
      "finance",
      "alerts",
      "check-alerts",
      "logs",
      "export-logs",
    ];
    if (!knownBare.includes(firstToken)) {
      await zaloClient.sendMessage(
        chatId,
        `👋 Xin chào! Tôi là **${zaloClient.botInfo?.display_name || "Bot LMS TOEIC"}**.\n` +
          `📌 Mã Chat ID của nhóm này là: \`${chatId}\`\n` +
          `Gõ \`@${zaloClient.botInfo?.display_name || "Bot LMS TOEIC"} /help\` để xem danh sách lệnh điều hành LMS!`
      );
      return;
    }
  }

  const withoutSlash = startsWithSlash ? normalized.slice(1).trim() : normalized;
  const parts = withoutSlash.split(/\s+/);
  const cmd = (parts[0] || "").toLowerCase();
  const args = parts.slice(1);
  const argText = args.join(" ").trim();
  const liveCfg = getLiveBotConfig();
  const footer = liveCfg.branding?.footerText;

  await zaloClient.sendChatAction(chatId, "typing");

  // 1. Public Onboarding Commands: /start, /help, /menu
  if (["start", "help", "menu", "xin", "chào", "hi", "hello"].includes(cmd)) {
    await zaloClient.sendMessage(chatId, buildHelpText(msg, zaloClient.botInfo));
    return;
  }

  // 2. Get Chat ID Command: /id
  if (cmd === "id" || cmd === "chatid") {
    const chatType = msg.chat?.chat_type || "PRIVATE";
    const text = appendFooter(
      [
        `🆔 **THÔNG TIN ĐỊNH DANH ZALO CHAT**`,
        ``,
        `- **Zalo Chat ID:** \`${chatId}\``,
        `- **Loại hội thoại:** **${chatType === "GROUP" ? "Nhóm Zalo (GROUP)" : "Cá nhân 1-1 (PRIVATE)"}**`,
        `- **Người gửi:** ${msg.from?.display_name || "N/A"} (\`${senderId}\`)`,
        ``,
        `💡 **Cách sử dụng:**`,
        `1. Mở **LMS Admin Dashboard → Tùy Biến Zalo Bot** để bấm chọn tự động hoặc dán mã \`${chatId}\` vào ô kênh nhận thông báo.`,
        `2. Hoặc gõ nhanh \`/bind all\` ngay tại đây nếu đây là lần thiết lập đầu tiên.`,
      ].join("\n"),
      footer
    );
    await zaloClient.sendMessage(chatId, text);
    return;
  }

  // 3. Quick Bind Command: /bind <all|admin|alerts|reports|audit>
  if (cmd === "bind") {
    const authSet = getAuthorizedIdsSet();
    if (authSet.size > 0 && !isChatAuthorized(chatId, senderId)) {
      await zaloClient.sendMessage(
        chatId,
        `🔒 **Từ chối thao tác:** Hệ thống đã có Admin Chat ID bảo vệ. Vui lòng sao chép mã \`${chatId}\` và cập nhật trực tiếp trong trang **Tùy Biến Zalo Bot** trên LMS Admin Dashboard.`
      );
      return;
    }

    const route = (args[0] || "all").toLowerCase();
    const validRoutes = ["all", "admin", "alerts", "reports", "dailyreports", "audit", "auditlog"];
    if (!validRoutes.includes(route)) {
      await zaloClient.sendMessage(
        chatId,
        `ℹ️ Cú pháp: \`/bind <all | admin | alerts | reports | audit>\`\nVí dụ: \`/bind all\` để gắn cuộc trò chuyện này nhận mọi cảnh báo từ LMS.`
      );
      return;
    }

    await bindChatToRoute(route, chatId);
    const routeLabels = {
      all: "Toàn bộ kênh thông báo & Tin nhắn riêng Admin",
      admin: "Tin nhắn riêng 1-1 cho Admin",
      alerts: "Kênh Cảnh báo Tư vấn, Placement Test & Học phí",
      reports: "Kênh Báo cáo Sáng & Tổng kết Tối",
      dailyreports: "Kênh Báo cáo Sáng & Tổng kết Tối",
      audit: "Kênh Nhật ký Quản trị (Audit Log)",
      auditlog: "Kênh Nhật ký Quản trị (Audit Log)",
    };

    await zaloClient.sendMessage(
      chatId,
      appendFooter(
        [
          `✅ **KẾT NỐI KÊNH ZALO THÀNH CÔNG!**`,
          ``,
          `- **Chat ID đã gắn:** \`${chatId}\``,
          `- **Phân luồng nhận tin:** **${routeLabels[route]}**`,
          ``,
          `Từ bây giờ, các cảnh báo thời gian thực từ **LMS TOEIC MR.NAM** sẽ được đẩy tự động về cuộc trò chuyện này! Gõ \`/help\` để xem các lệnh tra cứu học viên & tài chính.`,
        ].join("\n"),
        footer
      )
    );
    return;
  }

  // Security Gate for LMS Operational Data Commands
  const authSet = getAuthorizedIdsSet();
  if (authSet.size === 0) {
    await zaloClient.sendMessage(
      chatId,
      `⚠️ **Bot chưa được gắn kênh Quản trị!**\n` +
        `Nếu bạn là Quản trị viên TOEIC MR.NAM, hãy gõ \`/bind all\` ngay tại đây (hoặc dán Chat ID \`${chatId}\` vào mục **Tùy Biến Zalo Bot** trên Admin Dashboard) để mở khóa tra cứu dữ liệu LMS.`
    );
    return;
  }

  if (!isChatAuthorized(chatId, senderId)) {
    await zaloClient.sendMessage(
      chatId,
      `🔒 Cuộc trò chuyện này (\`${chatId}\`) chưa được cấp quyền truy cập dữ liệu quản trị LMS.\n` +
        `Vui lòng thêm mã Chat ID này trong mục **Tùy Biến Zalo Bot** trên LMS Admin Dashboard.`
    );
    return;
  }

  // 4. /status
  if (cmd === "status") {
    const statusLines = [
      `🟢 **TRẠNG THÁI HỆ THỐNG ZALO BOT LMS**`,
      ``,
      `- **Tên Bot:** **${zaloClient.botInfo?.display_name || "Bot LMS TOEIC"}** (@${zaloClient.botInfo?.account_name || "bot.rCHuRQlR"})`,
      `- **Chế độ nhận sự kiện:** \`${zaloClient.mode.toUpperCase()}\``,
      `- **Công tắc tổng:** ${liveCfg.enabled !== false ? "✅ Đang Bật" : "⏸️ Tạm Tắt"}`,
      `- **Chat ID Admin (1-1):** \`${liveCfg.adminChatId || "Chưa gắn"}\``,
      `- **Nhóm Cảnh báo (Alerts):** \`${liveCfg.channels?.alerts || "Chưa gắn"}\``,
      `- **Nhóm Báo cáo ngày:** \`${liveCfg.channels?.dailyReports || "Chưa gắn"}\``,
      `- **Nhóm Audit Log:** \`${liveCfg.channels?.auditLog || "Chưa gắn"}\``,
      `- **Lịch Báo cáo Sáng / Tối:** \`${liveCfg.schedules?.morningTime || "07:30"}\` / \`${liveCfg.schedules?.eveningTime || "22:00"}\` (GMT+7)`,
    ];
    await zaloClient.sendMessage(chatId, appendFooter(statusLines.join("\n"), footer));
    return;
  }

  // 5. /student <query>
  if (cmd === "student" || cmd === "hv") {
    if (!argText) {
      await zaloClient.sendMessage(
        chatId,
        `ℹ️ Vui lòng nhập Mã học viên, SĐT, Email hoặc Họ tên.\nVí dụ: \`/student 0901234567\` hoặc \`/student Nguyễn Văn A\``
      );
      return;
    }

    const student = await findStudent(argText);
    if (!student) {
      await zaloClient.sendMessage(chatId, `🔍 Không tìm thấy học viên nào khớp với từ khóa: **"${argText}"**.`);
      return;
    }

    let classData = null;
    const enrolledClassId = student.enrolledClasses?.[0]?.classId;
    if (enrolledClassId) {
      classData = await findClass(enrolledClassId);
    }

    const card = buildStudentMessage(student, classData);
    await zaloClient.sendMessage(chatId, appendFooter(card.body, footer, card.timestamp));
    return;
  }

  // 6. /class <query>
  if (cmd === "class" || cmd === "lop") {
    if (!argText) {
      await zaloClient.sendMessage(chatId, `ℹ️ Vui lòng nhập Mã lớp hoặc Tên lớp học.\nVí dụ: \`/class TOEIC-550\``);
      return;
    }

    const classData = await findClass(argText);
    if (!classData) {
      await zaloClient.sendMessage(chatId, `🔍 Không tìm thấy lớp học nào khớp với: **"${argText}"**.`);
      return;
    }

    const card = buildClassMessage(classData, classData.studentCount);
    await zaloClient.sendMessage(chatId, appendFooter(card.body, footer, card.timestamp));
    return;
  }

  // 7. /attendance [today] [class]
  if (cmd === "attendance" || cmd === "diemdanh") {
    let classQuery = argText;
    if (args[0]?.toLowerCase() === "today") {
      classQuery = args.slice(1).join(" ").trim();
    }

    let targetClass = null;
    if (classQuery) {
      targetClass = await findClass(classQuery);
      if (!targetClass) {
        await zaloClient.sendMessage(chatId, `🔍 Không tìm thấy lớp học nào khớp với **"${classQuery}"**.`);
        return;
      }
    }

    const sessions = await getAttendanceToday(targetClass ? targetClass.classId : null);
    if (sessions.length === 0) {
      await zaloClient.sendMessage(
        chatId,
        `ℹ️ Hôm nay chưa có buổi học nào được ghi nhận điểm danh${targetClass ? ` cho lớp **${targetClass.name}**` : ""}.`
      );
      return;
    }

    const blocks = sessions.map((s) => buildAttendanceMessage(s, targetClass).body);
    await zaloClient.sendMessage(
      chatId,
      appendFooter(`📋 **TỔNG HỢP ĐIỂM DANH HÔM NAY (${sessions.length} phiên)**\n\n${blocks.join("\n\n")}`, footer)
    );
    return;
  }

  // 8. /score <student>
  if (cmd === "score" || cmd === "diem") {
    if (!argText) {
      await zaloClient.sendMessage(chatId, `ℹ️ Vui lòng nhập Mã học viên, SĐT hoặc Họ tên.\nVí dụ: \`/score HV001\``);
      return;
    }

    const student = await findStudent(argText);
    if (!student) {
      await zaloClient.sendMessage(chatId, `🔍 Không tìm thấy học viên nào phù hợp với: **"${argText}"**.`);
      return;
    }

    const scores = await getStudentScores(student.studentId);
    const card = buildScoreMessage(student, scores);
    await zaloClient.sendMessage(chatId, appendFooter(card.body, footer, card.timestamp));
    return;
  }

  // 9. /finance [today|week|month]
  if (cmd === "finance" || cmd === "taichinh") {
    const rawPeriod = (args[0] || "today").toLowerCase();
    const periodMap = {
      today: "today",
      ngay: "today",
      week: "this_week",
      this_week: "this_week",
      tuan: "this_week",
      month: "this_month",
      this_month: "this_month",
      thang: "this_month",
    };
    const period = periodMap[rawPeriod] || "today";
    const summary = await getFinanceSummary(period);
    const card = buildFinanceMessage(summary);
    await zaloClient.sendMessage(chatId, appendFooter(card.body, footer, card.timestamp));
    return;
  }

  // 10. /check-alerts (or /alerts)
  if (cmd === "check-alerts" || cmd === "alerts" || cmd === "canhbao") {
    const [absents, debts] = await Promise.all([
      checkAbsentAlerts(),
      checkTuitionDebtAlerts(),
    ]);

    if (absents.length === 0 && debts.length === 0) {
      await zaloClient.sendMessage(
        chatId,
        appendFooter(
          `✅ **KẾT QUẢ RÀ SOÁT TỰ ĐỘNG:** Hiện tại không phát hiện cảnh báo bất thường về chuyên cần hoặc công nợ học phí.`,
          footer
        )
      );
      return;
    }

    const blocks = [];
    if (absents.length > 0) {
      const absentFields = absents.map((a) => ({
        name: `👤 ${a.studentName} (${a.studentId}) - Lớp ${a.classId}`,
        value: `Vắng **${a.count} buổi** không phép (${a.dates.join(", ")})`,
      }));
      blocks.push(
        buildAlertMessage(
          "danger",
          "HỌC VIÊN VẮNG HỌC NHIỀU BUỔI KHÔNG PHÉP",
          `Phát hiện **${absents.length} học viên** vắng từ 2 buổi không phép trở lên:`,
          absentFields
        ).body
      );
    }

    if (debts.length > 0) {
      const debtFields = debts.map((d) => ({
        name: `👤 ${d.studentName} (${d.studentId}) - Lớp ${d.classId}`,
        value: `Nợ còn lại: **${formatVND(d.debtAmount)}** / ${formatVND(d.totalAmount)}`,
      }));
      blocks.push(
        buildAlertMessage(
          "warning",
          "HỌC VIÊN CÒN CÔNG NỢ HỌC PHÍ",
          `Danh sách **${debts.length} học viên** chưa hoàn tất học phí:`,
          debtFields
        ).body
      );
    }

    await zaloClient.sendMessage(chatId, appendFooter(blocks.join("\n\n"), footer));
    return;
  }

  // 11. /logs [today | user <identifier>]
  if (cmd === "logs" || cmd === "nhatky") {
    const sub = (args[0] || "today").toLowerCase();

    if (sub === "user") {
      const identifier = args.slice(1).join(" ").trim();
      if (!identifier) {
        await zaloClient.sendMessage(chatId, `ℹ️ Cú pháp: \`/logs user <email | tên | mã HV>\``);
        return;
      }
      const logs = await getUserLogs(identifier, 5);
      if (logs.length === 0) {
        await zaloClient.sendMessage(chatId, `ℹ️ Không tìm thấy hoạt động nào khớp với **"${identifier}"**.`);
        return;
      }
      const formatted = logs.map((l, i) => `**#${i + 1}.** ${buildAuditLogMessage(l).body}`).join("\n\n");
      await zaloClient.sendMessage(
        chatId,
        appendFooter(`📋 **${logs.length} HOẠT ĐỘNG GẦN NHẤT CỦA "${identifier}":**\n\n${formatted}`, footer)
      );
      return;
    }

    const filter = args[1] || (sub !== "today" ? args[0] : "all") || "all";
    const logs = await getTodayLogs(filter, 5);
    if (logs.length === 0) {
      await zaloClient.sendMessage(
        chatId,
        `ℹ️ Hôm nay chưa có hoạt động nào được ghi nhận${filter !== "all" ? ` với bộ lọc \`${filter}\`` : ""}.`
      );
      return;
    }
    const formatted = logs.map((l, i) => `**#${i + 1}.** ${buildAuditLogMessage(l).body}`).join("\n\n");
    await zaloClient.sendMessage(
      chatId,
      appendFooter(`📅 **NHẬT KÝ HOẠT ĐỘNG HÔM NAY (${logs.length} sự kiện mới nhất):**\n\n${formatted}`, footer)
    );
    return;
  }

  // 12. /export-logs [days] -> Upload UTF-8 BOM CSV directly via Zalo sendFile
  if (cmd === "export-logs" || cmd === "export") {
    const rawDays = parseInt(args[0] || "7", 10);
    const days = Number.isFinite(rawDays) ? Math.min(90, Math.max(1, rawDays)) : 7;

    const csvBuffer = await generateLogsCsv(days);
    const fileName = `lms_activity_logs_${days}days_${format(new Date(), "yyyyMMdd_HHmm")}.csv`;

    await zaloClient.sendFile(chatId, csvBuffer, {
      fileName,
      mimeType: "text/csv; charset=utf-8",
      caption: `📊 Báo cáo lịch sử hoạt động LMS TOEIC MR.NAM trong ${days} ngày gần nhất (UTF-8 CSV mở trực tiếp trên Excel).`,
    });
    return;
  }

  // Unknown slash command fallback
  if (startsWithSlash) {
    await zaloClient.sendMessage(
      chatId,
      `❓ Lệnh \`/${cmd}\` không tồn tại. Gõ \`/help\` để xem toàn bộ danh sách lệnh hỗ trợ!`
    );
  }
};

export default {
  handleIncomingZaloEvent,
};
