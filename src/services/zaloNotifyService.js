import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  where,
} from "firebase/firestore";
import { db } from "../config/firebase";
import {
  DEFAULT_ZALO_BOT_CONFIG,
  getLocalZaloBotConfig,
  setLocalZaloBotConfig,
  isValidZaloBotToken,
} from "./settingsService";

const ZALO_API_BASE = "https://bot-api.zaloplatforms.com";
const DIVIDER = "──────────────────────";

// Short-lived deduplication cache for rapid client events
const recentClientDispatches = new Map();

const isRecentDuplicate = (fp, ttlMs = 20000) => {
  if (!fp) return false;
  const now = Date.now();
  for (const [k, exp] of recentClientDispatches.entries()) {
    if (exp <= now) recentClientDispatches.delete(k);
  }
  if (recentClientDispatches.has(fp)) return true;
  recentClientDispatches.set(fp, now + ttlMs);
  return false;
};

const formatVND = (amount) =>
  new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(
    Number(amount) || 0
  );

const formatDateVN = (d = new Date()) => {
  const date = d?.toDate ? d.toDate() : new Date(d);
  if (isNaN(date.getTime())) return String(d || "N/A");
  return date.toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
};

const formatDateTimeVN = (d = new Date()) => {
  const date = d?.toDate ? d.toDate() : new Date(d);
  if (isNaN(date.getTime())) return String(d || "N/A");
  return `${date.toLocaleTimeString("vi-VN", { hour12: false })} ${formatDateVN(date)}`;
};

const truncate = (str, max = 140) => {
  if (!str) return "";
  const s = String(str);
  return s.length <= max ? s : `${s.slice(0, max - 3)}...`;
};

const buildZaloLink = (rawPhone) => {
  if (!rawPhone) return null;
  const digits = String(rawPhone).replace(/\D/g, "");
  return digits.length >= 8 ? `https://zalo.me/${digits}` : null;
};

const translateAction = (action) => {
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
  };
  return map[action] || `⚡ ${action}`;
};

/**
 * Split message into <= 1900 char chunks (Zalo sendMessage max is 2000 chars)
 */
export const splitZaloChunks = (rawText, maxLen = 1900) => {
  const text = String(rawText || "").trim();
  if (!text) return [];
  if (text.length <= maxLen) return [text];

  const chunks = [];
  let current = "";
  for (const line of text.split("\n")) {
    if (line.length > maxLen) {
      if (current) {
        chunks.push(current);
        current = "";
      }
      for (let i = 0; i < line.length; i += maxLen) {
        chunks.push(line.slice(i, i + maxLen));
      }
      continue;
    }
    const next = current ? `${current}\n${line}` : line;
    if (next.length > maxLen) {
      chunks.push(current);
      current = line;
    } else {
      current = next;
    }
  }
  if (current) chunks.push(current);
  return chunks.filter(Boolean);
};

let inflightConfigFetch = null;

/**
 * Resolve active Zalo Bot Config (with botToken & chatIds), fetching from Firestore if local cache lacks botToken
 */
export const resolveActiveZaloConfig = async (overrideCfg = null) => {
  if (isValidZaloBotToken(overrideCfg?.botToken)) {
    return { ...overrideCfg, botToken: overrideCfg.botToken.trim() };
  }

  const local = getLocalZaloBotConfig();
  if (isValidZaloBotToken(local?.botToken)) {
    return overrideCfg
      ? { ...local, ...overrideCfg, botToken: local.botToken.trim() }
      : local;
  }

  if (!inflightConfigFetch) {
    inflightConfigFetch = getDoc(doc(db, "system_settings", "zalo_bot_config"))
      .then((snap) => {
        if (snap.exists()) {
          const snapToken = String(snap.data()?.botToken || "").trim();
          const merged = {
            ...DEFAULT_ZALO_BOT_CONFIG,
            ...snap.data(),
            botToken: isValidZaloBotToken(snapToken) ? snapToken : "",
            channels: {
              ...DEFAULT_ZALO_BOT_CONFIG.channels,
              ...(snap.data()?.channels || {}),
            },
            branding: {
              ...DEFAULT_ZALO_BOT_CONFIG.branding,
              ...(snap.data()?.branding || {}),
            },
            toggles: {
              ...DEFAULT_ZALO_BOT_CONFIG.toggles,
              ...(snap.data()?.toggles || {}),
            },
            schedules: {
              ...DEFAULT_ZALO_BOT_CONFIG.schedules,
              ...(snap.data()?.schedules || {}),
            },
          };
          setLocalZaloBotConfig(merged);
          return merged;
        }
        return local;
      })
      .catch(() => local)
      .finally(() => {
        inflightConfigFetch = null;
      });
  }

  const fetched = await inflightConfigFetch;
  const resolvedToken = isValidZaloBotToken(overrideCfg?.botToken)
    ? overrideCfg.botToken.trim()
    : isValidZaloBotToken(fetched?.botToken)
    ? fetched.botToken.trim()
    : "";

  return overrideCfg
    ? { ...fetched, ...overrideCfg, botToken: resolvedToken }
    : { ...fetched, botToken: resolvedToken };
};

/**
 * Send message directly from browser/Electron to Zalo Bot HTTP API using CORS-safelisted form-urlencoded POST
 */
export const sendDirectZaloText = async (botToken, chatId, text) => {
  const cleanToken = String(botToken || "").trim();
  const cleanChatId = String(chatId || "").trim();
  if (!isValidZaloBotToken(cleanToken) || !cleanChatId || !text) return false;

  const chunks = splitZaloChunks(text, 1900);
  if (chunks.length === 0) return false;

  const endpoint = `${ZALO_API_BASE}/bot${cleanToken}/sendMessage`;

  for (const chunk of chunks) {
    const params = new URLSearchParams();
    params.append("chat_id", cleanChatId);
    params.append("text", chunk);
    params.append("parse_mode", "markdown");

    await fetch(endpoint, {
      method: "POST",
      mode: "no-cors",
      body: params,
      keepalive: true,
    });
  }
  return true;
};

/**
 * Dispatch formatted message to target channel AND Admin 1-1 DM (deduplicating identical chat_ids)
 */
export const dispatchFormattedZaloAlert = async (
  cfg,
  channelChatId,
  bodyText,
  { urgent = false, pingText = "", bypassMasterSwitch = false, dmOnly = false } = {}
) => {
  if (!cfg?.botToken?.trim()) return false;
  if (!bypassMasterSwitch && cfg.enabled === false) return false;

  const footer =
    cfg.branding?.footerText?.trim() ||
    "TOEIC MR.NAM LMS • Quản Trị Thời Gian Thực Qua Zalo";
  const showUrgent = urgent && cfg.enableUrgentHeader !== false;
  const prefix = pingText || cfg.customPingPrefix || "Có thông báo mới từ hệ thống LMS!";
  const header = showUrgent ? `🔔 **[THÔNG BÁO KHẨN]** ${prefix}\n\n` : "";
  const fullMessage = `${header}${bodyText}\n${DIVIDER}\n🕒 ${formatDateTimeVN(new Date())} • ${footer}`;

  const targets = new Set();
  const chId = String(channelChatId || "").trim();
  const adminId = String(cfg.adminChatId || DEFAULT_ZALO_BOT_CONFIG.adminChatId || "").trim();

  if (!dmOnly && chId) targets.add(chId);
  if (adminId && (dmOnly || cfg.enableDirectMessage !== false)) targets.add(adminId);
  if (targets.size === 0 && adminId) targets.add(adminId);

  if (targets.size === 0) return false;

  let dispatchedAny = false;
  for (const chatId of targets) {
    try {
      const ok = await sendDirectZaloText(cfg.botToken, chatId, fullMessage);
      if (ok) dispatchedAny = true;
    } catch (err) {
      console.warn("[ZaloDirect] Failed sending to chatId:", chatId, err);
    }
  }
  return dispatchedAny;
};

/**
 * Format & dispatch any LMS activity_logs event directly to Zalo 24/7
 */
export const dispatchActivityToZalo = async (logPayload) => {
  try {
    const action = logPayload?.action || "";
    if (!action || action === "ZALO_BOT_REMOTE_ACTION") return false;

    const cfg = await resolveActiveZaloConfig();
    if (!cfg?.botToken?.trim() || cfg.enabled === false) return false;

    const meta = logPayload.metadata || {};
    const alertCh = cfg.channels?.alerts || cfg.adminChatId;
    const auditCh = cfg.channels?.auditLog || cfg.adminChatId;

    // 1. Placement Test Completed (17 questions)
    if (action === "PLACEMENT_TEST_SUBMISSION") {
      if (cfg.toggles?.notifyPlacementSubmit === false) return false;
      const fp = `submit:${meta.phone || ""}:${meta.score ?? ""}`;
      if (isRecentDuplicate(fp)) return true;

      const candidateName = meta.candidateName || logPayload.targetName || "Thí sinh";
      const phone = meta.phone || "Chưa cung cấp";
      const zaloUrl = buildZaloLink(phone);
      const score = meta.score ?? 0;
      const total = meta.totalQuestions || 17;
      const percent = meta.percentage ?? Math.round((score / total) * 100);
      const tier = meta.tier || "Foundation";
      const course = meta.recommendedCourse || "Khóa học TOEIC Foundation";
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
        `- Email: ${meta.email || "Chưa cung cấp"}`,
        `- Mục tiêu: ${meta.targetGoal || "Chưa chọn"}`,
        `- Khóa đề xuất: **${course}**`,
      ];

      const results = Array.isArray(meta.results) ? meta.results : [];
      if (results.length > 0) {
        const fmtLine = (r) => {
          const icon = r.isCorrect ? "✅" : "❌";
          const u = truncate(r.userChoice || "Trống", 22);
          const c = truncate((r.correctChoice || "").split("(")[0].trim(), 22);
          return r.isCorrect ? `${icon} C${r.qNum}: ${u}` : `${icon} C${r.qNum}: ${u} → ĐA: ${c}`;
        };
        const lc = results.filter((r) => r.section === "listening" || Number(r.qNum) <= 10);
        const rc = results.filter((r) => r.section !== "listening" && Number(r.qNum) > 10);
        if (lc.length > 0) {
          lines.push(
            ``,
            `🎧 **Nghe Part 3 Cloze (${lc.filter((r) => r.isCorrect).length}/${lc.length} đúng):**`,
            ...lc.map(fmtLine)
          );
        }
        if (rc.length > 0) {
          lines.push(
            ``,
            `📖 **Đọc Part 5–7 (${rc.filter((r) => r.isCorrect).length}/${rc.length} đúng):**`,
            ...rc.map(fmtLine)
          );
        }
      }

      return await dispatchFormattedZaloAlert(cfg, alertCh, lines.join("\n"), {
        urgent: true,
        pingText: `Thí sinh **${candidateName}** (${phone}) vừa nộp bài **Kiểm Tra Đầu Vào** (${score}/${total} câu)!`,
      });
    }

    // 2. Placement Test Start / Open
    if (action === "PLACEMENT_TEST_START" || action === "PLACEMENT_TEST_OPEN") {
      const isStart = action === "PLACEMENT_TEST_START";
      const toggleKey = isStart ? "notifyPlacementStart" : "notifyPlacementOpen";
      if (cfg.toggles?.[toggleKey] === false) return false;

      const candidateName = meta.candidateName || logPayload.targetName || "Khách truy cập";
      const phone = meta.phone || "Đang nhập thông tin...";
      const zaloUrl = buildZaloLink(meta.phone);
      const lines = [
        isStart
          ? `▶️ **HỌC VIÊN VỪA BẮT ĐẦU LÀM BÀI KIỂM TRA ĐẦU VÀO!**`
          : `👀 **CÓ HỌC VIÊN VỪA MỞ TRANG KIỂM TRA ĐẦU VÀO**`,
        isStart
          ? `Thí sinh **${candidateName}** vừa điền thông tin và bắt đầu làm đề **TOEIC Placement Test (10 phút - 17 câu)**!`
          : `Một học viên vừa bấm nút **Kiểm Tra Đầu Vào** trên Landing Page (${meta.triggerSource || "Trang chủ"}).`,
        ``,
        `- Họ tên: **${candidateName}**`,
        `- SĐT / Zalo: **${phone}**${zaloUrl ? ` (${zaloUrl})` : ""}`,
        `- Email: ${meta.email || "Chưa nhập"}`,
        `- Mục tiêu: ${meta.targetGoal || "Đang chọn"}`,
      ];

      return await dispatchFormattedZaloAlert(cfg, alertCh, lines.join("\n"), {
        urgent: true,
        pingText: isStart
          ? `Thí sinh **${candidateName}** (${phone}) vừa **Bắt Đầu Làm Bài Kiểm Tra Đầu Vào**!`
          : `Có học viên vừa mở trang **Kiểm Tra Đầu Vào** trên website!`,
      });
    }

    // 3. Consultation 1-1 Booking Form Submitted
    if (action === "CONSULTATION_BOOKING") {
      if (cfg.toggles?.notifyConsultationBooking === false) return false;
      const fp = `booking:${meta.phone || ""}:${meta.program || ""}`;
      if (isRecentDuplicate(fp)) return true;

      const name = meta.name || logPayload.targetName || "Học viên";
      const phone = meta.phone || "Chưa cung cấp";
      const zaloUrl = buildZaloLink(phone);
      const lines = [
        `📞 **HỌC VIÊN ĐĂNG KÝ CẦN TƯ VẤN LỘ TRÌNH 1-1!**`,
        `Học viên **${name}** vừa gửi biểu mẫu tư vấn khóa học trên Landing Page!`,
        ``,
        `👤 **Thông tin học viên:**`,
        `- Họ và tên: **${name}**`,
        `- SĐT / Zalo: **${phone}**${zaloUrl ? `\n👉 Nhắn Zalo ngay: ${zaloUrl}` : ""}`,
        `- Email: ${meta.email || "Chưa cung cấp"}`,
        ``,
        `🎓 **Khóa học & Ưu đãi quan tâm:** **${meta.program || "Tư vấn lộ trình TOEIC"}**`,
        `📝 **Ghi chú / Mức học phí:** ${truncate(meta.notes || "Không có ghi chú", 400)}`,
      ];
      if (meta.quizScore !== null && meta.quizScore !== undefined) {
        lines.push(
          `📊 **Mini Test đính kèm:** **${meta.quizScore}/${meta.quizMaxScore || 17}** câu (${meta.quizLevel || "N/A"})`
        );
      }

      return await dispatchFormattedZaloAlert(cfg, alertCh, lines.join("\n"), {
        urgent: true,
        pingText: `Học viên **${name}** (${phone}) vừa đăng ký **Cần Tư Vấn Lộ Trình 1-1**!`,
      });
    }

    // 4. Consultation CTA Click
    if (action === "CONSULTATION_CLICK") {
      if (cfg.toggles?.notifyConsultationClick === false) return false;
      const who = meta.studentName || logPayload.targetName || "Khách truy cập trên web";
      const zaloUrl = buildZaloLink(meta.phone);
      const lines = [
        `💬 **CÓ HỌC VIÊN VỪA BẤM NÚT CẦN TƯ VẤN TRÊN WEB!**`,
        `**${who}** vừa bấm nút **${meta.buttonLabel || "Cần tư vấn"}** trên Landing Page!`,
        ``,
        `- Khóa quan tâm: **${meta.program || "Tư vấn lộ trình TOEIC"}**`,
        `- Chi tiết ưu đãi: ${truncate(meta.selectionSummary || "Chưa chọn cụ thể", 280)}`,
        `- SĐT / Zalo: ${meta.phone || "Đang điền form..."}${zaloUrl ? ` (${zaloUrl})` : ""}`,
      ];

      return await dispatchFormattedZaloAlert(cfg, alertCh, lines.join("\n"), {
        urgent: true,
        pingText: `**${who}** vừa bấm nút **Cần Tư Vấn** (${meta.program || "TOEIC"}) trên website!`,
      });
    }

    // 5. Direct Contact Message
    if (action === "CONTACT_MESSAGE") {
      if (cfg.toggles?.notifyContactMessage === false) return false;
      const lines = [
        `✉️ **TIN NHẮN LIÊN HỆ MỚI TỪ WEBSITE!**`,
        `👤 **Người gửi:** **${meta.name || logPayload.targetName || "Khách"}** (${meta.email || "N/A"})`,
        `💬 **Nội dung:**`,
        `${truncate(meta.message || logPayload.details || "(Trống)", 700)}`,
      ];
      return await dispatchFormattedZaloAlert(cfg, alertCh, lines.join("\n"), {
        urgent: true,
        pingText: `Học viên **${meta.name || "mới"}** vừa gửi lời nhắn liên hệ trên website!`,
      });
    }

    // 6. Tuition Payment / Ledger Income
    if (
      action === "PAYMENT_RECORD" ||
      (action === "LEDGER_ADD" && meta.type === "income")
    ) {
      if (cfg.toggles?.notifyPaymentIncome === false) return false;
      const lines = [
        `✅ **GIAO DỊCH THU HỌC PHÍ MỚI THÀNH CÔNG**`,
        `${logPayload.details || "Ghi nhận khoản thu mới vào sổ quỹ trung tâm"}`,
        meta.amount ? `- 💵 Số tiền: **${formatVND(meta.amount)}**` : "",
        `- 👤 Thực hiện bởi: **${logPayload.actor?.name || "Admin"}**`,
      ].filter(Boolean);
      return await dispatchFormattedZaloAlert(cfg, alertCh, lines.join("\n"));
    }

    // 7. Standard System Audit Logs
    if (cfg.toggles?.notifySystemAuditLogs === false) return false;
    const lines = [
      `**${translateAction(action)}**`,
      `${logPayload.details || "Thao tác trên hệ thống LMS"}`,
      `- 👤 Thực hiện: **${logPayload.actor?.name || "N/A"}** (${logPayload.actor?.email || "N/A"})`,
      `- 🎯 Phân hệ: \`${logPayload.resource || "system"}\``,
    ];
    return await dispatchFormattedZaloAlert(cfg, auditCh, lines.join("\n"));
  } catch (err) {
    console.warn("[ZaloDirect] Activity dispatch warning:", err);
    return false;
  }
};

/**
 * Execute 1-Click Remote Actions directly from ZaloBotAdminPage in the browser
 */
export const executeDirectZaloAdminAction = async (commandType, extraMeta = {}, formConfig = null) => {
  const cfg = await resolveActiveZaloConfig(formConfig);
  if (!isValidZaloBotToken(cfg?.botToken)) {
    throw new Error(
      "Zalo Bot HTTP API Token chưa hợp lệ (cần định dạng ID_SỐ:CHUỖI_BÍ_MẬT từ Zalo Bot Creator). Vui lòng kiểm tra lại ô Token ở mục 1!"
    );
  }

  const alertCh = cfg.channels?.alerts || cfg.adminChatId;
  const reportCh = cfg.channels?.dailyReports || cfg.adminChatId;
  const auditCh = cfg.channels?.auditLog || cfg.adminChatId;

  if (commandType === "TEST_PING") {
    const body = [
      `✅ **KIỂM TRA KẾT NỐI ZALO BOT THÀNH CÔNG!**`,
      `Tin nhắn thử nghiệm được gửi trực tiếp 24/7 từ **LMS Admin Dashboard** tới **Bot LMS TOEIC** (@bot.rCHuRQlR).`,
      `- Kênh nhận: \`${alertCh || cfg.adminChatId}\``,
      `- Trạng thái: **Hoạt động tức thì 24/7 trên mọi nền tảng Web & Desktop!**`,
    ].join("\n");

    return await dispatchFormattedZaloAlert(cfg, alertCh, body, {
      urgent: true,
      pingText: "Kiểm tra chuông thông báo Zalo từ Admin Dashboard thành công!",
      bypassMasterSwitch: true,
    });
  }

  if (commandType === "CUSTOM_BROADCAST") {
    const iconMap = {
      PRIMARY: "ℹ️",
      SUCCESS: "✅",
      WARNING: "⚠️",
      DANGER: "🚨",
    };
    const icon = iconMap[extraMeta.color] || "📢";
    const body = `${icon} **${extraMeta.title || "Thông Báo Điều Hành Từ Admin Dashboard"}**\n\n${
      extraMeta.message || ""
    }`;

    const targetMap = {
      alerts: alertCh,
      dailyReports: reportCh,
      auditLog: auditCh,
      dm_only: null,
    };

    return await dispatchFormattedZaloAlert(
      cfg,
      targetMap[extraMeta.target] ?? alertCh,
      body,
      {
        urgent: Boolean(extraMeta.mentionAdmin),
        pingText: extraMeta.title || "Thông báo mới từ Admin Dashboard!",
        bypassMasterSwitch: true,
        dmOnly: extraMeta.target === "dm_only",
      }
    );
  }

  if (commandType === "RUN_MORNING_BRIEFING") {
    const snap = await getDocs(
      query(collection(db, "classes"), where("status", "==", "active"), limit(100))
    );
    const allClasses = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    const dayMap = {
      0: ["cn", "sunday", "chủ nhật"],
      1: ["t2", "thứ 2", "monday", "mon"],
      2: ["t3", "thứ 3", "tuesday", "tue"],
      3: ["t4", "thứ 4", "wednesday", "wed"],
      4: ["t5", "thứ 5", "thursday", "thu"],
      5: ["t6", "thứ 6", "friday", "fri"],
      6: ["t7", "thứ 7", "saturday", "sat"],
    };
    const tokens = dayMap[new Date().getDay()] || [];
    const todayClasses = allClasses.filter((c) => {
      const s = `${c.schedule?.days || ""} ${c.daysOfWeek?.join(" ") || ""} ${c.name || ""}`.toLowerCase();
      return tokens.some((tk) => s.includes(tk));
    });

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
          `**${idx + 1}. ${c.name}** (${c.code || c.classId || c.id})`,
          `   👨‍🏫 GV: ${c.instructorName || "Chưa phân công"} | ⏰ Ca: ${c.timeSlot || c.schedule?.time || "N/A"} | 👥 Sĩ số: **${c.studentCount || 0}** HV`
        );
      });
    }

    return await dispatchFormattedZaloAlert(cfg, reportCh, lines.join("\n"), {
      bypassMasterSwitch: true,
    });
  }

  if (commandType === "RUN_EVENING_BRIEFING") {
    const todayStr = new Date().toISOString().slice(0, 10);
    const [ledgerSnap, attSnap, logsSnap] = await Promise.all([
      getDocs(query(collection(db, "ledger"), orderBy("date", "desc"), limit(100))),
      getDocs(query(collection(db, "attendance_sessions"), where("date", "==", todayStr), limit(50))),
      getDocs(query(collection(db, "activity_logs"), where("createdDate", "==", todayStr), limit(100))),
    ]);

    const todayTxs = ledgerSnap.docs
      .map((d) => d.data())
      .filter((t) => t.date === todayStr && t.type === "income");
    const todayIncome = todayTxs.reduce((acc, t) => acc + (Number(t.amount) || 0), 0);

    let totalPresent = 0;
    let totalAbsent = 0;
    attSnap.docs.forEach((d) => {
      const sum = d.data()?.summary;
      if (sum) {
        totalPresent += Number(sum.present || 0);
        totalAbsent += Number(sum.unexcused || 0) + Number(sum.excused || 0);
      }
    });

    const todayLogs = logsSnap.docs.map((d) => d.data());
    const newStudents = todayLogs.filter((l) => l.action === "STUDENT_CREATE").length;

    const lines = [
      `🌙 **BÁO CÁO TỔNG KẾT NGÀY — ĐIỀU HÀNH TRUNG TÂM**`,
      `Tổng hợp chỉ số vận hành ngày **${formatDateVN(new Date())}**`,
      ``,
      `💰 **Tài chính & Học phí:**`,
      `- Học phí thu được: **${formatVND(todayIncome)}** (${todayTxs.length} giao dịch)`,
      `📋 **Chuyên cần:**`,
      `- Số lớp đã điểm danh: **${attSnap.size}** lớp • Đi học: **${totalPresent}** • Vắng: **${totalAbsent}**`,
      `👥 **Vận hành:**`,
      `- Học viên mới: **${newStudents}** • Sự kiện hệ thống: **${todayLogs.length}**`,
    ];

    return await dispatchFormattedZaloAlert(cfg, reportCh, lines.join("\n"), {
      bypassMasterSwitch: true,
    });
  }

  if (commandType === "RUN_ABSENT_CHECK") {
    const threshold = Math.max(1, Number(cfg.schedules?.absentThreshold || 2));
    const snap = await getDocs(
      query(collection(db, "attendance_sessions"), orderBy("date", "desc"), limit(20))
    );
    const counts = {};
    snap.docs.forEach((d) => {
      const s = d.data();
      if (s?.records) {
        Object.entries(s.records).forEach(([studentId, rec]) => {
          if (rec.status === "unexcused") {
            if (!counts[studentId]) {
              counts[studentId] = {
                studentId,
                studentName: rec.studentName || studentId,
                classId: s.classId,
                count: 0,
                dates: [],
              };
            }
            counts[studentId].count += 1;
            counts[studentId].dates.push(s.date);
          }
        });
      }
    });

    const absents = Object.values(counts).filter((a) => a.count >= threshold);
    if (absents.length === 0) {
      return await dispatchFormattedZaloAlert(
        cfg,
        alertCh,
        `ℹ️ **KIỂM TRA CHUYÊN CẦN HOÀN TẤT**\n✅ Không phát hiện học viên nào vắng không phép từ **${threshold} buổi** trở lên trong các buổi học gần đây.`,
        { bypassMasterSwitch: true }
      );
    }

    const lines = [
      `🚨 **CẢNH BÁO CHUYÊN CẦN HỌC VIÊN**`,
      `Phát hiện **${absents.length} học viên** vắng từ **${threshold} buổi** trở lên không phép:`,
      ``,
      ...absents
        .slice(0, 8)
        .map(
          (a) =>
            `- 👤 **${a.studentName}** (${a.studentId} - Lớp ${a.classId}): Vắng **${a.count} buổi** (${a.dates.join(", ")})`
        ),
    ];

    return await dispatchFormattedZaloAlert(cfg, alertCh, lines.join("\n"), {
      urgent: true,
      bypassMasterSwitch: true,
    });
  }

  return false;
};

export default {
  resolveActiveZaloConfig,
  sendDirectZaloText,
  dispatchFormattedZaloAlert,
  dispatchActivityToZalo,
  executeDirectZaloAdminAction,
};
