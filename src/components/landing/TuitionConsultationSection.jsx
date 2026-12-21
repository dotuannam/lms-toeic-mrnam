import React, { useState, useEffect, useMemo } from "react";
import { useSettings } from "../../context/SettingsContext";
import { useAuth } from "../../context/AuthContext";
import { DEFAULT_ENROLLMENT_SLOTS_CONFIG } from "../../services/settingsService";

// Default target expiration: 00h00 ngày 01.01.2027 (GMT+7 Vietnam Time)
export const DEFAULT_EXPIRY_ISO = "2027-01-01T00:00:00+07:00";

/**
 * Danh sách 6 lộ trình học phí TOEIC:
 * - baseFeePre2027: Giá gốc ưu đãi trước 00:00 ngày 01/01/2027 (80k / 100k / 120k mỗi buổi)
 * - baseFee2027: Giá gốc chính thức Phương án 1 từ 00:00 ngày 01/01/2027 (90k / 110k / 130k mỗi buổi)
 * - Toàn bộ tỷ lệ chiết khấu (Combo 10% - 15%, SV SGU +10%, Nhóm 2/GT +5%, Nhóm 3+ +10%),
 *   mức trần cộng dồn (20% khóa lẻ, 20% combo thường, 25% combo SGU) và Thưởng nóng IIG 500.000đ
 *   được GIỮ NGUYÊN 100% cho tất cả các trường hợp.
 */
export const TUITION_PACKAGES = [
  {
    id: "foundation",
    order: "1",
    type: "single",
    isCombo: false,
    category: "Khóa lẻ",
    featured: false,
    name: "Foundation (Mất gốc → 400+)",
    programName: "Foundation (Mất gốc → 400+) - 16 buổi (2 tháng)",
    meta: "16 buổi • 2 tháng (32 giờ học)",
    baseFee: 1280000,
    baseFeePre2027: 1280000,
    baseFee2027: 1440000,
    sessions: 16,
    comboDisc: 0,
    maxCapReg: 0.20,
    maxCapSgu: 0.20,
    iigReward: 0,
    note: "Xây nền từ vựng, ngữ pháp cốt lõi & Nghe Part 1–2. Thi nội bộ cuối khóa để lên thẳng Target 550.",
  },
  {
    id: "target550",
    order: "2",
    type: "single",
    isCombo: false,
    category: "Khóa lẻ",
    featured: false,
    name: "Target 550 (400 → 550+)",
    programName: "Target 550 (400 → 550+) - 16 buổi (2 tháng)",
    meta: "16 buổi • 2 tháng (32 giờ học)",
    baseFee: 1600000,
    baseFeePre2027: 1600000,
    baseFee2027: 1760000,
    sessions: 16,
    comboDisc: 0,
    maxCapReg: 0.20,
    maxCapSgu: 0.20,
    iigReward: 500000,
    note: "Nắm trọn chiến thuật bẫy Part 1–7, luyện đề bấm giờ & tối ưu điểm số mục tiêu 550+.",
  },
  {
    id: "target650",
    order: "3",
    type: "single",
    isCombo: false,
    category: "Khóa lẻ",
    featured: false,
    name: "Target 650+ (550 → 650+)",
    programName: "Target 650+ (550 → 650+) - 12 buổi (1,5 tháng)",
    meta: "12 buổi • 1,5 tháng (24 giờ học)",
    baseFee: 1440000,
    baseFeePre2027: 1440000,
    baseFee2027: 1560000,
    sessions: 12,
    comboDisc: 0,
    maxCapReg: 0.20,
    maxCapSgu: 0.20,
    iigReward: 500000,
    note: "Chuyên sâu Part 3–4 nâng cao, đọc đoạn kép/ba Part 7 và giải Full Test cường độ cao.",
  },
  {
    id: "combo_f_550",
    order: "4",
    type: "combo2",
    isCombo: true,
    category: "Combo 2 khóa • Giảm sẵn 10%",
    featured: false,
    name: "Combo Nền tảng (Foundation + 550)",
    programName: "Combo Nền tảng (Foundation + 550) - 32 buổi (4 tháng)",
    meta: "32 buổi • 4 tháng (64 giờ học)",
    baseFee: 2880000,
    baseFeePre2027: 2880000,
    baseFee2027: 3200000,
    sessions: 32,
    comboDisc: 0.10,
    maxCapReg: 0.20,
    maxCapSgu: 0.25,
    iigReward: 500000,
    note: "Lộ trình liền mạch từ mất gốc đến 550+ TOEIC, tiết kiệm hơn đóng lẻ từng khóa.",
  },
  {
    id: "combo_550_650",
    order: "5",
    type: "combo2",
    isCombo: true,
    category: "Combo 2 khóa • Giảm sẵn 10%",
    featured: false,
    name: "Combo Bứt phá (Target 550 + 650+)",
    programName: "Combo Bứt phá (Target 550 + 650+) - 28 buổi (3,5 tháng)",
    meta: "28 buổi • 3,5 tháng (56 giờ học)",
    baseFee: 3040000,
    baseFeePre2027: 3040000,
    baseFee2027: 3320000,
    sessions: 28,
    comboDisc: 0.10,
    maxCapReg: 0.20,
    maxCapSgu: 0.25,
    iigReward: 500000,
    note: "Dành cho người đã có nền tảng cơ bản muốn bứt tốc thẳng lên 650+ trong 3,5 tháng.",
  },
  {
    id: "combo_full",
    order: "6",
    type: "combo3",
    isCombo: true,
    category: "Combo 3 khóa • Tiết kiệm nhất",
    featured: true,
    name: "Combo Trọn lộ trình (0 → 650+)",
    programName: "Combo Trọn lộ trình (0 → 650+) - 44 buổi (5,5 tháng)",
    meta: "44 buổi • 5,5 tháng (88 giờ học)",
    baseFee: 4320000,
    baseFeePre2027: 4320000,
    baseFee2027: 4760000,
    sessions: 44,
    comboDisc: 0.15,
    maxCapReg: 0.20,
    maxCapSgu: 0.25,
    iigReward: 500000,
    note: "Đồng hành xuyên suốt từ mất gốc đến khi cầm bằng 650+ IIG, ưu đãi sâu nhất hệ thống.",
  },
];

export const getActiveTuitionPackages = (isPostCountdown = false) =>
  TUITION_PACKAGES.map((pkg) => ({
    ...pkg,
    baseFee: isPostCountdown ? pkg.baseFee2027 : pkg.baseFeePre2027,
  }));

/**
 * Helper kiểm tra trạng thái đã hết hạn Countdown để áp dụng Biểu phí PA1 + Đếm suất trống hay chưa
 */
export const resolveIsPostCountdown = (enrollmentSlotsConfig, nowMs = Date.now()) => {
  const mode = enrollmentSlotsConfig?.transitionMode || "auto";
  if (mode === "post_countdown") return true;
  if (mode === "pre_countdown") return false;
  const expiryMs = new Date(
    enrollmentSlotsConfig?.expiryTimestamp || DEFAULT_EXPIRY_ISO
  ).getTime();
  return nowMs >= expiryMs;
};

const GROUP_OPTIONS = [
  { value: 0, label: "Cá nhân (+0%)" },
  { value: 0.05, label: "Nhóm 2 / Mã GT (+5%)" },
  { value: 0.10, label: "Nhóm 3+ người (+10%)" },
];

const FILTER_TABS = [
  { id: "all", label: "Tất cả lộ trình (6)" },
  { id: "single", label: "Khóa lẻ từng chặng (3)" },
  { id: "combo2", label: "Combo 2 khóa (2)" },
  { id: "combo3", label: "Combo 3 khóa trọn gói (1)" },
];

function formatVND(amount) {
  return Math.round(amount).toLocaleString("vi-VN") + "đ";
}

export const TuitionConsultationSection = ({
  onSelectCourseForBooking,
  onPostCountdownChange,
}) => {
  const { enrollmentSlotsConfig } = useSettings();
  const { isStaff } = useAuth();
  const slotsCfg = enrollmentSlotsConfig || DEFAULT_ENROLLMENT_SLOTS_CONFIG;

  const isLocalEnv = useMemo(() => {
    if (typeof window === "undefined") return false;
    const h = window.location.hostname;
    return h === "localhost" || h === "127.0.0.1" || h.endsWith(".local");
  }, []);

  // Trên localhost (chạy mẫu trước khi deploy chính thức): mặc định hiển thị ngay giao diện Sau Countdown
  // (Biểu phí Phương án 1 + Đếm suất trống T01/2027), đồng thời có thanh chuyển đổi 1 chạm để đối chiếu cả 2 trạng thái.
  // Trên môi trường Production: hoàn toàn ẩn thanh preview đối với học viên và tự động nhảy theo đồng hồ 00:00 01/01/2027 (hoặc cấu hình Admin).
  const [previewOverride, setPreviewOverride] = useState(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("preview") === "pre2027") return "pre";
      if (params.get("preview") === "post2027") return "post";
      const h = window.location.hostname;
      if (h === "localhost" || h === "127.0.0.1") return "post";
    }
    return "system";
  });

  const [isSGU, setIsSGU] = useState(false);
  const [groupBonus, setGroupBonus] = useState(0);
  const [activeFilter, setActiveFilter] = useState("all");
  const [selectedSlotId, setSelectedSlotId] = useState("");

  const expiryMs = useMemo(() => {
    const parsed = new Date(slotsCfg.expiryTimestamp || DEFAULT_EXPIRY_ISO).getTime();
    return isNaN(parsed) ? new Date(DEFAULT_EXPIRY_ISO).getTime() : parsed;
  }, [slotsCfg.expiryTimestamp]);

  const [timeLeft, setTimeLeft] = useState(() => {
    const diff = Math.max(0, expiryMs - Date.now());
    return {
      days: Math.floor(diff / (1000 * 60 * 60 * 24)),
      hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
      minutes: Math.floor((diff / 1000 / 60) % 60),
      seconds: Math.floor((diff / 1000) % 60),
      expired: diff <= 0,
    };
  });

  useEffect(() => {
    const updateClock = () => {
      const diff = Math.max(0, expiryMs - Date.now());
      setTimeLeft({
        days: Math.floor(diff / (1000 * 60 * 60 * 24)),
        hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
        minutes: Math.floor((diff / 1000 / 60) % 60),
        seconds: Math.floor((diff / 1000) % 60),
        expired: diff <= 0,
      });
    };
    updateClock();
    const timer = setInterval(updateClock, 1000);
    return () => clearInterval(timer);
  }, [expiryMs]);

  const systemIsPostCountdown = useMemo(() => {
    if (slotsCfg.transitionMode === "post_countdown") return true;
    if (slotsCfg.transitionMode === "pre_countdown") return false;
    return timeLeft.expired;
  }, [slotsCfg.transitionMode, timeLeft.expired]);

  const isPostCountdown = useMemo(() => {
    if (previewOverride === "post") return true;
    if (previewOverride === "pre") return false;
    return systemIsPostCountdown;
  }, [previewOverride, systemIsPostCountdown]);

  useEffect(() => {
    if (onPostCountdownChange) {
      onPostCountdownChange(isPostCountdown);
    }
  }, [isPostCountdown, onPostCountdownChange]);

  const slotClasses = useMemo(() => {
    return Array.isArray(slotsCfg.classes) && slotsCfg.classes.length > 0
      ? slotsCfg.classes
      : DEFAULT_ENROLLMENT_SLOTS_CONFIG.classes;
  }, [slotsCfg.classes]);

  useEffect(() => {
    if (!slotClasses.some((c) => c.id === selectedSlotId)) {
      const defaultTarget =
        slotClasses.find((c) => c.isDefaultTarget) || slotClasses[0];
      if (defaultTarget) setSelectedSlotId(defaultTarget.id);
    }
  }, [slotClasses, selectedSlotId]);

  const focusedSlot = useMemo(() => {
    return (
      slotClasses.find((c) => c.id === selectedSlotId) ||
      slotClasses.find((c) => c.isDefaultTarget) ||
      slotClasses[0] || {
        id: "default_slot",
        name: "Lớp Khai Giảng Tháng 01/2027",
        schedule: "2 buổi/tuần • 120 phút/buổi",
        maxSlots: 10,
        remainingSlots: 7,
      }
    );
  }, [slotClasses, selectedSlotId]);

  const totalRemainingSlots = useMemo(
    () => slotClasses.reduce((acc, c) => acc + (Number(c.remainingSlots) || 0), 0),
    [slotClasses]
  );
  const totalMaxSlots = useMemo(
    () => slotClasses.reduce((acc, c) => acc + (Number(c.maxSlots) || 10), 0),
    [slotClasses]
  );

  const activePackages = useMemo(
    () => getActiveTuitionPackages(isPostCountdown),
    [isPostCountdown]
  );

  const filteredPackages =
    activeFilter === "all"
      ? activePackages
      : activePackages.filter((p) => p.type === activeFilter);

  const handleSelectPackage = (pkg, discPct, finalFeeText, customClassNote = "") => {
    const sguLabel = isSGU ? "Sinh viên SGU" : "Học viên thường";
    const groupOption = GROUP_OPTIONS.find((g) => g.value === groupBonus);
    const groupLabel = groupOption ? groupOption.label : "Cá nhân (+0%)";
    const feePeriodTag = isPostCountdown
      ? "Biểu phí từ 01/01/2027 (PA1)"
      : "Biểu phí ưu đãi trước 01/01/2027";
    const slotSuffix = customClassNote ? ` • ${customClassNote}` : "";
    const selectionSummary = `[${feePeriodTag}] Đối tượng: ${sguLabel} • Hình thức: ${groupLabel} • Mức giảm áp dụng: ${discPct}% • Học phí: ${finalFeeText}${slotSuffix}`;

    if (onSelectCourseForBooking) {
      onSelectCourseForBooking(pkg.programName, selectionSummary);
    }
  };

  const handleQuickReserveSlot = (slotItem) => {
    const matchedPkg =
      activePackages.find((p) => p.id === slotItem.courseTag) ||
      (slotItem.name?.toLowerCase().includes("650")
        ? activePackages.find((p) => p.id === "target650")
        : slotItem.name?.toLowerCase().includes("550")
        ? activePackages.find((p) => p.id === "target550")
        : activePackages[0]);

    const sguBonus = isSGU ? 0.10 : 0;
    const rawTotalDisc = matchedPkg.comboDisc + sguBonus + groupBonus;
    const cap = isSGU ? matchedPkg.maxCapSgu : matchedPkg.maxCapReg;
    const appliedDisc = Math.min(rawTotalDisc, cap);
    const discPct = Math.round(appliedDisc * 100);
    const finalFee = Math.round(matchedPkg.baseFee * (1 - appliedDisc));

    handleSelectPackage(
      matchedPkg,
      discPct,
      formatVND(finalFee),
      `Đăng ký giữ chỗ: ${slotItem.name} (${slotItem.schedule}) — Còn ${slotItem.remainingSlots}/${slotItem.maxSlots} suất`
    );
  };

  const campaignTitle =
    slotsCfg.campaignTitle || "Đếm suất trống của lớp khai giảng tháng 01/2027";
  const intakeMonth = slotsCfg.intakeMonth || "01/2027";

  return (
    <div className="space-y-6">
      <style>{`
        #toeic-pricing-widget.tpw-wrapper {
          --tpw-primary: #1e3a8a;
          --tpw-primary-light: #eff6ff;
          --tpw-accent: #059669;
          --tpw-accent-light: #ecfdf5;
          --tpw-sgu: #b45309;
          --tpw-sgu-bg: #fffbeb;
          --tpw-sgu-border: #f59e0b;
          --tpw-text: #0f172a;
          --tpw-muted: #475569;
          --tpw-border: #e2e8f0;
          --tpw-bg: #f8fafc;
          color-scheme: light;
          font-family: "Roboto", -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif;
          color: var(--tpw-text);
          background: var(--tpw-bg);
          padding: 32px 20px;
          border-radius: 16px;
          border: 1px solid var(--tpw-border);
          box-sizing: border-box;
          max-width: 1140px;
          margin: 0 auto;
        }
        #toeic-pricing-widget.tpw-wrapper *,
        #toeic-pricing-widget.tpw-wrapper *::before,
        #toeic-pricing-widget.tpw-wrapper *::after {
          box-sizing: border-box;
          font-family: "Roboto", -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif;
        }
        #toeic-pricing-widget .tpw-header {
          text-align: center;
          margin-bottom: 24px;
        }
        #toeic-pricing-widget .tpw-badge-top {
          display: inline-block;
          background: var(--tpw-primary-light);
          color: var(--tpw-primary);
          font-weight: 700;
          font-size: 13px;
          padding: 6px 14px;
          border-radius: 999px;
          margin-bottom: 10px;
        }
        #toeic-pricing-widget .tpw-title {
          font-size: 26px;
          font-weight: 900;
          margin: 0 0 8px;
          color: var(--tpw-text) !important;
          line-height: 1.3;
        }
        #toeic-pricing-widget .tpw-subtitle {
          font-size: 15px;
          color: var(--tpw-muted);
          margin: 0;
        }

        /* Khu vực Bộ lọc tương tác */
        #toeic-pricing-widget .tpw-controls {
          background: #ffffff;
          border: 1px solid var(--tpw-border);
          border-radius: 14px;
          padding: 18px;
          margin-bottom: 24px;
          box-shadow: 0 2px 8px rgba(15, 23, 42, 0.04);
          display: flex;
          flex-direction: column;
          gap: 16px;
        }
        #toeic-pricing-widget .tpw-control-row {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
        }

        /* Nút tích chọn SGU */
        #toeic-pricing-widget .tpw-sgu-box {
          display: flex;
          align-items: center;
          gap: 12px;
          background: var(--tpw-sgu-bg);
          border: 1.5px solid var(--tpw-sgu-border);
          padding: 12px 16px;
          border-radius: 10px;
          cursor: pointer;
          user-select: none;
          transition: all 0.2s ease;
          flex: 1 1 320px;
        }
        #toeic-pricing-widget .tpw-sgu-box:hover {
          background: #fef3c7;
        }
        #toeic-pricing-widget .tpw-sgu-box input[type="checkbox"] {
          width: 20px;
          height: 20px;
          accent-color: var(--tpw-sgu);
          cursor: pointer;
          flex-shrink: 0;
        }
        #toeic-pricing-widget .tpw-sgu-text strong {
          display: block;
          font-size: 15px;
          color: #92400e;
        }
        #toeic-pricing-widget .tpw-sgu-text span {
          font-size: 13px;
          color: #b45309;
        }

        /* Bộ chọn Nhóm / Giới thiệu */
        #toeic-pricing-widget .tpw-group-selector {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          flex: 1 1 360px;
          justify-content: flex-end;
        }
        #toeic-pricing-widget .tpw-group-btn {
          border: 1px solid var(--tpw-border);
          background: #ffffff;
          color: var(--tpw-muted);
          padding: 9px 13px;
          border-radius: 8px;
          font-size: 13px;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.15s ease;
        }
        #toeic-pricing-widget .tpw-group-btn:hover {
          border-color: var(--tpw-primary);
          color: var(--tpw-primary);
        }
        #toeic-pricing-widget .tpw-group-btn.active {
          background: var(--tpw-primary);
          border-color: var(--tpw-primary);
          color: #ffffff;
        }

        /* Tabs lọc Khóa lẻ / Combo */
        #toeic-pricing-widget .tpw-tabs {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          border-top: 1px solid var(--tpw-border);
          padding-top: 14px;
        }
        #toeic-pricing-widget .tpw-tab {
          border: 1px solid var(--tpw-border);
          background: var(--tpw-bg);
          color: var(--tpw-text);
          padding: 8px 16px;
          border-radius: 999px;
          font-size: 14px;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.15s ease;
        }
        #toeic-pricing-widget .tpw-tab.active {
          background: var(--tpw-text);
          border-color: var(--tpw-text);
          color: #ffffff;
        }

        /* Lưới thẻ học phí */
        #toeic-pricing-widget .tpw-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(310px, 1fr));
          gap: 20px;
          margin-bottom: 28px;
        }
        #toeic-pricing-widget .tpw-card {
          background: #ffffff;
          border: 1.5px solid var(--tpw-border);
          border-radius: 14px;
          padding: 22px;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          position: relative;
          transition: transform 0.2s ease, box-shadow 0.2s ease;
        }
        #toeic-pricing-widget .tpw-card:hover {
          transform: translateY(-3px);
          box-shadow: 0 10px 24px rgba(15, 23, 42, 0.08);
        }
        #toeic-pricing-widget .tpw-card.featured {
          border-color: var(--tpw-primary);
          box-shadow: 0 6px 20px rgba(30, 58, 138, 0.1);
        }
        #toeic-pricing-widget .tpw-card-top {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 8px;
          margin-bottom: 10px;
        }
        #toeic-pricing-widget .tpw-cat-tag {
          font-size: 12px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.4px;
          padding: 4px 10px;
          border-radius: 6px;
          background: var(--tpw-primary-light);
          color: var(--tpw-primary);
        }
        #toeic-pricing-widget .tpw-card.featured .tpw-cat-tag {
          background: var(--tpw-primary);
          color: #ffffff;
        }
        #toeic-pricing-widget .tpw-disc-badge {
          font-size: 12px;
          font-weight: 700;
          padding: 4px 10px;
          border-radius: 6px;
          background: #fee2e2;
          color: #b91c1c;
        }
        #toeic-pricing-widget .tpw-course-name {
          font-size: 19px;
          font-weight: 900;
          margin: 0 0 4px;
          color: var(--tpw-text) !important;
        }
        #toeic-pricing-widget .tpw-course-meta {
          font-size: 13.5px;
          color: var(--tpw-muted);
          margin: 0 0 16px;
        }

        /* Khu vực hiển thị giá */
        #toeic-pricing-widget .tpw-price-box {
          background: var(--tpw-bg);
          border-radius: 10px;
          padding: 14px;
          margin-bottom: 14px;
        }
        #toeic-pricing-widget .tpw-old-price {
          font-size: 13.5px;
          color: #64748b;
          margin-bottom: 2px;
          min-height: 18px;
        }
        #toeic-pricing-widget .tpw-old-price.has-discount {
          color: #94a3b8;
          text-decoration: line-through;
        }
        #toeic-pricing-widget .tpw-final-price {
          font-size: 28px;
          font-weight: 900;
          color: var(--tpw-primary);
          line-height: 1.2;
          font-variant-numeric: tabular-nums;
        }
        #toeic-pricing-widget .tpw-unit-rate {
          font-size: 13px;
          font-weight: 700;
          color: var(--tpw-muted);
          margin-top: 4px;
          font-variant-numeric: tabular-nums;
        }
        #toeic-pricing-widget .tpw-cap-note {
          font-size: 11.5px;
          color: var(--tpw-sgu);
          font-weight: 700;
          margin-top: 4px;
        }

        /* Thông tin chi tiết & Thưởng IIG */
        #toeic-pricing-widget .tpw-details {
          list-style: none;
          padding: 0;
          margin: 0 0 18px;
          display: flex;
          flex-direction: column;
          gap: 8px;
          font-size: 13.5px;
        }
        #toeic-pricing-widget .tpw-details li {
          display: flex;
          align-items: flex-start;
          gap: 8px;
          color: var(--tpw-text);
          line-height: 1.45;
        }
        #toeic-pricing-widget .tpw-reward-highlight {
          background: var(--tpw-accent-light);
          border: 1px dashed var(--tpw-accent);
          border-radius: 8px;
          padding: 10px 12px;
          margin-bottom: 16px;
          font-size: 13px;
          color: #065f46;
          line-height: 1.45;
        }
        #toeic-pricing-widget .tpw-reward-highlight strong {
          color: #047857;
          font-size: 14px;
        }
        #toeic-pricing-widget .tpw-neutral-note {
          background: #f1f5f9;
          border-radius: 8px;
          padding: 10px 12px;
          margin-bottom: 16px;
          font-size: 13px;
          color: var(--tpw-muted);
          line-height: 1.45;
        }

        #toeic-pricing-widget .tpw-cta-btn {
          width: 100%;
          padding: 12px 16px;
          border: none;
          border-radius: 10px;
          background: var(--tpw-primary);
          color: #ffffff;
          font-size: 15px;
          font-weight: 700;
          cursor: pointer;
          transition: background 0.15s ease;
        }
        #toeic-pricing-widget .tpw-cta-btn:hover {
          background: #172554;
        }

        /* Khối lưu ý cuối bảng */
        #toeic-pricing-widget .tpw-notes {
          background: #ffffff;
          border: 1px solid var(--tpw-border);
          border-radius: 12px;
          padding: 18px 20px;
          font-size: 13.5px;
          color: var(--tpw-muted);
          line-height: 1.6;
        }
        #toeic-pricing-widget .tpw-notes h4 {
          margin: 0 0 10px;
          font-size: 15px;
          font-weight: 700;
          color: var(--tpw-text) !important;
        }
        #toeic-pricing-widget .tpw-notes ul {
          margin: 0;
          padding-left: 18px;
          display: flex;
          flex-direction: column;
          gap: 6px;
          list-style-type: disc;
        }
        #toeic-pricing-widget .tpw-notes strong {
          color: var(--tpw-text);
        }
        #toeic-pricing-widget .tpw-notes code {
          background: #f1f5f9;
          padding: 1px 6px;
          border-radius: 4px;
          font-weight: 700;
          color: var(--tpw-primary);
        }

        @media (max-width: 640px) {
          #toeic-pricing-widget .tpw-title { font-size: 22px; }
          #toeic-pricing-widget .tpw-group-selector { justify-content: flex-start; }
          #toeic-pricing-widget .tpw-group-btn { flex: 1 1 auto; text-align: center; }
        }
      `}</style>

      {/* =====================================================================
          THANH XEM THỬ CHỈ DÀNH CHO MÔI TRƯỜNG LOCAL / ADMIN (ẨN 100% VỚI KHÁCH TRÊN PROD)
      ===================================================================== */}
      {(isLocalEnv || isStaff) && (
        <div className="max-w-[1140px] mx-auto bg-amber-50 border-2 border-amber-400 rounded-2xl p-3.5 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5 text-amber-950">
            <span className="px-2 py-0.5 rounded-md bg-black text-white font-black uppercase text-[10px] tracking-wider shrink-0">
              Admin / Local Preview
            </span>
            <span className="font-bold">
              Xem trước kịch bản chuyển đổi trước &amp; sau khi Countdown kết thúc (00:00 01/01/2027):
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPreviewOverride("post")}
              className={`px-3 py-1.5 rounded-xl font-bold transition cursor-pointer ${
                isPostCountdown && previewOverride === "post"
                  ? "bg-black text-white shadow-xs"
                  : "bg-white text-neutral-800 border border-amber-300 hover:bg-amber-100"
              }`}
            >
              Sau Countdown (Giá PA1 + Đếm suất T01/2027)
            </button>
            <button
              type="button"
              onClick={() => setPreviewOverride("pre")}
              className={`px-3 py-1.5 rounded-xl font-bold transition cursor-pointer ${
                !isPostCountdown && previewOverride === "pre"
                  ? "bg-black text-white shadow-xs"
                  : "bg-white text-neutral-800 border border-amber-300 hover:bg-amber-100"
              }`}
            >
              Trước 01/01/2027 (Countdown + Giá cũ)
            </button>
            <button
              type="button"
              onClick={() => setPreviewOverride("system")}
              className={`px-3 py-1.5 rounded-xl font-bold transition cursor-pointer ${
                previewOverride === "system"
                  ? "bg-amber-700 text-white shadow-xs"
                  : "bg-white text-neutral-700 border border-amber-300 hover:bg-amber-100"
              }`}
              title="Hiển thị đúng theo chế độ Admin đang lưu trên hệ thống"
            >
              Theo cấu hình Admin (
              {slotsCfg.transitionMode === "post_countdown"
                ? "Kích hoạt ngay"
                : slotsCfg.transitionMode === "pre_countdown"
                ? "Giữ Countdown"
                : "Tự động 01/01/2027"}
              )
            </button>
          </div>
        </div>
      )}

      {/* =====================================================================
          0. TRƯỚC 01/01/2027: ĐỒNG HỒ ĐẾM NGƯỢC ĐẾN 00:00 NGÀY 01.01.2027
             SAU KHI COUNTDOWN KẾT THÚC: ĐẾM SUẤT TRỐNG LỚP KHAI GIẢNG THÁNG 01/2027 (CÒN X/10 SUẤT)
      ===================================================================== */}
      {!isPostCountdown ? (
        <div className="max-w-[1140px] mx-auto bg-black text-white rounded-2xl p-6 sm:p-8 border-2 border-black shadow-2xl">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-7 space-y-2.5 text-left">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white text-black text-[11px] font-black uppercase tracking-wider">
                <span className="w-2 h-2 rounded-full bg-rose-600 animate-ping" />
                <span>Biểu Phí Ưu Đãi Áp Dụng Tới 00h00 Ngày 01.01.2027</span>
              </div>
              <h3 className="text-xl sm:text-2xl font-bold text-white leading-tight">
                Ưu Đãi Học Phí Khóa Khai Trương &amp; Thưởng Nóng 500.000đ Đạt Target IIG
              </h3>
              <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed">
                Đơn giá gốc chỉ từ <strong className="font-mono num-amber">80.000đ – 120.000đ/buổi</strong>. Cộng dồn ưu đãi tự động lên tới{" "}
                <strong className="font-mono num-emerald">20% – 25%</strong> và nhận hoàn nóng{" "}
                <strong className="font-mono num-emerald">500.000đ</strong> tiền mặt khi thi đạt mục tiêu tại IIG Vietnam.
              </p>
            </div>

            {/* Real-Time Countdown Boxes */}
            <div className="lg:col-span-5 flex flex-col items-center lg:items-end justify-center space-y-2">
              <span className="text-[11px] font-mono uppercase tracking-widest text-neutral-300 font-bold">
                ⏳ Thời gian còn lại áp dụng biểu phí này:
              </span>
              <div className="grid grid-cols-4 gap-2 sm:gap-3 w-full max-w-sm">
                <div className="p-3 rounded-2xl bg-neutral-900 border border-neutral-700 text-center">
                  <div className="text-2xl sm:text-3xl font-mono font-black num-amber">
                    {String(timeLeft.days).padStart(2, "0")}
                  </div>
                  <span className="text-[10px] font-bold uppercase text-neutral-400">
                    Ngày
                  </span>
                </div>
                <div className="p-3 rounded-2xl bg-neutral-900 border border-neutral-700 text-center">
                  <div className="text-2xl sm:text-3xl font-mono font-black num-emerald">
                    {String(timeLeft.hours).padStart(2, "0")}
                  </div>
                  <span className="text-[10px] font-bold uppercase text-neutral-400">
                    Giờ
                  </span>
                </div>
                <div className="p-3 rounded-2xl bg-neutral-900 border border-neutral-700 text-center">
                  <div className="text-2xl sm:text-3xl font-mono font-black num-blue">
                    {String(timeLeft.minutes).padStart(2, "0")}
                  </div>
                  <span className="text-[10px] font-bold uppercase text-neutral-400">
                    Phút
                  </span>
                </div>
                <div className="p-3 rounded-2xl bg-neutral-900 border border-neutral-700 text-center">
                  <div className="text-2xl sm:text-3xl font-mono font-black num-rose">
                    {String(timeLeft.seconds).padStart(2, "0")}
                  </div>
                  <span className="text-[10px] font-bold uppercase text-neutral-400">
                    Giây
                  </span>
                </div>
              </div>
              <span className="text-[11px] font-mono text-neutral-400">
                Hạn chót: <strong className="num-amber">00:00:00 — 01/01/2027</strong>
              </span>
            </div>
          </div>
        </div>
      ) : (
        <div
          id="enrollment-slot-counter-banner"
          className="max-w-[1140px] mx-auto bg-black text-white rounded-2xl p-6 sm:p-8 border-2 border-black shadow-2xl"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            {/* Cột trái: Tiêu đề chuẩn "Đếm suất trống của lớp khai giảng tháng 01/2027 (Còn X/10 suất)" */}
            <div className="lg:col-span-6 space-y-3.5 text-left">
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white text-black text-[11px] font-black uppercase tracking-wider">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      focusedSlot.remainingSlots > 0
                        ? "bg-emerald-600 animate-ping"
                        : "bg-rose-600"
                    }`}
                  />
                  <span>
                    Tuyển Sinh Tháng {intakeMonth} • Đang Mở{" "}
                    <span className="num-blue">{slotClasses.length}</span> Lớp
                  </span>
                </div>
                {slotClasses.length > 1 && (
                  <span className="px-2.5 py-1 rounded-full bg-neutral-900 border border-neutral-700 text-[11px] font-bold text-neutral-300">
                    Tổng còn{" "}
                    <strong className="num-emerald font-black">
                      {totalRemainingSlots}/{totalMaxSlots}
                    </strong>{" "}
                    suất
                  </span>
                )}
              </div>

              <h3 className="text-xl sm:text-2xl font-black text-white leading-snug">
                {campaignTitle}{" "}
                <span
                  className={`inline-block font-mono ${
                    focusedSlot.remainingSlots === 0
                      ? "num-rose"
                      : focusedSlot.remainingSlots <= 3
                      ? "num-amber"
                      : "num-emerald"
                  }`}
                >
                  (Còn {focusedSlot.remainingSlots}/{focusedSlot.maxSlots} suất)
                </span>
              </h3>

              <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed">
                Biểu phí chính thức từ <strong className="text-white">01/01/2027</strong> — Đơn giá gốc từ{" "}
                <strong className="font-mono num-amber">90.000đ – 130.000đ/buổi</strong> (120 phút). Giữ nguyên toàn bộ ưu đãi cộng dồn tới{" "}
                <strong className="font-mono num-emerald">20% – 25%</strong> và hoàn nóng{" "}
                <strong className="font-mono num-emerald">500.000đ</strong> tiền mặt khi đạt Target IIG.
              </p>

              {/* Thanh mô phỏng trực quan từng ghế/suất của lớp đang chọn */}
              <div className="p-3.5 rounded-xl bg-neutral-900/90 border border-neutral-800 space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-white truncate">
                    📌 {focusedSlot.name}
                  </span>
                  <span className="text-[11px] text-neutral-400 shrink-0">
                    {focusedSlot.schedule}
                  </span>
                </div>

                <div
                  className="grid gap-1.5"
                  style={{
                    gridTemplateColumns: `repeat(${Math.min(
                      Math.max(Number(focusedSlot.maxSlots) || 10, 1),
                      15
                    )}, minmax(0, 1fr))`,
                  }}
                >
                  {Array.from({
                    length: Math.min(Math.max(Number(focusedSlot.maxSlots) || 10, 1), 15),
                  }).map((_, idx) => {
                    const maxDisplay = Math.min(
                      Math.max(Number(focusedSlot.maxSlots) || 10, 1),
                      15
                    );
                    const occupiedCount = Math.max(
                      0,
                      Math.round(
                        ((focusedSlot.maxSlots - focusedSlot.remainingSlots) /
                          focusedSlot.maxSlots) *
                          maxDisplay
                      )
                    );
                    const isOccupied = idx < occupiedCount;
                    return (
                      <div
                        key={idx}
                        title={isOccupied ? "Đã có học viên giữ suất" : "Suất còn trống"}
                        className={`h-2.5 rounded-sm transition-all ${
                          isOccupied
                            ? "bg-neutral-700 border border-neutral-600"
                            : focusedSlot.remainingSlots <= 3
                            ? "bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.45)]"
                            : "bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.45)]"
                        }`}
                      />
                    );
                  })}
                </div>

                <div className="flex items-center justify-between text-[11px] text-neutral-400 pt-0.5">
                  <span>
                    Đã đăng ký:{" "}
                    <strong className="text-white">
                      {Math.max(0, focusedSlot.maxSlots - focusedSlot.remainingSlots)}/
                      {focusedSlot.maxSlots} HV
                    </strong>
                  </span>
                  <span>
                    Trạng thái:{" "}
                    {focusedSlot.remainingSlots === 0 ? (
                      <strong className="num-rose">Đã đủ sĩ số</strong>
                    ) : focusedSlot.remainingSlots <= 3 ? (
                      <strong className="num-amber">Sắp kín lớp — Ưu tiên giữ chỗ</strong>
                    ) : (
                      <strong className="num-emerald">Đang nhận ghi danh</strong>
                    )}
                  </span>
                </div>
              </div>
            </div>

            {/* Cột phải: Bảng đếm suất trống theo số lượng lớp Admin chỉ định */}
            <div className="lg:col-span-6 space-y-2.5">
              <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-wider text-neutral-300 font-bold">
                <span>
                  🎯 Danh sách lớp khai giảng tháng {intakeMonth} ({slotClasses.length} lớp):
                </span>
                <span className="text-neutral-400">Tối đa {slotsCfg.defaultMaxSlots || 10} HV/lớp</span>
              </div>

              {slotClasses.length === 1 ? (
                <div className="p-5 rounded-2xl bg-neutral-900 border-2 border-white/90 space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="text-xs font-bold uppercase tracking-wider text-neutral-400 block">
                        {focusedSlot.schedule}
                      </span>
                      <h4 className="text-lg font-black text-white mt-0.5">
                        {focusedSlot.name}
                      </h4>
                    </div>
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-black uppercase ${
                        focusedSlot.remainingSlots === 0
                          ? "bg-rose-950 text-rose-300 border border-rose-700"
                          : focusedSlot.remainingSlots <= 3
                          ? "bg-amber-950 text-amber-300 border border-amber-600"
                          : "bg-emerald-950 text-emerald-300 border border-emerald-600"
                      }`}
                    >
                      {focusedSlot.remainingSlots === 0
                        ? "Hết suất"
                        : `Còn ${focusedSlot.remainingSlots}/${focusedSlot.maxSlots} suất`}
                    </span>
                  </div>

                  <div className="flex items-baseline justify-between bg-black/60 p-4 rounded-xl border border-neutral-800">
                    <span className="text-xs font-bold uppercase text-neutral-300">
                      Số suất trống hiện tại:
                    </span>
                    <div className="text-2xl sm:text-3xl font-mono font-black">
                      <span
                        className={
                          focusedSlot.remainingSlots === 0
                            ? "num-rose"
                            : focusedSlot.remainingSlots <= 3
                            ? "num-amber"
                            : "num-emerald"
                        }
                      >
                        Còn {focusedSlot.remainingSlots}/{focusedSlot.maxSlots} suất
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={focusedSlot.remainingSlots === 0}
                    onClick={() => handleQuickReserveSlot(focusedSlot)}
                    className="w-full py-3 rounded-xl bg-white hover:bg-neutral-200 disabled:bg-neutral-800 disabled:text-neutral-500 text-black font-black text-xs uppercase tracking-wider transition cursor-pointer"
                  >
                    {focusedSlot.remainingSlots === 0
                      ? "Lớp Đã Đủ 10/10 Học Viên"
                      : "Đăng Ký Giữ Suất Lớp Này Ngay →"}
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[290px] overflow-y-auto pr-0.5">
                  {slotClasses.map((cls) => {
                    const isSelected = cls.id === focusedSlot.id;
                    const isFull = cls.remainingSlots <= 0;
                    const isLow = cls.remainingSlots > 0 && cls.remainingSlots <= 3;
                    const occupiedPct = Math.min(
                      100,
                      Math.max(
                        0,
                        Math.round(((cls.maxSlots - cls.remainingSlots) / cls.maxSlots) * 100)
                      )
                    );

                    return (
                      <div
                        key={cls.id}
                        onClick={() => setSelectedSlotId(cls.id)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            setSelectedSlotId(cls.id);
                          }
                        }}
                        className={`p-3.5 rounded-xl border text-left transition cursor-pointer flex flex-col justify-between gap-2.5 ${
                          isSelected
                            ? "bg-neutral-900 border-white shadow-md"
                            : "bg-neutral-950/90 border-neutral-800 hover:border-neutral-600"
                        }`}
                      >
                        <div className="space-y-1">
                          <div className="flex items-center justify-between gap-1.5">
                            <span
                              className={`text-xs font-mono font-black px-2 py-0.5 rounded-md border ${
                                isFull
                                  ? "bg-rose-950/80 border-rose-700 num-rose"
                                  : isLow
                                  ? "bg-amber-950/80 border-amber-600 num-amber"
                                  : "bg-emerald-950/80 border-emerald-700 num-emerald"
                              }`}
                            >
                              Còn {cls.remainingSlots}/{cls.maxSlots} suất
                            </span>
                            {isLow && (
                              <span className="text-[10px] font-bold text-amber-300 uppercase">
                                Sắp hết
                              </span>
                            )}
                            {isFull && (
                              <span className="text-[10px] font-bold text-rose-400 uppercase">
                                Đủ lớp
                              </span>
                            )}
                          </div>
                          <div className="font-bold text-xs sm:text-[13px] text-white leading-snug line-clamp-1 pt-0.5">
                            {cls.name}
                          </div>
                          <div className="text-[11px] text-neutral-400 truncate">
                            {cls.schedule}
                          </div>
                        </div>

                        <div className="space-y-2">
                          <div className="w-full h-1.5 bg-neutral-800 rounded-full overflow-hidden">
                            <div
                              className={`h-full transition-all duration-300 ${
                                isFull
                                  ? "bg-rose-500"
                                  : isLow
                                  ? "bg-amber-400"
                                  : "bg-emerald-400"
                              }`}
                              style={{ width: `${occupiedPct}%` }}
                            />
                          </div>
                          <button
                            type="button"
                            disabled={isFull}
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedSlotId(cls.id);
                              handleQuickReserveSlot(cls);
                            }}
                            className={`w-full py-1.5 rounded-lg text-[11px] font-black uppercase tracking-wide transition cursor-pointer ${
                              isFull
                                ? "bg-neutral-800 text-neutral-500 cursor-not-allowed"
                                : isSelected
                                ? "bg-white text-black hover:bg-neutral-200"
                                : "bg-neutral-800 text-white hover:bg-white hover:text-black"
                            }`}
                          >
                            {isFull ? "Đã đủ 10/10 suất" : "Giữ suất lớp này →"}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          1. PHẦN LỊCH HỌC CÁC LỚP (GIỮ NGUYÊN THEO YÊU CẦU)
      ===================================================================== */}
      <div className="max-w-[1140px] mx-auto p-6 bg-white rounded-2xl border-2 border-black shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 pb-3">
          <div>
            <span className="text-[11px] uppercase tracking-wider font-extrabold text-neutral-600 block">
              Phương Án A • Cố Định Hàng Tuần
            </span>
            <h4 className="font-bold text-lg sm:text-xl text-black">
              📅 Lịch Học Các Lớp (<span className="font-mono num-blue">2h</span>/Buổi •{" "}
              <span className="font-mono num-emerald">2</span> Buổi/Tuần)
            </h4>
          </div>
          <span className="px-3 py-1 rounded-lg bg-black text-white font-mono text-xs font-black">
            4 Ca Học
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs sm:text-sm">
          <div className="p-4 rounded-xl bg-neutral-50 border border-neutral-300 space-y-2.5">
            <span className="px-2.5 py-0.5 rounded bg-black text-white font-bold text-[11px] uppercase inline-block">
              Lớp Trong Tuần
            </span>
            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between font-bold text-black">
                <span>• Thứ 3 – Thứ 5:</span>
                <span className="font-mono font-black num-blue">09h00 – 11h00</span>
              </div>
              <div className="flex items-center justify-between font-bold text-black">
                <span>• Thứ 4 – Thứ 6:</span>
                <span className="font-mono font-black num-blue">09h00 – 11h00</span>
              </div>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-neutral-50 border border-neutral-300 space-y-2.5">
            <span className="px-2.5 py-0.5 rounded bg-black text-white font-bold text-[11px] uppercase inline-block">
              Lớp Cuối Tuần
            </span>
            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between font-bold text-black">
                <span>• T7 – CN (Sáng):</span>
                <span className="font-mono font-black num-emerald">09h00 – 11h00</span>
              </div>
              <div className="flex items-center justify-between font-bold text-black">
                <span>• T7 – CN (Chiều):</span>
                <span className="font-mono font-black num-amber">15h00 – 17h00</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* =====================================================================
          2. BẢNG HỌC PHÍ TƯƠNG TÁC TOEIC (CÓ TÍCH SGU & BỘ LỌC COMBO)
      ===================================================================== */}
      <div id="toeic-pricing-widget" className="tpw-wrapper">
        {/* Tiêu đề */}
        <div className="tpw-header">
          <span className="tpw-badge-top">
            {isPostCountdown
              ? "BIỂU PHÍ ÁP DỤNG TỪ 01/01/2027 • SĨ SỐ TỐI ĐA 10 HV/LỚP"
              : "ƯU ĐÃI KHÓA KHAI TRƯƠNG • SĨ SỐ TỐI ĐA 10 HV/LỚP"}
          </span>
          <h2 className="tpw-title">Bảng Học Phí &amp; Lộ Trình Luyện Thi TOEIC</h2>
          <p className="tpw-subtitle">
            Học trực tiếp qua Google Meet (2 buổi/tuần • 120 phút/buổi) • Tích chọn ưu đãi bên dưới để xem học phí chính xác
          </p>
        </div>

        {/* Bộ điều khiển lọc tương tác */}
        <div className="tpw-controls">
          <div className="tpw-control-row">
            {/* Nút tích chọn Sinh viên SGU */}
            <label className="tpw-sgu-box" htmlFor="tpw-sgu-checkbox">
              <input
                type="checkbox"
                id="tpw-sgu-checkbox"
                checked={isSGU}
                onChange={(e) => setIsSGU(e.target.checked)}
              />
              <div className="tpw-sgu-text">
                <strong>🎓 Tôi là sinh viên ĐH Sài Gòn (SGU)</strong>
                <span>
                  Tự động giảm thêm 10% (Cộng dồn tối đa 20% khóa lẻ • 25% gói Combo)
                </span>
              </div>
            </label>

            {/* Bộ chọn hình thức đăng ký Nhóm / Giới thiệu */}
            <div className="tpw-group-selector" role="group" aria-label="Chọn ưu đãi nhóm">
              {GROUP_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  className={`tpw-group-btn ${groupBonus === opt.value ? "active" : ""}`}
                  onClick={() => setGroupBonus(opt.value)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Bộ lọc loại khóa: Tất cả / Khóa lẻ / Combo 2 / Combo 3 */}
          <div className="tpw-tabs" role="tablist">
            {FILTER_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activeFilter === tab.id}
                className={`tpw-tab ${activeFilter === tab.id ? "active" : ""}`}
                onClick={() => setActiveFilter(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Danh sách thẻ gói học */}
        <div id="tpw-cards-container" className="tpw-grid">
          {filteredPackages.map((pkg) => {
            const sguBonus = isSGU ? 0.10 : 0;
            const rawTotalDisc = pkg.comboDisc + sguBonus + groupBonus;
            const cap = isSGU ? pkg.maxCapSgu : pkg.maxCapReg;
            const appliedDisc = Math.min(rawTotalDisc, cap);
            const isCapped = rawTotalDisc > cap;

            const discPct = Math.round(appliedDisc * 100);
            const finalFee = Math.round(pkg.baseFee * (1 - appliedDisc));
            const perSession = Math.round(finalFee / pkg.sessions);

            const netAfterReward = finalFee - pkg.iigReward;
            const perSessionAfterReward = Math.round(netAfterReward / pkg.sessions);
            const finalFeeText = formatVND(finalFee);

            return (
              <div
                key={pkg.id}
                className={`tpw-card ${pkg.featured ? "featured" : ""}`}
              >
                <div>
                  <div className="tpw-card-top">
                    <span className="tpw-cat-tag">{pkg.category}</span>
                    {discPct > 0 && (
                      <span className="tpw-disc-badge">Giảm {discPct}%</span>
                    )}
                  </div>
                  <h3 className="tpw-course-name">{pkg.name}</h3>
                  <p className="tpw-course-meta">{pkg.meta}</p>

                  <div className="tpw-price-box">
                    <div
                      className={`tpw-old-price ${discPct > 0 ? "has-discount" : ""}`}
                    >
                      {discPct > 0
                        ? `Học phí gốc: ${formatVND(pkg.baseFee)}`
                        : `Học phí gốc niêm yết`}
                    </div>
                    <div className="tpw-final-price">{finalFeeText}</div>
                    <div className="tpw-unit-rate">
                      Trung bình: {formatVND(perSession)} / buổi 2 tiếng
                    </div>
                    {isCapped && (
                      <div className="tpw-cap-note">
                        * Đã áp dụng mức giảm kịch trần {Math.round(cap * 100)}%
                      </div>
                    )}
                  </div>

                  <ul className="tpw-details">
                    <li>
                      <span>✓</span>
                      <span>{pkg.note}</span>
                    </li>
                  </ul>
                </div>

                <div>
                  {pkg.iigReward > 0 ? (
                    <div className="tpw-reward-highlight">
                      🎁 Hoàn nóng <strong>{formatVND(pkg.iigReward)}</strong> khi đạt Target IIG
                      <br />
                      👉 Chi phí thực tế chỉ còn:{" "}
                      <strong>{formatVND(netAfterReward)}</strong> (~
                      {formatVND(perSessionAfterReward)}/buổi)
                    </div>
                  ) : (
                    <div className="tpw-neutral-note">
                      🎯 Cam kết đủ nền tảng 400+ để chuyển tiếp thẳng lên lớp Target 550
                    </div>
                  )}
                  <button
                    type="button"
                    className="tpw-cta-btn"
                    onClick={() =>
                      handleSelectPackage(pkg, discPct, finalFeeText)
                    }
                  >
                    Đăng ký &amp; Test đầu vào miễn phí
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Lưu ý quan trọng ngay dưới bảng giá */}
        <div className="tpw-notes">
          <h4>📌 Lưu ý về chính sách ưu đãi &amp; hoàn tiền đạt Target</h4>
          <ul>
            <li>
              <strong>Quy tắc cộng dồn ưu đãi:</strong> Các mức giảm (Combo + Sinh viên SGU + Nhóm/Giới thiệu) được cộng dồn tự động nhưng tổng mức giảm tối đa không vượt quá <strong>20%</strong> đối với Khóa lẻ, <strong>20%</strong> đối với Combo (HV thường) và <strong>25%</strong> đối với Combo (SV SGU có thẻ sinh viên hoặc email <code>@sgu.edu.vn</code>).
            </li>
            <li>
              <strong>Thưởng nóng 500.000đ tiền mặt đạt Target IIG:</strong> Áp dụng <strong>1 lần duy nhất</strong> khi học viên hoàn thành khóa cuối của lộ trình đã đăng ký (<strong>Target 550</strong> hoặc <strong>Target 650+</strong>), làm đủ tối thiểu 85% bài tập trên Google Forms và nộp phiếu điểm TOEIC chính thức của IIG trong vòng 60 ngày kèm phản hồi thực tế.
            </li>
            <li>
              <strong>Hình thức đóng học phí &amp; Lịch học:</strong> Đóng trọn gói 1 lần trước khai giảng (hoặc đặt cọc giữ suất lớp khai giảng tháng {intakeMonth}). Thời lượng 2 tiếng (120 phút)/buổi, lịch cố định 2 buổi/tuần.
            </li>
            <li>
              <strong>Đánh giá đầu vào miễn phí:</strong> Học viên được làm bài <em>Placement Test</em> tự động trước khi xếp lớp đúng trình độ.
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default TuitionConsultationSection;
