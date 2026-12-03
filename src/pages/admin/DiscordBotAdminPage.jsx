import React, { useState, useEffect, useCallback } from "react";
import { useSettings } from "../../context/SettingsContext";
import { DEFAULT_DISCORD_BOT_CONFIG } from "../../services/settingsService";
import { logActivity, ACTION_TYPES } from "../../services/auditLogService";

const EVENT_TOGGLE_ITEMS = [
  {
    key: "notifyConsultationClick",
    icon: "💬",
    title: "Bấm nút Cần Tư Vấn trên Website",
    desc: "Thông báo ngay khi học viên bấm vào các nút Đăng ký học phí, Tư vấn khóa học hoặc Hẹn lịch 1-1.",
  },
  {
    key: "notifyConsultationBooking",
    icon: "📞",
    title: "Gửi Form Đăng Ký Tư Vấn 1-1",
    desc: "Thông báo khẩn kèm Họ tên, SĐT/Zalo, Gói học và mức giảm khi học viên gửi biểu mẫu tư vấn.",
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
    desc: "Gửi bảng điểm chi tiết phần Nghe Part 3 & Đọc Part 5–7 kèm gợi ý xếp lớp ngay khi nộp bài.",
  },
  {
    key: "notifyPaymentIncome",
    icon: "💰",
    title: "Giao Dịch Thu Học Phí Mới",
    desc: "Thông báo vào kênh Cảnh báo khi ghi nhận khoản thu học phí mới vào sổ quỹ trung tâm.",
  },
  {
    key: "notifySystemAuditLogs",
    icon: "📋",
    title: "Nhật Ký Quản Trị Chung (Audit Trail)",
    desc: "Ghi log đăng nhập, thêm/sửa học viên, điểm danh, nhập điểm vào kênh #lms-audit-log.",
  },
];

export const DiscordBotAdminPage = ({ embedded = false }) => {
  const { discordBotConfig, updateDiscordBotConfig } = useSettings();
  const [form, setForm] = useState(discordBotConfig || DEFAULT_DISCORD_BOT_CONFIG);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");

  // Live Health Check State
  const [botHealth, setBotHealth] = useState({
    loading: false,
    online: null,
    botTag: "",
    version: "",
    uptimeSeconds: 0,
    checkedAt: "",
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
    if (discordBotConfig) {
      setForm(discordBotConfig);
    }
  }, [discordBotConfig]);

  const checkBotHealth = useCallback(async (customUrl) => {
    const url = (customUrl || form.botServerUrl || DEFAULT_DISCORD_BOT_CONFIG.botServerUrl).trim();
    if (!url) return;
    setBotHealth((prev) => ({ ...prev, loading: true }));
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8000);
      const res = await fetch(url, { signal: controller.signal });
      clearTimeout(timeout);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setBotHealth({
        loading: false,
        online: data.status === "healthy",
        botTag: data.bot || "Online",
        version: data.version || "1.0.0",
        uptimeSeconds: Number(data.uptimeSeconds || 0),
        checkedAt: new Date().toLocaleTimeString("vi-VN"),
      });
    } catch (e) {
      setBotHealth({
        loading: false,
        online: false,
        botTag: "",
        version: "",
        uptimeSeconds: 0,
        checkedAt: new Date().toLocaleTimeString("vi-VN"),
      });
    }
  }, [form.botServerUrl]);

  useEffect(() => {
    checkBotHealth(discordBotConfig?.botServerUrl);
  }, []);

  const formatUptime = (secs) => {
    if (!secs) return "0 phút";
    const d = Math.floor(secs / 86400);
    const h = Math.floor((secs % 86400) / 3600);
    const m = Math.floor((secs % 3600) / 60);
    if (d > 0) return `${d} ngày ${h} giờ ${m} phút`;
    if (h > 0) return `${h} giờ ${m} phút`;
    return `${m} phút ${secs % 60} giây`;
  };

  const handleSaveConfig = async (e) => {
    e?.preventDefault();
    setSaving(true);
    setSaveMessage("");
    try {
      await updateDiscordBotConfig(form);
      setSaveMessage("✓ Đã lưu & đồng bộ tức thì tới Discord Bot!");
      setTimeout(() => setSaveMessage(""), 4500);
    } catch (err) {
      alert("Lỗi khi lưu cấu hình Discord Bot: " + (err.message || err));
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefaults = () => {
    if (window.confirm("Khôi phục toàn bộ cấu hình tùy biến Discord Bot về mặc định chuẩn?")) {
      setForm(DEFAULT_DISCORD_BOT_CONFIG);
    }
  };

  const triggerRemoteBotAction = async (commandType, extraMeta = {}, successLabel = "Đã gửi lệnh tới Discord Bot!") => {
    setActionBusy(commandType);
    setActionSuccess("");
    try {
      await logActivity({
        action: ACTION_TYPES.DISCORD_BOT_REMOTE_ACTION,
        resource: "discord_bot",
        targetName: commandType,
        details: `Admin kích hoạt lệnh điều khiển từ xa trên Discord Bot: ${commandType}`,
        metadata: {
          commandType,
          ...extraMeta,
        },
      });
      setActionSuccess(`✓ ${successLabel}`);
      setTimeout(() => setActionSuccess(""), 4500);
    } catch (err) {
      alert("Không thể gửi lệnh tới Bot: " + (err.message || err));
    } finally {
      setActionBusy("");
    }
  };

  const handleSendCustomBroadcast = async (e) => {
    e.preventDefault();
    if (!broadcastForm.message.trim()) {
      alert("Vui lòng nhập nội dung thông báo muốn gửi lên Discord!");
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
      "Đã phát thông báo tùy chỉnh lên Discord!"
    );
    setBroadcastForm((prev) => ({ ...prev, message: "" }));
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      {!embedded && (
        <div className="bg-black text-white rounded-3xl p-6 sm:p-8 border-2 border-black shadow-xl">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-3 py-1 rounded-full bg-white text-black text-xs font-bold uppercase tracking-wider">
                  🤖 Điều Khiển Thời Gian Thực
                </span>
                <span className="px-3 py-1 rounded-full bg-neutral-900 border border-neutral-700 text-xs font-bold flex items-center gap-1.5">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      botHealth.online === false ? "bg-rose-500" : "bg-emerald-400 animate-ping"
                    }`}
                  />
                  <span>
                    {botHealth.loading
                      ? "Đang kiểm tra kết nối..."
                      : botHealth.online
                      ? `Online: ${botHealth.botTag}`
                      : "Đồng bộ qua Cloud Firestore"}
                  </span>
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight uppercase">
                Trung Tâm Tùy Biến & Điều Hành Discord Bot
              </h1>
              <p className="text-xs sm:text-sm text-neutral-300 max-w-2xl leading-relaxed">
                Mọi thiết lập bật/tắt sự kiện, giờ báo cáo tự động, trạng thái hiển thị, kênh nhận tin và tag{" "}
                <code className="px-1.5 py-0.5 rounded bg-neutral-800 text-white">@mention</code> đều được áp dụng{" "}
                <strong>ngay lập tức trong &lt; 1 giây</strong> mà không cần khởi động lại server hay lộ Bot Token ở front-end.
              </p>
            </div>

            {/* Live Bot Status Box */}
            <div className="p-4 rounded-2xl bg-neutral-900 border border-neutral-700 min-w-[260px] space-y-2 text-xs">
              <div className="flex items-center justify-between border-b border-neutral-800 pb-2">
                <span className="font-bold uppercase tracking-wider text-neutral-400">Trạng thái Máy chủ Bot</span>
                <button
                  type="button"
                  onClick={() => checkBotHealth()}
                  disabled={botHealth.loading}
                  className="px-2.5 py-1 rounded-lg bg-white text-black font-bold text-[11px] cursor-pointer hover:bg-neutral-200 transition"
                >
                  {botHealth.loading ? "Đang ping..." : "🔄 Kiểm tra"}
                </button>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-neutral-400"> Bot định danh:</span>
                <strong className="text-white font-mono">{botHealth.botTag || "TOEIC MR.NAM LMS#2245"}</strong>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-neutral-400">Phiên bản:</span>
                <strong className="font-mono num-blue">{botHealth.version || "Realtime Sync"}</strong>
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

      {/* Quick Remote Actions Bar */}
      <div className="p-5 sm:p-6 bg-white rounded-2xl border-2 border-black shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-neutral-200 pb-3">
          <div>
            <h2 className="text-base sm:text-lg font-black text-black uppercase tracking-wide">
              ⚡ Bảng Lệnh Điều Khiển Tức Thì (1-Click Remote Actions)
            </h2>
            <p className="text-xs text-neutral-600">
              Kích hoạt ngay các tác vụ trên Discord Bot từ Admin Dashboard mà không cần mở ứng dụng Discord gõ lệnh:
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
                "Đã bắn tin nhắn Test Ping lên kênh Alerts & DM Discord!"
              )
            }
            className="p-3.5 rounded-xl bg-black hover:bg-neutral-800 text-white text-left transition cursor-pointer disabled:opacity-60 space-y-1"
          >
            <div className="text-xs font-black uppercase tracking-wider flex items-center justify-between">
              <span>🔔 Gửi Tin Nhắn Test</span>
              <span>→</span>
            </div>
            <p className="text-[11px] text-neutral-300">
              Kiểm tra rung chuông @mention &amp; tin nhắn riêng DM ngay lập tức
            </p>
          </button>

          <button
            type="button"
            disabled={Boolean(actionBusy)}
            onClick={() =>
              triggerRemoteBotAction(
                "RUN_MORNING_BRIEFING",
                {},
                "Bot đang tổng hợp và gửi Báo cáo Sáng lên Discord!"
              )
            }
            className="p-3.5 rounded-xl bg-neutral-50 hover:bg-neutral-100 text-black border border-neutral-300 hover:border-black text-left transition cursor-pointer disabled:opacity-60 space-y-1"
          >
            <div className="text-xs font-black uppercase tracking-wider flex items-center justify-between">
              <span>🌅 Phát Báo Cáo Sáng</span>
              <span>→</span>
            </div>
            <p className="text-[11px] text-neutral-600">
              Tổng hợp lịch học các lớp hôm nay gửi ngay vào #lms-daily-reports
            </p>
          </button>

          <button
            type="button"
            disabled={Boolean(actionBusy)}
            onClick={() =>
              triggerRemoteBotAction(
                "RUN_EVENING_BRIEFING",
                {},
                "Bot đang tổng hợp và gửi Báo cáo Tổng kết Tối lên Discord!"
              )
            }
            className="p-3.5 rounded-xl bg-neutral-50 hover:bg-neutral-100 text-black border border-neutral-300 hover:border-black text-left transition cursor-pointer disabled:opacity-60 space-y-1"
          >
            <div className="text-xs font-black uppercase tracking-wider flex items-center justify-between">
              <span>🌙 Phát Báo Cáo Tối</span>
              <span>→</span>
            </div>
            <p className="text-[11px] text-neutral-600">
              Gửi ngay tổng kết doanh thu học phí &amp; sĩ số đi học hôm nay
            </p>
          </button>

          <button
            type="button"
            disabled={Boolean(actionBusy)}
            onClick={() =>
              triggerRemoteBotAction(
                "RUN_ABSENT_CHECK",
                {},
                "Bot đang quét danh sách học viên vắng học và gửi cảnh báo!"
              )
            }
            className="p-3.5 rounded-xl bg-neutral-50 hover:bg-neutral-100 text-black border border-neutral-300 hover:border-black text-left transition cursor-pointer disabled:opacity-60 space-y-1"
          >
            <div className="text-xs font-black uppercase tracking-wider flex items-center justify-between">
              <span>🚨 Quét Vắng Học Ngay</span>
              <span>→</span>
            </div>
            <p className="text-[11px] text-neutral-600">
              Kiểm tra tức thì học viên nghỉ quá số buổi quy định
            </p>
          </button>
        </div>
      </div>

      {/* Main Customization Form */}
      <form onSubmit={handleSaveConfig} className="space-y-6">
        {/* Master Switch & Notification Routing */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Master Switch, Admin Mention & Channels */}
          <div className="lg:col-span-7 p-6 bg-white rounded-2xl border border-neutral-300 shadow-xs space-y-5">
            <div className="flex items-center justify-between border-b border-neutral-200 pb-3">
              <div>
                <h3 className="text-base font-black text-black uppercase">
                  1. Định Tuyến Kênh Discord &amp; Người Nhận Khẩn Cấp
                </h3>
                <p className="text-xs text-neutral-600">
                  Cấu hình ID tài khoản nhận tin nhắn riêng (DM), chế độ rung chuông @mention và ID các kênh trên Server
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

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-neutral-800 mb-1">
                  Discord User ID của Admin (nhận DM &amp; @mention)
                </label>
                <input
                  type="text"
                  value={form.adminUserId || ""}
                  onChange={(e) => setForm({ ...form, adminUserId: e.target.value })}
                  placeholder="446252613160271882"
                  className="w-full px-3.5 py-2 bg-neutral-50 border border-neutral-300 rounded-xl text-xs font-mono font-bold text-black"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-neutral-800 mb-1">
                  URL Health Server của Bot (Render)
                </label>
                <input
                  type="url"
                  value={form.botServerUrl || ""}
                  onChange={(e) => setForm({ ...form, botServerUrl: e.target.value })}
                  placeholder="https://toeic-lms-discord-bot.onrender.com"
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
                  <strong className="block text-black">Nhắn tin riêng (Direct Message - DM)</strong>
                  <span className="text-neutral-600 text-[11px]">
                    Gửi song song thông báo thẳng vào hộp thư riêng của bạn trên Discord
                  </span>
                </div>
              </label>

              <label className="p-3 rounded-xl bg-neutral-50 border border-neutral-200 flex items-start gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={form.enableUrgentMention !== false}
                  onChange={(e) => setForm({ ...form, enableUrgentMention: e.target.checked })}
                  className="mt-0.5 w-4 h-4 accent-black cursor-pointer"
                />
                <div className="text-xs">
                  <strong className="block text-black">Gắn thẻ @mention báo chuông điện thoại</strong>
                  <span className="text-neutral-600 text-[11px]">
                    Tự động tag tên bạn khi có học viên cần tư vấn hoặc làm bài test
                  </span>
                </div>
              </label>
            </div>

            <div>
              <label className="block text-xs font-bold text-neutral-800 mb-1">
                Câu dẫn mặc định khi gắn thẻ thông báo khẩn cấp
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
                  ID Kênh #lms-alerts (Tư vấn &amp; Test)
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
                  className="w-full px-3 py-2 bg-neutral-50 border border-neutral-300 rounded-xl text-xs font-mono font-bold text-black"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-neutral-700 uppercase mb-1">
                  ID Kênh #lms-audit-log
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
                  className="w-full px-3 py-2 bg-neutral-50 border border-neutral-300 rounded-xl text-xs font-mono font-bold text-black"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-neutral-700 uppercase mb-1">
                  ID Kênh #lms-daily-reports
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
                  className="w-full px-3 py-2 bg-neutral-50 border border-neutral-300 rounded-xl text-xs font-mono font-bold text-black"
                />
              </div>
            </div>
          </div>

          {/* Right: Bot Presence & Daily Schedules */}
          <div className="lg:col-span-5 p-6 bg-white rounded-2xl border border-neutral-300 shadow-xs space-y-5 flex flex-col justify-between">
            <div className="space-y-4">
              <div className="border-b border-neutral-200 pb-3">
                <h3 className="text-base font-black text-black uppercase">
                  2. Giao Diện Trạng Thái Bot &amp; Lịch Báo Cáo Tự Động
                </h3>
                <p className="text-xs text-neutral-600">
                  Đổi trạng thái hiển thị của Bot trên Discord và khung giờ báo cáo tự động hàng ngày (GMT+7)
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-neutral-800 mb-1">
                    Đèn trạng thái Bot
                  </label>
                  <select
                    value={form.presence?.status || "online"}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        presence: { ...form.presence, status: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 bg-neutral-50 border border-neutral-300 rounded-xl text-xs font-bold text-black"
                  >
                    <option value="online">🟢 Trực tuyến (Online)</option>
                    <option value="idle">🌙 Nhàn rỗi (Idle)</option>
                    <option value="dnd">⛔ Không làm phiền (DND)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-neutral-800 mb-1">
                    Kiểu hoạt động
                  </label>
                  <select
                    value={form.presence?.activityType || "Watching"}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        presence: { ...form.presence, activityType: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 bg-neutral-50 border border-neutral-300 rounded-xl text-xs font-bold text-black"
                  >
                    <option value="Watching">👀 Đang xem (Watching)</option>
                    <option value="Playing">🎮 Đang vận hành (Playing)</option>
                    <option value="Listening">🎧 Đang lắng nghe (Listening)</option>
                    <option value="Competing">🏆 Đang đồng hành (Competing)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-neutral-800 mb-1">
                  Dòng chữ trạng thái hiển thị dưới tên Bot
                </label>
                <input
                  type="text"
                  value={form.presence?.activityText || ""}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      presence: { ...form.presence, activityText: e.target.value },
                    })
                  }
                  placeholder="LMS TOEIC MR.NAM • /logs, /student"
                  className="w-full px-3.5 py-2 bg-neutral-50 border border-neutral-300 rounded-xl text-xs font-medium text-black"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-neutral-800 mb-1">
                  Chữ ký chân trang (Footer) trên thẻ thông báo Embed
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
                  placeholder="TOEIC MR.NAM LMS • Quản Trị Thời Gian Thực"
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
            </div>
          </div>
        </div>

        {/* Section 3: Granular Event Toggles */}
        <div className="p-6 bg-white rounded-2xl border border-neutral-300 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-neutral-200 pb-3">
            <div>
              <h3 className="text-base font-black text-black uppercase">
                3. Công Tắc Bật / Tắt Chi Tiết Từng Loại Sự Kiện Thông Báo
              </h3>
              <p className="text-xs text-neutral-600">
                Chọn chính xác những sự kiện bạn muốn Discord Bot bắn thông báo tự động về kênh quản trị &amp; điện thoại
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
              🔒 <strong>Bảo mật:</strong> Bot Token tuyệt đối không lưu trên giao diện web; các tùy biến trên được đồng bộ an toàn qua Firestore.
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
                {saving ? "Đang lưu cấu hình..." : "💾 Lưu & Đồng Bộ Tới Bot Ngay"}
              </button>
            </div>
          </div>
        </div>
      </form>

      {/* Section 4: Custom Message Composer to Discord */}
      <div className="p-6 bg-white rounded-2xl border border-neutral-300 shadow-xs space-y-4">
        <div className="border-b border-neutral-200 pb-3">
          <h3 className="text-base font-black text-black uppercase">
            4. Soạn &amp; Gửi Thông Báo Tùy Chỉnh Lên Server Discord
          </h3>
          <p className="text-xs text-neutral-600">
            Đăng trực tiếp thông báo điều hành, nhắc việc cho trợ giảng/tư vấn viên hoặc ghi chú nhanh lên bất kỳ kênh Discord nào:
          </p>
        </div>

        <form onSubmit={handleSendCustomBroadcast} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-neutral-800 mb-1">
                Tiêu đề thẻ Embed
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
                Kênh đích trên Discord
              </label>
              <select
                value={broadcastForm.target}
                onChange={(e) => setBroadcastForm({ ...broadcastForm, target: e.target.value })}
                className="w-full px-3.5 py-2 bg-neutral-50 border border-neutral-300 rounded-xl text-xs font-bold text-black"
              >
                <option value="alerts">🚨 Kênh Cảnh báo (#lms-alerts + DM)</option>
                <option value="dailyReports">📊 Kênh Báo cáo ngày (#lms-daily-reports + DM)</option>
                <option value="auditLog">📋 Kênh Nhật ký (#lms-audit-log + DM)</option>
                <option value="dm_only">💬 Chỉ gửi Tin nhắn riêng (DM cho Admin)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-neutral-800 mb-1">
                Màu sắc nhấn mạnh
              </label>
              <select
                value={broadcastForm.color}
                onChange={(e) => setBroadcastForm({ ...broadcastForm, color: e.target.value })}
                className="w-full px-3.5 py-2 bg-neutral-50 border border-neutral-300 rounded-xl text-xs font-bold text-black"
              >
                <option value="PRIMARY">🔵 Xanh dương (Thông tin điều hành)</option>
                <option value="SUCCESS">🟢 Xanh lá (Tin tốt / Hoàn thành)</option>
                <option value="WARNING">🟡 Vàng cam (Lưu ý quan trọng)</option>
                <option value="DANGER">🔴 Đỏ (Khẩn cấp / Cảnh báo)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-neutral-800 mb-1">
              Nội dung thông báo gửi lên Discord *
            </label>
            <textarea
              rows={3}
              required
              value={broadcastForm.message}
              onChange={(e) => setBroadcastForm({ ...broadcastForm, message: e.target.value })}
              placeholder="Nhập nội dung cần gửi tới kênh Discord (hỗ trợ in đậm **chữ**, xuống dòng...)"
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
              <span>Gắn thẻ @mention rung chuông khi đăng thông báo này</span>
            </label>

            <button
              type="submit"
              disabled={Boolean(actionBusy)}
              className="px-6 py-2.5 rounded-xl bg-black hover:bg-neutral-800 text-white text-xs font-black uppercase tracking-wider transition cursor-pointer disabled:opacity-60"
            >
              {actionBusy === "CUSTOM_BROADCAST" ? "Đang gửi..." : "📢 Gửi Lên Discord Ngay →"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default DiscordBotAdminPage;
