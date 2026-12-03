import React, { useState, useEffect } from "react";

// Target expiration: 00h00 ngày 01.01.2027 (GMT+7 Vietnam Time)
const EXPIRY_TIMESTAMP = new Date("2027-01-01T00:00:00+07:00").getTime();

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
    sessions: 44,
    comboDisc: 0.15,
    maxCapReg: 0.20,
    maxCapSgu: 0.25,
    iigReward: 500000,
    note: "Đồng hành xuyên suốt từ mất gốc đến khi cầm bằng 650+ IIG, ưu đãi sâu nhất hệ thống.",
  },
];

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

export const TuitionConsultationSection = ({ onSelectCourseForBooking }) => {
  const [isSGU, setIsSGU] = useState(false);
  const [groupBonus, setGroupBonus] = useState(0);
  const [activeFilter, setActiveFilter] = useState("all");
  const [timeLeft, setTimeLeft] = useState(() => {
    const diff = Math.max(0, EXPIRY_TIMESTAMP - Date.now());
    return {
      days: Math.floor(diff / (1000 * 60 * 60 * 24)),
      hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
      minutes: Math.floor((diff / 1000 / 60) % 60),
      seconds: Math.floor((diff / 1000) % 60),
      expired: diff <= 0,
    };
  });

  useEffect(() => {
    const timer = setInterval(() => {
      const diff = Math.max(0, EXPIRY_TIMESTAMP - Date.now());
      setTimeLeft({
        days: Math.floor(diff / (1000 * 60 * 60 * 24)),
        hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
        minutes: Math.floor((diff / 1000 / 60) % 60),
        seconds: Math.floor((diff / 1000) % 60),
        expired: diff <= 0,
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const filteredPackages =
    activeFilter === "all"
      ? TUITION_PACKAGES
      : TUITION_PACKAGES.filter((p) => p.type === activeFilter);

  const handleSelectPackage = (pkg, discPct, finalFeeText) => {
    const sguLabel = isSGU ? "Sinh viên SGU" : "Học viên thường";
    const groupOption = GROUP_OPTIONS.find((g) => g.value === groupBonus);
    const groupLabel = groupOption ? groupOption.label : "Cá nhân (+0%)";
    const selectionSummary = `Đối tượng: ${sguLabel} • Hình thức: ${groupLabel} • Mức giảm áp dụng: ${discPct}% • Học phí: ${finalFeeText}`;

    if (onSelectCourseForBooking) {
      onSelectCourseForBooking(pkg.programName, selectionSummary);
    }
  };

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
          0. ĐỒNG HỒ ĐẾM NGƯỢC ĐẾN 00:00 NGÀY 01.01.2027
      ===================================================================== */}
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
            ƯU ĐÃI KHÓA KHAI TRƯƠNG • SĨ SỐ TỐI ĐA 10 HV/LỚP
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
                        : "Học phí niêm yết"}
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
              <strong>Đánh giá đầu vào miễn phí:</strong> Học viên được làm bài <em>Placement Test</em> tự động trên Google Forms trước khi xếp lớp đúng trình độ.
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default TuitionConsultationSection;
