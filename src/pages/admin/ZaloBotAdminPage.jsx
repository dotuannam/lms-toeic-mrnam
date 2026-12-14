import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useSettings } from "../../context/SettingsContext";
import { DEFAULT_ZALO_BOT_CONFIG, isValidZaloBotToken } from "../../services/settingsService";
import { logActivity, ACTION_TYPES } from "../../services/auditLogService";
import { executeDirectZaloAdminAction } from "../../services/zaloNotifyService";

const EVENT_TOGGLE_ITEMS = [
  {
    key: "notifyConsultationClick",
    icon: "💬",
    title: "Bấm nút Cần Tư Vấn trên Website",
    desc: "Thông báo ngay về Zalo khi học viên bấm vào các nút Đăng ký học phí, Tư vấn khóa học hoặc Hẹn lịch 1-1.",
  },
  {
    key: "notifyConsultationBooking",
    icon: "📞",
    title: "Gửi Form Đăng Ký Tư Vấn 1-1",
    desc: "Thông báo khẩn kèm Họ tên, SĐT/Zalo (kèm link mở chat Zalo 1 chạm), Gói học và mức ưu đãi đã chọn.",
  },
  {
    key: "notifyContactMessage",
    icon: "✉️",
    title: "Gửi Lời Nhắn Liên Hệ Mới",
    desc: "Báo ngay khi có học viên gửi câu hỏi qua mục Liên hệ trực tiếp trên trang chủ.",
  },
  {
    key: "notifyPlacementOpen",
    icon: "👀",
    title: "Bấm Mở Trang Kiểm Tra Đầu Vào",
    desc: "Ghi nhận tức thì khi có khách truy cập bấm vào nút mở trang đề thi Placement Test.",
  },
  {
    key: "notifyPlacementStart",
    icon: "▶️",
    title: "Điền SĐT & Bắt Đầu Làm Kiểm Tra Đầu Vào",
    desc: "Báo ngay Họ tên, SĐT/Zalo và mục tiêu điểm ngay giây phút thí sinh bấm bắt đầu làm đề 10 phút.",
  },
  {
    key: "notifyPlacementSubmit",
    icon: "🎯",
    title: "Nộp Bài Kiểm Tra Đầu Vào (17 Câu)",
    desc: "Gửi bảng điểm chi tiết phần Nghe Part 3 & Đọc Part 5–7 kèm gợi ý xếp lớp về Zalo ngay khi nộp bài.",
  },
  {
    key: "notifyPaymentIncome",
    icon: "💰",
    title: "Giao Dịch Thu Học Phí Mới",
    desc: "Thông báo vào Nhóm Zalo Cảnh báo khi ghi nhận khoản thu học phí mới vào sổ quỹ trung tâm.",
  },
  {
    key: "notifySystemAuditLogs",
    icon: "📋",
    title: "Nhật Ký Quản Trị Chung (Audit Trail)",
    desc: "Ghi log đăng nhập, thêm/sửa học viên, điểm danh, nhập điểm vào Nhóm Zalo Audit Log.",
  },
];

const ZALO_COMMANDS_CHEATSHEET = [
  { cmd: "/id", desc: "Lấy ngay Zalo Chat ID cá nhân hoặc Nhóm Zalo" },
  { cmd: "/bind all", desc: "Gắn cuộc trò chuyện hiện tại nhận mọi thông báo" },
  { cmd: "/student <SĐT | tên>", desc: "Tra cứu hồ sơ, lớp học & công nợ học viên" },
  { cmd: "/class <mã lớp>", desc: "Xem giảng viên, sĩ số & lịch học của lớp" },
  { cmd: "/attendance [mã lớp]", desc: "Kết quả điểm danh & danh sách vắng hôm nay" },
  { cmd: "/score <mã HV | tên>", desc: "Bảng điểm các bài kiểm tra của học viên" },
  { cmd: "/finance [today|week|month]", desc: "Báo cáo doanh thu, chi phí & công nợ" },
  { cmd: "/export-logs [days]", desc: "Xuất & tải trực tiếp file Excel/CSV ngay trên Zalo" },
];

export const ZaloBotAdminPage = ({ embedded = false }) => {
  const { zaloBotConfig, updateZaloBotConfig } = useSettings();
  const [form, setForm] = useState(zaloBotConfig || DEFAULT_ZALO_BOT_CONFIG);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");
  const [showToken, setShowToken] = useState(false);

  // Live Health Check & Discovered Chats State
  const [botHealth, setBotHealth] = useState({
    loading: false,
    online: null,
    botTag: "",
    mode: "",
    version: "",
    uptimeSeconds: 0,
    checkedAt: "",
    discoveredChats: [],
  });

  // Remote Command & Custom Broadcast State
  const [actionBusy, setActionBusy] = useState("");
  const [actionSuccess, setActionSuccess] = useState("");
  const [broadcastForm, setBroadcastForm] = useState({
    title: "📢 Thông Báo Điều Hành Từ Admin Dashboard",
    message: "",
    target: "alerts", // "alerts" | "dailyReports" | "auditLog" | "dm_only"
    color: "PRIMARY", // "PRIMARY" | "SUCCESS" | "WARNING" | "DANGER"
    mentionAdmin: true,
  });

  useEffect(() => {
    if (zaloBotConfig) {
      setForm(zaloBotConfig);
    }
  }, [zaloBotConfig]);

  const fetchHealthEndpoint = async (targetUrl) => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 6000);
    try {
      const res = await fetch(targetUrl, { signal: controller.signal });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } finally {
      clearTimeout(timeout);
    }
  };

  const checkBotHealth = useCallback(
    async (customUrl) => {
      const primaryUrl = (
        customUrl ||
        form.botServerUrl ||
        DEFAULT_ZALO_BOT_CONFIG.botServerUrl
      ).trim();
      setBotHealth((prev) => ({ ...prev, loading: true }));

      const candidateUrls = [primaryUrl];
      if (
        typeof window !== "undefined" &&
        (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1") &&
        !candidateUrls.includes("http://localhost:10000")
      ) {
        candidateUrls.unshift("http://localhost:10000");
      }

      for (const url of candidateUrls) {
        if (!url) continue;
        try {
          const data = await fetchHealthEndpoint(url);
          setBotHealth({
            loading: false,
            online: data.status === "healthy",
            botTag: data.bot || "Bot LMS TOEIC (@bot.rCHuRQlR)",
            mode: data.mode || "polling",
            version: data.version || "2.0.0",
            uptimeSeconds: Number(data.uptimeSeconds || 0),
            checkedAt: new Date().toLocaleTimeString("vi-VN"),
            discoveredChats: Array.isArray(data.discoveredChats) ? data.discoveredChats : [],
          });
          return;
        } catch {
          // Try next candidate URL
        }
      }

      setBotHealth((prev) => ({
        ...prev,
        loading: false,
        online: false,
        checkedAt: new Date().toLocaleTimeString("vi-VN"),
      }));
    },
    [form.botServerUrl]
  );

  useEffect(() => {
    checkBotHealth(zaloBotConfig?.botServerUrl);
  }, []);

  const mergedDiscoveredChats = useMemo(() => {
    const map = new Map();
    const listA = Array.isArray(form.discoveredChats) ? form.discoveredChats : [];
    const listB = Array.isArray(botHealth.discoveredChats) ? botHealth.discoveredChats : [];
    for (const item of [...listA, ...listB]) {
      if (item?.chatId) {
        map.set(String(item.chatId), item);
      }
    }
    return Array.from(map.values());
  }, [form.discoveredChats, botHealth.discoveredChats]);

  const formatUptime = (secs) => {
    if (!secs) return "0 phút";
    const d = Math.floor(secs / 86400);
    const h = Math.floor((secs % 86400) / 3600);
    const m = Math.floor((secs % 3600) / 60);
    if (d > 0) return `${d} ngày ${h} giờ ${m} phút`;
    if (h > 0) return `${h} giờ ${m} phút`;
    return `${m} phút ${secs % 60} giây`;
  };

  const handleSaveConfig = async (e, overrideForm = null) => {
    e?.preventDefault();
    const payload = overrideForm || form;
    setSaving(true);
    setSaveMessage("");
    try {
      await updateZaloBotConfig(payload);
      setSaveMessage("✓ Đã lưu & đồng bộ tức thì tới Zalo Bot!");
      setTimeout(() => setSaveMessage(""), 4500);
    } catch (err) {
      alert("Lỗi khi lưu cấu hình Zalo Bot: " + (err.message || err));
    } finally {
      setSaving(false);
    }
  };

  const handleAssignDiscoveredChat = async (chatId, target) => {
    const cleanId = String(chatId || "").trim();
    if (!cleanId) return;

    let nextForm = { ...form, channels: { ...form.channels } };
    if (target === "all") {
      nextForm.adminChatId = cleanId;
      nextForm.channels = {
        alerts: cleanId,
        auditLog: cleanId,
        dailyReports: cleanId,
      };
    } else if (target === "admin") {
      nextForm.adminChatId = cleanId;
    } else {
      nextForm.channels[target] = cleanId;
    }

    setForm(nextForm);
    await handleSaveConfig(null, nextForm);
  };

  const handleResetDefaults = () => {
    if (window.confirm("Khôi phục toàn bộ cấu hình tùy biến Zalo Bot về mặc định chuẩn?")) {
      setForm(DEFAULT_ZALO_BOT_CONFIG);
    }
  };

  const triggerRemoteBotAction = async (
    commandType,
    extraMeta = {},
    successLabel = "Đã gửi thông báo trực tiếp tới Zalo!"
  ) => {
    setActionBusy(commandType);
    setActionSuccess("");
    try {
      const sentDirect = await executeDirectZaloAdminAction(commandType, extraMeta, form);
      await logActivity({
        action: ACTION_TYPES.ZALO_BOT_REMOTE_ACTION,
        resource: "zalo_bot",
        targetName: commandType,
        details: `Admin kích hoạt lệnh điều khiển trên Zalo Bot: ${commandType}`,
        metadata: {
          commandType,
          ...extraMeta,
          zaloDispatched: Boolean(sentDirect),
        },
      });
      setActionSuccess(`✓ ${successLabel}`);
      setTimeout(() => setActionSuccess(""), 4500);
    } catch (err) {
      alert("Không thể gửi lệnh tới Zalo Bot: " + (err.message || err));
    } finally {
      setActionBusy("");
    }
  };

  const handleSendCustomBroadcast = async (e) => {
    e.preventDefault();
    if (!broadcastForm.message.trim()) {
      alert("Vui lòng nhập nội dung thông báo muốn gửi qua Zalo Bot!");
      return;
    }
    await triggerRemoteBotAction(
      "CUSTOM_BROADCAST",
      {
        title: broadcastForm.title.trim() || "📢 Thông Báo Từ Admin Dashboard",
        message: broadcastForm.message.trim(),
        target: broadcastForm.target,
        color: broadcastForm.color,
        mentionAdmin: broadcastForm.mentionAdmin,
      },
      "Đã phát thông báo tùy chỉnh tới Zalo!"
    );
    setBroadcastForm((prev) => ({ ...prev, message: "" }));
  };

  const groupInviteUrl =
    form.groupInviteUrl || "https://bot.zaloplatforms.com/groups/invite/bot.rCHuRQlR";
  const botCreatorUrl = form.botCreatorUrl || "https://zalo.me/s/botcreator/";

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      {!embedded && (
        <div className="bg-black text-white rounded-3xl p-6 sm:p-8 border-2 border-black shadow-xl">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-3 py-1 rounded-full bg-white text-black text-xs font-bold uppercase tracking-wider">
                  💬 Zalo Bot Platform Chính Thức
                </span>
                <span className="px-3 py-1 rounded-full bg-neutral-900 border border-neutral-700 text-xs font-bold flex items-center gap-1.5">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      botHealth.online || isValidZaloBotToken(form.botToken)
                        ? "bg-emerald-400 animate-ping"
                        : "bg-rose-500"
                    }`}
                  />
                  <span>
                    {botHealth.loading
                      ? "Đang kiểm tra kết nối..."
                      : botHealth.online
                      ? `Trực tuyến 2 chiều: ${botHealth.botTag}`
                      : isValidZaloBotToken(form.botToken)
                      ? "Trực tuyến 24/7 (Direct HTTP API): Bot LMS TOEIC"
                      : "Chưa có Zalo Bot Token hợp lệ"}
                  </span>
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight uppercase">
                Trung Tâm Tùy Biến &amp; Điều Hành Zalo Bot
              </h1>
              <p className="text-xs sm:text-sm text-neutral-300 max-w-2xl leading-relaxed">
                Tích hợp trực tiếp với <strong>Bot LMS TOEIC</strong> (
                <code className="px-1.5 py-0.5 rounded bg-neutral-800 text-white">@bot.rCHuRQlR</code>
                ) trên nền tảng Zalo. Cảnh báo Tư vấn, Placement Test &amp; Lệnh điều khiển được{" "}
                <strong>bắn thẳng tới Zalo HTTP API 24/7</strong> ngay từ trình duyệt &amp; ứng dụng
                Desktop mà không cần treo máy chủ trung gian.
              </p>

              {/* Quick External Zalo Links */}
              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <a
                  href={groupInviteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3.5 py-2 rounded-xl bg-white hover:bg-neutral-200 text-black text-xs font-black uppercase tracking-wider transition inline-flex items-center gap-1.5"
                >
                  <span>➕ Mời Bot Vào Nhóm Zalo</span>
                  <span>↗</span>
                </a>
                <a
                  href={botCreatorUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3.5 py-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-white border border-neutral-700 text-xs font-bold transition inline-flex items-center gap-1.5"
                >
                  <span>⚙️ Quản Lý Zalo Bot Creator</span>
                  <span>↗</span>
                </a>
                <a
                  href="https://bot.zaloplatforms.com/docs/build-your-bot/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3.5 py-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-neutral-300 border border-neutral-800 text-xs font-bold transition inline-flex items-center gap-1.5"
                >
                  <span>📖 Tài Liệu API</span>
                  <span>↗</span>
                </a>
              </div>
            </div>

            {/* Live Bot Status Box */}
            <div className="p-4 rounded-2xl bg-neutral-900 border border-neutral-700 min-w-[275px] space-y-2 text-xs">
              <div className="flex items-center justify-between border-b border-neutral-800 pb-2">
                <span className="font-bold uppercase tracking-wider text-neutral-400">
                  Trạng thái Máy chủ Zalo Bot
                </span>
                <button
                  type="button"
                  onClick={() => checkBotHealth()}
                  disabled={botHealth.loading}
                  className="px-2.5 py-1 rounded-lg bg-white text-black font-bold text-[11px] cursor-pointer hover:bg-neutral-200 transition"
                >
                  {botHealth.loading ? "Đang ping..." : "🔄 Kiểm tra"}
                </button>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-neutral-400">Định danh Bot:</span>
                <strong className="text-white font-mono text-right">
                  {botHealth.botTag || "Bot LMS TOEIC (@bot.rCHuRQlR)"}
                </strong>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-neutral-400">Chế độ gửi tin:</span>
                <strong className="font-mono uppercase num-blue">
                  {botHealth.online
                    ? `2 Chiều (${botHealth.mode || "Polling"})`
                    : isValidZaloBotToken(form.botToken)
                    ? "Direct HTTP API 24/7"
                    : "Chưa gắn Token"}
                </strong>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-neutral-400">Thời gian chạy:</span>
                <strong className="font-mono num-emerald">
                  {botHealth.uptimeSeconds ? formatUptime(botHealth.uptimeSeconds) : "24/7 Active"}
                </strong>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Embedded Quick Links Bar (when rendered inside WebsiteAdminPage sub-tab) */}
      {embedded && (
        <div className="p-4 bg-black text-white rounded-2xl border-2 border-black flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs">
            <strong className="uppercase tracking-wider">🤖 Bot LMS TOEIC (@bot.rCHuRQlR)</strong>
            <span className="text-neutral-300 ml-2">
              • Kết nối trực tiếp qua Zalo Bot Platform HTTP API
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={groupInviteUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 rounded-lg bg-white text-black text-xs font-black uppercase"
            >
              ➕ Mời Vào Nhóm Zalo ↗
            </a>
            <a
              href={botCreatorUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 rounded-lg bg-neutral-800 text-white border border-neutral-600 text-xs font-bold"
            >
              ⚙️ Zalo Bot Creator ↗
            </a>
            <button
              type="button"
              onClick={() => checkBotHealth()}
              className="px-3 py-1.5 rounded-lg bg-neutral-800 text-white border border-neutral-600 text-xs font-bold cursor-pointer"
            >
              🔄 Quét Chat ID mới
            </button>
          </div>
        </div>
      )}

      {/* Auto-Discovered Zalo Chats & 10-Second Onboarding Helper */}
      <div className="p-5 sm:p-6 bg-white rounded-2xl border-2 border-black shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-neutral-200 pb-3">
          <div>
            <h2 className="text-base sm:text-lg font-black text-black uppercase tracking-wide">
              🔗 Kết Nối Nhanh Chat ID Cá Nhân &amp; Nhóm Zalo (1-Click)
            </h2>
            <p className="text-xs text-neutral-600">
              Mở Zalo nhắn <code className="px-1.5 py-0.5 bg-neutral-100 border border-neutral-300 rounded font-mono font-bold">/id</code>{" "}
              (hoặc trong nhóm đã mời Bot gõ{" "}
              <code className="px-1.5 py-0.5 bg-neutral-100 border border-neutral-300 rounded font-mono font-bold">@Bot LMS TOEIC /id</code>
              ), sau đó bấm <strong>Làm mới</strong> để gán kênh tự động mà không cần gõ tay mã ID:
            </p>
          </div>
          <button
            type="button"
            onClick={() => checkBotHealth()}
            disabled={botHealth.loading}
            className="px-3.5 py-2 rounded-xl bg-black hover:bg-neutral-800 text-white text-xs font-black uppercase tracking-wider cursor-pointer shrink-0"
          >
            {botHealth.loading ? "Đang quét..." : "🔄 Làm Mới Danh Sách Chat"}
          </button>
        </div>

        {mergedDiscoveredChats.length === 0 ? (
          <div className="p-4 rounded-xl bg-neutral-50 border border-dashed border-neutral-300 text-xs text-neutral-700 space-y-1.5">
            <div className="font-bold text-black">
              Chưa ghi nhận cuộc trò chuyện Zalo mới trong phiên hiện tại. Để lấy Chat ID trong 10 giây:
            </div>
            <div>
              1. Bấm{" "}
              <a
                href={groupInviteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-black underline text-black"
              >
                Link chia sẻ Bot vào Nhóm Zalo
              </a>{" "}
              (hoặc mở hội thoại riêng với <strong>Bot LMS TOEIC</strong> trên ứng dụng Zalo).
            </div>
            <div>
              2. Gửi tin nhắn <code className="px-1.5 py-0.5 bg-white border border-neutral-300 rounded font-mono font-bold">/bind all</code>{" "}
              (hoặc <code className="px-1.5 py-0.5 bg-white border border-neutral-300 rounded font-mono font-bold">/id</code>) cho Bot để hệ thống tự động nhận diện ngay lập tức!
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {mergedDiscoveredChats.map((chat) => (
              <div
                key={chat.chatId}
                className="p-3.5 rounded-xl bg-neutral-50 border border-neutral-300 flex flex-col justify-between gap-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-black text-black flex items-center gap-1.5">
                      <span>{chat.chatType === "GROUP" ? "👥" : "👤"}</span>
                      <span>{chat.label || chat.senderName || "Hội thoại Zalo"}</span>
                    </div>
                    <div className="text-[11px] font-mono text-neutral-600 mt-0.5">
                      Chat ID: <strong className="text-black">{chat.chatId}</strong> •{" "}
                      {chat.chatType === "GROUP" ? "NHÓM ZALO" : "CÁ NHÂN 1-1"}
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleAssignDiscoveredChat(chat.chatId, "all")}
                    className="px-2.5 py-1 rounded-lg bg-black text-white text-[11px] font-bold cursor-pointer hover:bg-neutral-800"
                  >
                    ⚡ Gán Tất Cả Kênh
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAssignDiscoveredChat(chat.chatId, "admin")}
                    className="px-2.5 py-1 rounded-lg bg-white border border-neutral-300 hover:border-black text-black text-[11px] font-bold cursor-pointer"
                  >
                    DM Admin
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAssignDiscoveredChat(chat.chatId, "alerts")}
                    className="px-2.5 py-1 rounded-lg bg-white border border-neutral-300 hover:border-black text-black text-[11px] font-bold cursor-pointer"
                  >
                    Cảnh Báo
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAssignDiscoveredChat(chat.chatId, "dailyReports")}
                    className="px-2.5 py-1 rounded-lg bg-white border border-neutral-300 hover:border-black text-black text-[11px] font-bold cursor-pointer"
                  >
                    Báo Cáo
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAssignDiscoveredChat(chat.chatId, "auditLog")}
                    className="px-2.5 py-1 rounded-lg bg-white border border-neutral-300 hover:border-black text-black text-[11px] font-bold cursor-pointer"
                  >
                    Audit Log
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Quick Remote Actions Bar */}
      <div className="p-5 sm:p-6 bg-white rounded-2xl border-2 border-black shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-neutral-200 pb-3">
          <div>
            <h2 className="text-base sm:text-lg font-black text-black uppercase tracking-wide">
              ⚡ Bảng Lệnh Điều Khiển Tức Thì (1-Click Remote Actions)
            </h2>
            <p className="text-xs text-neutral-600">
              Kích hoạt ngay các tác vụ trên Zalo Bot từ Admin Dashboard mà không cần mở ứng dụng
              Zalo gõ lệnh:
            </p>
          </div>
          {actionSuccess && (
            <span className="px-3 py-1.5 rounded-xl bg-neutral-100 border border-black text-xs font-bold text-black">
              {actionSuccess}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <button
            type="button"
            disabled={Boolean(actionBusy)}
            onClick={() =>
              triggerRemoteBotAction(
                "TEST_PING",
                {},
                "Đã bắn tin nhắn Test Ping về Zalo Cảnh báo & Tin nhắn riêng Admin!"
              )
            }
            className="p-3.5 rounded-xl bg-black hover:bg-neutral-800 text-white text-left transition cursor-pointer disabled:opacity-60 space-y-1"
          >
            <div className="text-xs font-black uppercase tracking-wider flex items-center justify-between">
              <span>🔔 Gửi Tin Nhắn Test Zalo</span>
              <span>→</span>
            </div>
            <p className="text-[11px] text-neutral-300">
              Kiểm tra gửi thông báo khẩn tới Nhóm Zalo &amp; hộp thư riêng Admin ngay lập tức
            </p>
          </button>

          <button
            type="button"
            disabled={Boolean(actionBusy)}
            onClick={() =>
              triggerRemoteBotAction(
                "RUN_MORNING_BRIEFING",
                {},
                "Bot đang tổng hợp và gửi Báo cáo Sáng về Zalo!"
              )
            }
            className="p-3.5 rounded-xl bg-neutral-50 hover:bg-neutral-100 text-black border border-neutral-300 hover:border-black text-left transition cursor-pointer disabled:opacity-60 space-y-1"
          >
            <div className="text-xs font-black uppercase tracking-wider flex items-center justify-between">
              <span>🌅 Phát Báo Cáo Sáng</span>
              <span>→</span>
            </div>
            <p className="text-[11px] text-neutral-600">
              Tổng hợp lịch học các lớp hôm nay gửi ngay về kênh Báo cáo ngày trên Zalo
            </p>
          </button>

          <button
            type="button"
            disabled={Boolean(actionBusy)}
            onClick={() =>
              triggerRemoteBotAction(
                "RUN_EVENING_BRIEFING",
                {},
                "Bot đang tổng hợp và gửi Báo cáo Tổng kết Tối về Zalo!"
              )
            }
            className="p-3.5 rounded-xl bg-neutral-50 hover:bg-neutral-100 text-black border border-neutral-300 hover:border-black text-left transition cursor-pointer disabled:opacity-60 space-y-1"
          >
            <div className="text-xs font-black uppercase tracking-wider flex items-center justify-between">
              <span>🌙 Phát Báo Cáo Tối</span>
              <span>→</span>
            </div>
            <p className="text-[11px] text-neutral-600">
              Gửi ngay tổng kết doanh thu học phí &amp; sĩ số đi học hôm nay qua Zalo
            </p>
          </button>

          <button
            type="button"
            disabled={Boolean(actionBusy)}
            onClick={() =>
              triggerRemoteBotAction(
                "RUN_ABSENT_CHECK",
                {},
                "Bot đang quét danh sách học viên vắng học và gửi cảnh báo Zalo!"
              )
            }
            className="p-3.5 rounded-xl bg-neutral-50 hover:bg-neutral-100 text-black border border-neutral-300 hover:border-black text-left transition cursor-pointer disabled:opacity-60 space-y-1"
          >
            <div className="text-xs font-black uppercase tracking-wider flex items-center justify-between">
              <span>🚨 Quét Vắng Học Ngay</span>
              <span>→</span>
            </div>
            <p className="text-[11px] text-neutral-600">
              Kiểm tra tức thì học viên nghỉ không phép quá số buổi quy định
            </p>
          </button>
        </div>
      </div>

      {/* Main Customization Form */}
      <form onSubmit={handleSaveConfig} autoComplete="off" className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Master Switch, Admin Chat ID & Group Chat IDs */}
          <div className="lg:col-span-7 p-6 bg-white rounded-2xl border border-neutral-300 shadow-xs space-y-5">
            <div className="flex items-center justify-between border-b border-neutral-200 pb-3">
              <div>
                <h3 className="text-base font-black text-black uppercase">
                  1. Định Tuyến Zalo Chat ID &amp; Người Nhận Khẩn Cấp
                </h3>
                <p className="text-xs text-neutral-600">
                  Cấu hình Zalo Chat ID cá nhân của Admin (nhận tin riêng 1-1) và Chat ID các Nhóm
                  Zalo điều hành
                </p>
              </div>
              <label className="inline-flex items-center gap-2 cursor-pointer select-none px-3 py-1.5 rounded-xl bg-neutral-100 border border-neutral-300">
                <input
                  type="checkbox"
                  checked={form.enabled !== false}
                  onChange={(e) => setForm({ ...form, enabled: e.target.checked })}
                  className="w-4 h-4 accent-black cursor-pointer"
                />
                <span className="text-xs font-black uppercase text-black">
                  {form.enabled !== false ? "Đang Bật Bot" : "Tạm Tắt Bot"}
                </span>
              </label>
            </div>

            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                <label className="block text-xs font-bold text-neutral-800">
                  🔑 Zalo Bot HTTP API Token (Gửi trực tiếp 24/7 tới Zalo không cần treo máy chủ)
                </label>
                <div className="flex items-center gap-3">
                  <span
                    className={`text-[11px] font-bold ${
                      isValidZaloBotToken(form.botToken) ? "num-emerald" : "text-rose-600"
                    }`}
                  >
                    {isValidZaloBotToken(form.botToken)
                      ? `✓ Token hợp lệ (Bot ID: ${form.botToken.split(":")[0]})`
                      : "⚠ Cần định dạng ID_SỐ:SECRET"}
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowToken((prev) => !prev)}
                    className="text-[11px] font-bold text-black underline cursor-pointer"
                  >
                    {showToken ? "🙈 Ẩn Token" : "👁️ Hiện Token"}
                  </button>
                </div>
              </div>
              <input
                type="text"
                name="zalo_http_api_bot_token_field"
                autoComplete="off"
                data-lpignore="true"
                data-1p-ignore="true"
                data-form-type="other"
                spellCheck={false}
                value={form.botToken || ""}
                onChange={(e) => setForm({ ...form, botToken: e.target.value.trim() })}
                style={!showToken && form.botToken ? { WebkitTextSecurity: "disc" } : undefined}
                placeholder="Nhập Token từ Zalo Bot Creator (VD: 2626003670094452247:qabt...)"
                className="w-full px-3.5 py-2 bg-neutral-50 border border-neutral-300 rounded-xl text-xs font-mono font-bold text-black"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-neutral-800 mb-1">
                  Zalo Chat ID Cá Nhân Của Admin (Nhận tin riêng 1-1)
                </label>
                <input
                  type="text"
                  value={form.adminChatId || ""}
                  onChange={(e) => setForm({ ...form, adminChatId: e.target.value })}
                  placeholder="Nhắn /id cho Bot trên Zalo để lấy mã..."
                  className="w-full px-3.5 py-2 bg-neutral-50 border border-neutral-300 rounded-xl text-xs font-mono font-bold text-black"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-neutral-800 mb-1">
                  URL Máy Chủ Zalo Bot (Health &amp; Webhook Server)
                </label>
                <input
                  type="url"
                  value={form.botServerUrl || ""}
                  onChange={(e) => setForm({ ...form, botServerUrl: e.target.value })}
                  placeholder="https://toeic-lms-zalo-bot.onrender.com"
                  className="w-full px-3.5 py-2 bg-neutral-50 border border-neutral-300 rounded-xl text-xs font-mono text-black"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="p-3 rounded-xl bg-neutral-50 border border-neutral-200 flex items-start gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={form.enableDirectMessage !== false}
                  onChange={(e) => setForm({ ...form, enableDirectMessage: e.target.checked })}
                  className="mt-0.5 w-4 h-4 accent-black cursor-pointer"
                />
                <div className="text-xs">
                  <strong className="block text-black">Gửi song song Tin nhắn riêng Zalo 1-1</strong>
                  <span className="text-neutral-600 text-[11px]">
                    Đẩy thông báo thẳng vào hộp chat Zalo cá nhân của Admin (tự chống trùng nếu cùng ID)
                  </span>
                </div>
              </label>

              <label className="p-3 rounded-xl bg-neutral-50 border border-neutral-200 flex items-start gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={form.enableUrgentHeader !== false}
                  onChange={(e) => setForm({ ...form, enableUrgentHeader: e.target.checked })}
                  className="mt-0.5 w-4 h-4 accent-black cursor-pointer"
                />
                <div className="text-xs">
                  <strong className="block text-black">Nhãn tiêu đề Khẩn cấp 🔔 nổi bật</strong>
                  <span className="text-neutral-600 text-[11px]">
                    Gắn dòng mở đầu khẩn cấp trên thông báo học viên cần tư vấn &amp; nộp bài test
                  </span>
                </div>
              </label>
            </div>

            <div>
              <label className="block text-xs font-bold text-neutral-800 mb-1">
                Câu dẫn mặc định khi có thông báo học viên khẩn cấp
              </label>
              <input
                type="text"
                value={form.customPingPrefix || ""}
                onChange={(e) => setForm({ ...form, customPingPrefix: e.target.value })}
                placeholder="Có thông báo học viên mới ngay lúc này!"
                className="w-full px-3.5 py-2 bg-neutral-50 border border-neutral-300 rounded-xl text-xs font-medium text-black"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              <div>
                <label className="block text-[11px] font-bold text-neutral-700 uppercase mb-1">
                  Chat ID Nhóm Cảnh Báo (Tư vấn &amp; Test)
                </label>
                <input
                  type="text"
                  value={form.channels?.alerts || ""}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      channels: { ...form.channels, alerts: e.target.value },
                    })
                  }
                  placeholder="ID nhóm hoặc cá nhân..."
                  className="w-full px-3 py-2 bg-neutral-50 border border-neutral-300 rounded-xl text-xs font-mono font-bold text-black"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-neutral-700 uppercase mb-1">
                  Chat ID Nhóm Nhật Ký (Audit Log)
                </label>
                <input
                  type="text"
                  value={form.channels?.auditLog || ""}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      channels: { ...form.channels, auditLog: e.target.value },
                    })
                  }
                  placeholder="ID nhóm hoặc cá nhân..."
                  className="w-full px-3 py-2 bg-neutral-50 border border-neutral-300 rounded-xl text-xs font-mono font-bold text-black"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-neutral-700 uppercase mb-1">
                  Chat ID Nhóm Báo Cáo Ngày
                </label>
                <input
                  type="text"
                  value={form.channels?.dailyReports || ""}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      channels: { ...form.channels, dailyReports: e.target.value },
                    })
                  }
                  placeholder="ID nhóm hoặc cá nhân..."
                  className="w-full px-3 py-2 bg-neutral-50 border border-neutral-300 rounded-xl text-xs font-mono font-bold text-black"
                />
              </div>
            </div>
          </div>

          {/* Right: Branding, Daily Schedules & Zalo Command Reference */}
          <div className="lg:col-span-5 p-6 bg-white rounded-2xl border border-neutral-300 shadow-xs space-y-5 flex flex-col justify-between">
            <div className="space-y-4">
              <div className="border-b border-neutral-200 pb-3">
                <h3 className="text-base font-black text-black uppercase">
                  2. Thương Hiệu, Lịch Báo Cáo Tự Động &amp; Lệnh Chat Zalo
                </h3>
                <p className="text-xs text-neutral-600">
                  Tùy chỉnh chữ ký chân tin nhắn Zalo và khung giờ phát báo cáo hàng ngày (GMT+7)
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-neutral-800 mb-1">
                  Chữ ký chân tin nhắn (Footer) trên mọi thông báo Zalo
                </label>
                <input
                  type="text"
                  value={form.branding?.footerText || ""}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      branding: { ...form.branding, footerText: e.target.value },
                    })
                  }
                  placeholder="TOEIC MR.NAM LMS • Quản Trị Thời Gian Thực Qua Zalo"
                  className="w-full px-3.5 py-2 bg-neutral-50 border border-neutral-300 rounded-xl text-xs font-medium text-black"
                />
              </div>

              {/* Cron Schedule Pickers */}
              <div className="pt-2 border-t border-neutral-200 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <label className="flex items-center gap-2 text-xs font-bold text-black cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.schedules?.enableMorningBriefing !== false}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          schedules: {
                            ...form.schedules,
                            enableMorningBriefing: e.target.checked,
                          },
                        })
                      }
                      className="w-4 h-4 accent-black cursor-pointer"
                    />
                    <span>🌅 Báo cáo lịch học buổi sáng</span>
                  </label>
                  <input
                    type="time"
                    value={form.schedules?.morningTime || "07:30"}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        schedules: { ...form.schedules, morningTime: e.target.value },
                      })
                    }
                    className="px-2.5 py-1.5 bg-neutral-50 border border-neutral-300 rounded-lg text-xs font-mono font-bold text-black"
                  />
                </div>

                <div className="flex items-center justify-between gap-3">
                  <label className="flex items-center gap-2 text-xs font-bold text-black cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.schedules?.enableEveningBriefing !== false}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          schedules: {
                            ...form.schedules,
                            enableEveningBriefing: e.target.checked,
                          },
                        })
                      }
                      className="w-4 h-4 accent-black cursor-pointer"
                    />
                    <span>🌙 Báo cáo tổng kết cuối ngày</span>
                  </label>
                  <input
                    type="time"
                    value={form.schedules?.eveningTime || "22:00"}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        schedules: { ...form.schedules, eveningTime: e.target.value },
                      })
                    }
                    className="px-2.5 py-1.5 bg-neutral-50 border border-neutral-300 rounded-lg text-xs font-mono font-bold text-black"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="flex items-center gap-2 text-xs font-bold text-black cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.schedules?.enableAbsentAlertCheck !== false}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          schedules: {
                            ...form.schedules,
                            enableAbsentAlertCheck: e.target.checked,
                          },
                        })
                      }
                      className="w-4 h-4 accent-black cursor-pointer"
                    />
                    <span>🚨 Tự động quét học viên vắng</span>
                  </label>
                  <div className="flex items-center gap-2">
                    <select
                      value={form.schedules?.absentCheckIntervalHours || 3}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          schedules: {
                            ...form.schedules,
                            absentCheckIntervalHours: Number(e.target.value),
                          },
                        })
                      }
                      className="px-2 py-1.5 bg-neutral-50 border border-neutral-300 rounded-lg text-xs font-bold text-black"
                    >
                      <option value={2}>Mỗi 2 giờ</option>
                      <option value={3}>Mỗi 3 giờ</option>
                      <option value={6}>Mỗi 6 giờ</option>
                      <option value={12}>Mỗi 12 giờ</option>
                    </select>
                    <span className="text-[11px] font-bold text-neutral-600">từ</span>
                    <input
                      type="number"
                      min={1}
                      max={10}
                      value={form.schedules?.absentThreshold ?? 2}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          schedules: {
                            ...form.schedules,
                            absentThreshold: Math.max(1, Number(e.target.value) || 2),
                          },
                        })
                      }
                      className="w-14 px-2 py-1.5 bg-neutral-50 border border-neutral-300 rounded-lg text-xs font-mono font-bold text-center text-black"
                    />
                    <span className="text-[11px] font-bold text-neutral-600">buổi</span>
                  </div>
                </div>
              </div>

              {/* Zalo Commands Mini Cheatsheet */}
              <div className="pt-3 border-t border-neutral-200 space-y-1.5">
                <div className="text-[11px] font-black uppercase text-black">
                  💬 Cú pháp tra cứu nhanh trên Zalo (trong nhóm nhớ tag @Bot LMS TOEIC):
                </div>
                <div className="max-h-36 overflow-y-auto space-y-1 pr-1">
                  {ZALO_COMMANDS_CHEATSHEET.map((item) => (
                    <div
                      key={item.cmd}
                      className="flex items-center justify-between gap-2 text-[11px] py-0.5 border-b border-neutral-100"
                    >
                      <code className="font-mono font-bold text-black shrink-0">{item.cmd}</code>
                      <span className="text-neutral-600 text-right truncate">{item.desc}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Section 3: Granular Event Toggles */}
        <div className="p-6 bg-white rounded-2xl border border-neutral-300 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-neutral-200 pb-3">
            <div>
              <h3 className="text-base font-black text-black uppercase">
                3. Công Tắc Bật / Tắt Chi Tiết Từng Loại Sự Kiện Thông Báo Zalo
              </h3>
              <p className="text-xs text-neutral-600">
                Chọn chính xác những sự kiện bạn muốn Zalo Bot bắn thông báo tự động về nhóm quản
                trị &amp; Zalo cá nhân
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setForm({
                    ...form,
                    toggles: Object.fromEntries(EVENT_TOGGLE_ITEMS.map((i) => [i.key, true])),
                  })
                }
                className="px-3 py-1 rounded-lg bg-neutral-100 hover:bg-neutral-200 text-xs font-bold text-black cursor-pointer"
              >
                Bật tất cả
              </button>
              <button
                type="button"
                onClick={handleResetDefaults}
                className="px-3 py-1 rounded-lg border border-neutral-300 hover:bg-neutral-100 text-xs font-bold text-neutral-700 cursor-pointer"
              >
                Mặc định chuẩn
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {EVENT_TOGGLE_ITEMS.map((item) => {
              const checked = form.toggles?.[item.key] !== false;
              return (
                <label
                  key={item.key}
                  className={`p-4 rounded-xl border transition flex items-start gap-3 cursor-pointer select-none ${
                    checked
                      ? "bg-neutral-50 border-black"
                      : "bg-white border-neutral-200 opacity-70"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        toggles: { ...form.toggles, [item.key]: e.target.checked },
                      })
                    }
                    className="mt-1 w-4 h-4 accent-black cursor-pointer shrink-0"
                  />
                  <div className="space-y-0.5 text-xs">
                    <div className="font-black text-black flex items-center gap-1.5">
                      <span>{item.icon}</span>
                      <span>{item.title}</span>
                    </div>
                    <p className="text-[11px] text-neutral-600 leading-relaxed">{item.desc}</p>
                  </div>
                </label>
              );
            })}
          </div>

          {/* Save Bar */}
          <div className="pt-4 border-t border-neutral-200 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-neutral-600">
              🔒 <strong>Đồng bộ Cloud:</strong> Token và Chat ID được lưu trực tiếp trên Cloud
              Firestore để bắn tin Zalo tức thì 24/7 trên mọi thiết bị (không hardcode trong mã nguồn Git).
            </div>
            <div className="flex items-center gap-3">
              {saveMessage && (
                <span className="text-xs font-black num-emerald">{saveMessage}</span>
              )}
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-3 rounded-xl bg-black hover:bg-neutral-800 text-white text-xs font-black uppercase tracking-wider shadow-md transition cursor-pointer disabled:opacity-60"
              >
                {saving ? "Đang lưu cấu hình..." : "💾 Lưu & Đồng Bộ Tới Zalo Bot Ngay"}
              </button>
            </div>
          </div>
        </div>
      </form>

      {/* Section 4: Custom Message Composer to Zalo */}
      <div className="p-6 bg-white rounded-2xl border border-neutral-300 shadow-xs space-y-4">
        <div className="border-b border-neutral-200 pb-3">
          <h3 className="text-base font-black text-black uppercase">
            4. Soạn &amp; Gửi Thông Báo Tùy Chỉnh Lên Nhóm / Tin Nhắn Zalo
          </h3>
          <p className="text-xs text-neutral-600">
            Đăng trực tiếp thông báo điều hành, nhắc việc cho trợ giảng/tư vấn viên hoặc ghi chú
            nhanh tới bất kỳ kênh Zalo nào đã gắn:
          </p>
        </div>

        <form onSubmit={handleSendCustomBroadcast} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-neutral-800 mb-1">
                Tiêu đề thông báo
              </label>
              <input
                type="text"
                required
                value={broadcastForm.title}
                onChange={(e) => setBroadcastForm({ ...broadcastForm, title: e.target.value })}
                className="w-full px-3.5 py-2 bg-neutral-50 border border-neutral-300 rounded-xl text-xs font-bold text-black"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-neutral-800 mb-1">
                Kênh đích trên Zalo
              </label>
              <select
                value={broadcastForm.target}
                onChange={(e) => setBroadcastForm({ ...broadcastForm, target: e.target.value })}
                className="w-full px-3.5 py-2 bg-neutral-50 border border-neutral-300 rounded-xl text-xs font-bold text-black"
              >
                <option value="alerts">🚨 Nhóm Cảnh báo (Alerts + DM Admin)</option>
                <option value="dailyReports">📊 Nhóm Báo cáo ngày (Reports + DM Admin)</option>
                <option value="auditLog">📋 Nhóm Nhật ký (Audit Log + DM Admin)</option>
                <option value="dm_only">💬 Chỉ gửi Tin nhắn riêng Zalo 1-1 cho Admin</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-neutral-800 mb-1">
                Mức độ nhấn mạnh
              </label>
              <select
                value={broadcastForm.color}
                onChange={(e) => setBroadcastForm({ ...broadcastForm, color: e.target.value })}
                className="w-full px-3.5 py-2 bg-neutral-50 border border-neutral-300 rounded-xl text-xs font-bold text-black"
              >
                <option value="PRIMARY">ℹ️ Thông tin điều hành</option>
                <option value="SUCCESS">✅ Tin tốt / Hoàn thành</option>
                <option value="WARNING">⚠️ Lưu ý quan trọng</option>
                <option value="DANGER">🚨 Khẩn cấp / Cảnh báo</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-neutral-800 mb-1">
              Nội dung thông báo gửi qua Zalo *
            </label>
            <textarea
              rows={3}
              required
              value={broadcastForm.message}
              onChange={(e) => setBroadcastForm({ ...broadcastForm, message: e.target.value })}
              placeholder="Nhập nội dung cần gửi tới Zalo (hỗ trợ định dạng in đậm **chữ**, danh sách gạch đầu dòng...)"
              className="w-full px-3.5 py-2.5 bg-neutral-50 border border-neutral-300 rounded-xl text-xs text-black leading-relaxed"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 text-xs font-bold text-black cursor-pointer select-none">
              <input
                type="checkbox"
                checked={broadcastForm.mentionAdmin}
                onChange={(e) =>
                  setBroadcastForm({ ...broadcastForm, mentionAdmin: e.target.checked })
                }
                className="w-4 h-4 accent-black cursor-pointer"
              />
              <span>Đính kèm nhãn [THÔNG BÁO KHẨN] 🔔 ở đầu tin nhắn</span>
            </label>

            <button
              type="submit"
              disabled={Boolean(actionBusy)}
              className="px-6 py-2.5 rounded-xl bg-black hover:bg-neutral-800 text-white text-xs font-black uppercase tracking-wider transition cursor-pointer disabled:opacity-60"
            >
              {actionBusy === "CUSTOM_BROADCAST" ? "Đang gửi..." : "📢 Gửi Qua Zalo Ngay →"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ZaloBotAdminPage;
