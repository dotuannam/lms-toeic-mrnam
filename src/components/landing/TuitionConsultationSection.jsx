import React, { useState, useEffect } from "react";

// Target expiration: 00h00 ngày 01.01.2027 (GMT+7 Vietnam Time)
const EXPIRY_TIMESTAMP = new Date("2027-01-01T00:00:00+07:00").getTime();

export const TUITION_PACKAGES = [
  {
    id: "foundation",
    order: "1",
    isCombo: false,
    name: "Foundation (Mất gốc)",
    programName: "Foundation (Mất gốc) - 16 buổi (2 tháng)",
    badge: "Khóa lẻ • Xây nền từ 0",
    sessions: "16 buổi (2 tháng)",
    hoursPerSession: "2h/buổi • 2 buổi/tuần",
    basePerSession: "80.000đ",
    baseTotal: "1.280.000đ",
    tier5: "1.216.000đ",
    tier5PerSession: "76k/b",
    tier10: "1.152.000đ",
    tier10PerSession: "72k/b",
    tier15: "1.088.000đ",
    tier15PerSession: "68k/b",
    tier20: "1.024.000đ",
    tier20PerSession: "64k/b",
    tier25: "960.000đ",
    tier25PerSession: "60k/b",
    tier25Note: "Tham chiếu (Khóa lẻ trần -20%)",
    iigReward: "0đ",
    netAfterIig: "960.000đ – 1.280.000đ",
    netPerSessionAfterIig: "60k – 80k/buổi",
    iigSubNote: "Khóa nền tảng (Thưởng IIG 0đ)",
  },
  {
    id: "target_550",
    order: "2",
    isCombo: false,
    name: "Target 550",
    programName: "TOEIC Target 550 - 16 buổi (2 tháng)",
    badge: "Khóa lẻ • Chuẩn đầu ra",
    sessions: "16 buổi (2 tháng)",
    hoursPerSession: "2h/buổi • 2 buổi/tuần",
    basePerSession: "100.000đ",
    baseTotal: "1.600.000đ",
    tier5: "1.520.000đ",
    tier5PerSession: "95k/b",
    tier10: "1.440.000đ",
    tier10PerSession: "90k/b",
    tier15: "1.360.000đ",
    tier15PerSession: "85k/b",
    tier20: "1.280.000đ",
    tier20PerSession: "80k/b",
    tier25: "1.200.000đ",
    tier25PerSession: "75k/b",
    tier25Note: "Trần khóa lẻ tối đa -20% (1.280.000đ)",
    iigReward: "500.000đ",
    netAfterIig: "700.000đ – 1.100.000đ",
    netPerSessionAfterIig: "43,8k – 68,8k/buổi",
    iigSubNote: "Đã trừ thưởng nóng 500k khi đạt mục tiêu tại IIG",
  },
  {
    id: "target_650",
    order: "3",
    isCombo: false,
    name: "Target 650+",
    programName: "TOEIC Target 650+ - 12 buổi (1,5 tháng)",
    badge: "Khóa lẻ • Bứt phá điểm cao",
    sessions: "12 buổi (1,5 tháng)",
    hoursPerSession: "2h/buổi • 2 buổi/tuần",
    basePerSession: "120.000đ",
    baseTotal: "1.440.000đ",
    tier5: "1.368.000đ",
    tier5PerSession: "114k/b",
    tier10: "1.296.000đ",
    tier10PerSession: "108k/b",
    tier15: "1.224.000đ",
    tier15PerSession: "102k/b",
    tier20: "1.152.000đ",
    tier20PerSession: "96k/b",
    tier25: "1.080.000đ",
    tier25PerSession: "90k/b",
    tier25Note: "Trần khóa lẻ tối đa -20% (1.152.000đ)",
    iigReward: "500.000đ",
    netAfterIig: "580.000đ – 940.000đ",
    netPerSessionAfterIig: "48,3k – 78,3k/buổi",
    iigSubNote: "Đã trừ thưởng nóng 500k khi đạt mục tiêu tại IIG",
  },
  {
    id: "combo_f_550",
    order: "4",
    isCombo: true,
    popular: true,
    name: "Combo Foundation + 550",
    programName: "Combo Foundation + Target 550 (32 buổi / 4 tháng)",
    badge: "Combo 2 khóa • Mặc định -10%",
    sessions: "32 buổi (4 tháng)",
    hoursPerSession: "2h/buổi • 2 buổi/tuần",
    basePerSession: "90.000đ (TB)",
    baseTotal: "2.880.000đ",
    tier5: "Mặc định -10%",
    tier5PerSession: "81k/b",
    tier10: "2.592.000đ",
    tier10PerSession: "81k/b",
    tier15: "2.448.000đ",
    tier15PerSession: "76,5k/b",
    tier20: "2.304.000đ",
    tier20PerSession: "72k/b",
    tier25: "2.160.000đ",
    tier25PerSession: "67,5k/b",
    tier25Note: "Mở trần -25% cho SV SGU",
    iigReward: "500.000đ",
    netAfterIig: "1.660.000đ – 2.092.000đ",
    netPerSessionAfterIig: "51,9k – 65,4k/buổi",
    iigSubNote: "Đã trừ thưởng nóng 500k khi đạt mục tiêu tại IIG",
  },
  {
    id: "combo_550_650",
    order: "5",
    isCombo: true,
    name: "Combo 550 + 650+",
    programName: "Combo Target 550 + 650+ (28 buổi / 3,5 tháng)",
    badge: "Combo 2 khóa • Mặc định -10%",
    sessions: "28 buổi (3,5 tháng)",
    hoursPerSession: "2h/buổi • 2 buổi/tuần",
    basePerSession: "108.571đ (TB)",
    baseTotal: "3.040.000đ",
    tier5: "Mặc định -10%",
    tier5PerSession: "97,7k/b",
    tier10: "2.736.000đ",
    tier10PerSession: "97,7k/b",
    tier15: "2.584.000đ",
    tier15PerSession: "92,3k/b",
    tier20: "2.432.000đ",
    tier20PerSession: "86,9k/b",
    tier25: "2.280.000đ",
    tier25PerSession: "81,4k/b",
    tier25Note: "Mở trần -25% cho SV SGU",
    iigReward: "500.000đ",
    netAfterIig: "1.780.000đ – 2.236.000đ",
    netPerSessionAfterIig: "63,6k – 79,9k/buổi",
    iigSubNote: "Đã trừ thưởng nóng 500k khi đạt mục tiêu tại IIG",
  },
  {
    id: "combo_full_3",
    order: "6",
    isCombo: true,
    bestValue: true,
    name: "Combo 3 khóa (0 → 650+)",
    programName: "Combo Toàn Diện 3 Khóa 0 -> 650+ (44 buổi / 5,5 tháng)",
    badge: "Combo 3 khóa • Mặc định -15%",
    sessions: "44 buổi (5,5 tháng)",
    hoursPerSession: "2h/buổi • 2 buổi/tuần",
    basePerSession: "98.182đ (TB)",
    baseTotal: "4.320.000đ",
    tier5: "Mặc định -15%",
    tier5PerSession: "83,5k/b",
    tier10: "Mặc định -15%",
    tier10PerSession: "83,5k/b",
    tier15: "3.672.000đ",
    tier15PerSession: "83,5k/b",
    tier20: "3.456.000đ",
    tier20PerSession: "78,5k/b",
    tier25: "3.240.000đ",
    tier25PerSession: "73,6k/b",
    tier25Note: "Mở trần -25% cho SV SGU",
    iigReward: "500.000đ",
    netAfterIig: "2.740.000đ – 3.172.000đ",
    netPerSessionAfterIig: "62,3k – 72,1k/buổi",
    iigSubNote: "Đã trừ thưởng nóng 500k khi đạt mục tiêu tại IIG",
  },
];

export const DISCOUNT_TIERS = [
  {
    id: "tier20",
    shortLabel: "Kịch trần HV thường (-20%)",
    desc: "Mức giảm tối đa cho học viên thường & tất cả các khóa lẻ (16b/12b)",
    badge: "-20%",
  },
  {
    id: "tier25",
    shortLabel: "Kịch trần SV SGU (-25% Combo)",
    desc: "Mức giảm tối đa 25% dành riêng cho Sinh viên ĐH Sài Gòn (SGU) khi đăng ký từ Combo 2 khóa trở lên",
    badge: "-25% SGU",
  },
  {
    id: "tier15",
    shortLabel: "Combo 3 / Cộng dồn (-15%)",
    desc: "Áp dụng mặc định khi đăng ký Combo 3 khóa hoặc cộng dồn ưu đãi",
    badge: "-15%",
  },
  {
    id: "tier10",
    shortLabel: "SV SGU / Combo 2 (-10%)",
    desc: "Ưu đãi 10% dành cho Sinh viên ĐH Sài Gòn (SGU) hoặc mặc định khi đăng ký Combo 2 khóa",
    badge: "-10%",
  },
  {
    id: "tier5",
    shortLabel: "Nhóm 2 / Giới thiệu (-5%)",
    desc: "Đăng ký nhóm từ 2 học viên hoặc được học viên cũ giới thiệu",
    badge: "-5%",
  },
  {
    id: "base",
    shortLabel: "Học phí gốc (0%)",
    desc: "Đơn giá gốc chưa áp dụng chương trình ưu đãi (80k – 120k/buổi)",
    badge: "0%",
  },
];

export const TuitionConsultationSection = ({ onSelectCourseForBooking }) => {
  const [selectedTier, setSelectedTier] = useState("tier20");
  const [viewMode, setViewMode] = useState("both"); // "cards" | "table" | "both"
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

  const getDisplayedTuitionForTier = (pkg, tierId) => {
    if (tierId === "base") {
      return {
        amount: pkg.baseTotal,
        perSession: `${pkg.basePerSession}/buổi`,
        note: "Học phí gốc (0%)",
      };
    }
    if (tierId === "tier5") {
      if (pkg.id === "combo_f_550" || pkg.id === "combo_550_650") {
        return {
          amount: pkg.tier10,
          perSession: pkg.tier10PerSession,
          note: "Combo 2 khóa mặc định giảm ngay -10%",
        };
      }
      if (pkg.id === "combo_full_3") {
        return {
          amount: pkg.tier15,
          perSession: pkg.tier15PerSession,
          note: "Combo 3 khóa mặc định giảm ngay -15%",
        };
      }
      return {
        amount: pkg.tier5,
        perSession: pkg.tier5PerSession,
        note: "Đã giảm 5% (Nhóm 2 / Giới thiệu)",
      };
    }
    if (tierId === "tier10") {
      if (pkg.id === "combo_full_3") {
        return {
          amount: pkg.tier15,
          perSession: pkg.tier15PerSession,
          note: "Combo 3 khóa mặc định giảm ngay -15%",
        };
      }
      return {
        amount: pkg.tier10,
        perSession: pkg.tier10PerSession,
        note: pkg.isCombo ? "Mặc định Combo 2 khóa (-10%)" : "Đã giảm 10% (Sinh viên SGU)",
      };
    }
    if (tierId === "tier15") {
      return {
        amount: pkg.tier15,
        perSession: pkg.tier15PerSession,
        note: pkg.id === "combo_full_3" ? "Mặc định Combo 3 khóa (-15%)" : "Đã giảm 15% (Cộng dồn ưu đãi)",
      };
    }
    if (tierId === "tier20") {
      return {
        amount: pkg.tier20,
        perSession: pkg.tier20PerSession,
        note: "Kịch trần HV thường (-20%)",
      };
    }
    // tier25
    if (!pkg.isCombo && (pkg.id === "target_550" || pkg.id === "target_650")) {
      return {
        amount: pkg.tier20,
        perSession: pkg.tier20PerSession,
        ref25: `${pkg.tier25} (${pkg.tier25PerSession})`,
        note: "Khóa lẻ áp dụng trần tối đa -20% (Mở trần -25% khi đăng ký Combo)",
      };
    }
    return {
      amount: pkg.tier25,
      perSession: pkg.tier25PerSession,
      note: pkg.isCombo ? "Kịch trần SV SGU (-25% Combo)" : "Mốc kịch trần SV SGU (-25%)",
    };
  };

  const singlePackages = TUITION_PACKAGES.filter((p) => !p.isCombo);
  const comboPackages = TUITION_PACKAGES.filter((p) => p.isCombo);

  const renderPackageCard = (pkg) => {
    const activeInfo = getDisplayedTuitionForTier(pkg, selectedTier);
    return (
      <div
        key={pkg.id}
        className={`bg-white rounded-3xl p-6 flex flex-col justify-between space-y-5 transition-all relative ${
          pkg.bestValue || pkg.popular
            ? "border-2 border-black shadow-xl ring-2 ring-black/10"
            : "border-2 border-neutral-300 hover:border-black shadow-xs"
        }`}
      >
        {(pkg.popular || pkg.bestValue) && (
          <span className="absolute -top-3.5 right-5 px-3 py-0.5 bg-black text-white text-[10px] font-heading font-black uppercase tracking-wider rounded-full shadow-sm">
            {pkg.bestValue ? "★ Tối ưu & Tiết kiệm nhất" : "🔥 Phổ biến nhất"}
          </span>
        )}

        <div className="space-y-4">
          {/* Header */}
          <div className="space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span className="px-2.5 py-0.5 rounded-md bg-neutral-100 border border-neutral-300 text-[10px] font-mono font-black uppercase text-black">
                {pkg.badge}
              </span>
              <span className="text-xs font-mono font-bold text-neutral-600">
                Gốc: <del className="num-rose">{pkg.baseTotal}</del>
              </span>
            </div>
            <h4 className="font-serif font-bold text-xl text-black pt-1">
              {pkg.order}. {pkg.name}
            </h4>
            <p className="text-xs font-bold text-neutral-700 flex items-center gap-2">
              <span>⏱️ <strong className="font-mono num-blue">{pkg.sessions}</strong></span>
              <span>•</span>
              <span>{pkg.hoursPerSession}</span>
            </p>
          </div>

          {/* Highlighted Selected Tier Price Box */}
          <div className="p-4 rounded-2xl bg-neutral-50 border-2 border-black space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-bold text-neutral-600">
              <span>{activeInfo.note}</span>
              <span className="px-2 py-0.5 rounded bg-black text-white font-mono text-[11px] font-black num-amber">
                {activeInfo.perSession}
              </span>
            </div>
            <div className="text-2xl sm:text-3xl font-heading font-black font-mono num-amber">
              {activeInfo.amount}
            </div>
            {activeInfo.ref25 && (
              <div className="text-[11px] text-neutral-600 font-medium pt-0.5 border-t border-neutral-200">
                Mốc bảng -25%: <span className="font-mono font-bold">{activeInfo.ref25}</span>{" "}
                <span className="italic">(Chỉ mở trần 25% khi đăng ký Combo)</span>
              </div>
            )}
          </div>

          {/* Quick summary of key discount milestones */}
          <div className="grid grid-cols-2 gap-2 text-[11px] pt-1">
            <div className="p-2.5 rounded-xl bg-neutral-50 border border-neutral-200">
              <span className="text-neutral-500 block font-medium">Kịch trần HV thường (-20%)</span>
              <span className="font-mono font-black text-xs num-blue">
                {pkg.tier20} ({pkg.tier20PerSession})
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-neutral-50 border border-neutral-200">
              <span className="text-neutral-500 block font-medium">
                {pkg.isCombo ? "Kịch trần SV SGU (-25%)" : "Mốc SV SGU (-10% / -20%)"}
              </span>
              <span className="font-mono font-black text-xs num-violet">
                {pkg.isCombo
                  ? `${pkg.tier25} (${pkg.tier25PerSession})`
                  : `${pkg.tier10} → ${pkg.tier20}`}
              </span>
            </div>
          </div>

          {/* Net Cost After 500k IIG Reward */}
          <div className="p-3.5 rounded-2xl bg-black text-white space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-heading font-bold uppercase tracking-wider text-neutral-300">
                🎁 Chi phí thực tế sau thưởng IIG {pkg.iigReward}
              </span>
            </div>
            <div className="text-base sm:text-lg font-mono font-black num-emerald">
              {pkg.netAfterIig}
            </div>
            <div className="flex items-center justify-between text-[11px] text-neutral-300">
              <span>Tương đương mỗi buổi (2h):</span>
              <strong className="font-mono font-black num-amber">
                {pkg.netPerSessionAfterIig}
              </strong>
            </div>
          </div>
        </div>

        {/* CTA Button */}
        <button
          type="button"
          onClick={() =>
            onSelectCourseForBooking && onSelectCourseForBooking(pkg.programName)
          }
          className="w-full py-3 bg-black hover:bg-neutral-800 text-white font-heading font-black text-xs uppercase tracking-wider rounded-xl transition cursor-pointer flex items-center justify-center gap-2 shadow-sm"
        >
          <span>Giữ Mức Phí Này & Tư Vấn Lộ Trình</span>
          <span>→</span>
        </button>
      </div>
    );
  };

  return (
    <div className="space-y-8">
      {/* =====================================================================
          1. COUNTDOWN BANNER TO 00:00 01.01.2027
      ===================================================================== */}
      <div className="bg-black text-white rounded-3xl p-6 sm:p-8 border-2 border-black shadow-2xl">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-7 space-y-2.5 text-left">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white text-black text-[11px] font-heading font-black uppercase tracking-wider">
              <span className="w-2 h-2 rounded-full bg-rose-600 animate-ping" />
              <span>Biểu Phí Ưu Đãi Áp Dụng Tới 00h00 Ngày 01.01.2027</span>
            </div>
            <h3 className="text-2xl sm:text-3xl font-serif font-bold text-white leading-tight">
              Bảng Báo Phí & Lộ Trình Học Tinh Gọn (2 Tiếng/Buổi • 2 Buổi/Tuần)
            </h3>
            <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed">
              Đơn giá gốc <strong className="font-mono num-amber">80.000đ – 100.000đ – 120.000đ/buổi</strong>. Nhờ giảm trực tiếp tổng học phí từng khóa, mức thực đóng sau ưu đãi rơi thẳng vào vùng{" "}
              <strong className="font-mono num-emerald">60.000đ – 86.857đ/buổi</strong> (và chỉ còn từ{" "}
              <strong className="font-mono num-amber">43.800đ/buổi</strong> sau khi nhận thưởng nóng{" "}
              <strong className="font-mono num-emerald">500.000đ</strong> thi đạt chứng chỉ IIG).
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
                <span className="text-[10px] font-heading font-bold uppercase text-neutral-400">
                  Ngày
                </span>
              </div>
              <div className="p-3 rounded-2xl bg-neutral-900 border border-neutral-700 text-center">
                <div className="text-2xl sm:text-3xl font-mono font-black num-emerald">
                  {String(timeLeft.hours).padStart(2, "0")}
                </div>
                <span className="text-[10px] font-heading font-bold uppercase text-neutral-400">
                  Giờ
                </span>
              </div>
              <div className="p-3 rounded-2xl bg-neutral-900 border border-neutral-700 text-center">
                <div className="text-2xl sm:text-3xl font-mono font-black num-blue">
                  {String(timeLeft.minutes).padStart(2, "0")}
                </div>
                <span className="text-[10px] font-heading font-bold uppercase text-neutral-400">
                  Phút
                </span>
              </div>
              <div className="p-3 rounded-2xl bg-neutral-900 border border-neutral-700 text-center">
                <div className="text-2xl sm:text-3xl font-mono font-black num-rose">
                  {String(timeLeft.seconds).padStart(2, "0")}
                </div>
                <span className="text-[10px] font-heading font-bold uppercase text-neutral-400">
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
          2. CLASS SCHEDULE & POLICY RULES (TINH GỌN, DỄ NHÌN)
      ===================================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Class Schedule Card */}
        <div className="lg:col-span-6 p-6 bg-white rounded-3xl border-2 border-black shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-neutral-200 pb-3">
            <div>
              <span className="text-[10px] font-mono uppercase tracking-wider font-extrabold text-neutral-600 block">
                Phương Án A • Cố Định Hàng Tuần
              </span>
              <h4 className="font-serif font-bold text-lg text-black">
                📅 Lịch Học Các Lớp (<span className="font-mono num-blue">2h</span>/Buổi • <span className="font-mono num-emerald">2</span> Buổi/Tuần)
              </h4>
            </div>
            <span className="px-2.5 py-1 rounded-lg bg-black text-white font-mono text-xs font-black">
              4 Ca Học
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-4 rounded-2xl bg-neutral-50 border border-neutral-300 space-y-2">
              <span className="px-2 py-0.5 rounded bg-black text-white font-heading font-bold text-[10px] uppercase">
                Lớp Trong Tuần
              </span>
              <div className="space-y-1.5 pt-1">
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

            <div className="p-4 rounded-2xl bg-neutral-50 border border-neutral-300 space-y-2">
              <span className="px-2 py-0.5 rounded bg-black text-white font-heading font-bold text-[10px] uppercase">
                Lớp Cuối Tuần
              </span>
              <div className="space-y-1.5 pt-1">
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

        {/* Important Cap Policy Note */}
        <div className="lg:col-span-6 p-6 bg-white rounded-3xl border-2 border-black shadow-xs flex flex-col justify-between space-y-3">
          <div className="space-y-2">
            <div className="flex items-center justify-between border-b border-neutral-200 pb-3">
              <h4 className="font-serif font-bold text-lg text-black">
                📌 Quy Định Cộng Dồn & Trần Ưu Đãi Học Phí
              </h4>
              <span className="px-2.5 py-1 rounded-lg bg-neutral-100 border border-neutral-300 font-mono text-xs font-black num-rose">
                Lưu ý quan trọng
              </span>
            </div>
            <ul className="space-y-2 text-xs text-neutral-800 leading-relaxed font-medium pt-1">
              <li className="flex items-start gap-2">
                <span className="font-mono font-black num-rose">1.</span>
                <span>
                  <strong>Trần <span className="font-mono num-rose">25%</span> SGU chỉ áp dụng cho gói Combo (từ 2 khóa trở lên)</strong>, không áp dụng cho khóa lẻ <span className="font-mono num-blue">16</span> buổi / <span className="font-mono num-blue">12</span> buổi.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-mono font-black num-amber">2.</span>
                <span>
                  Với khóa lẻ <strong>Target 550 (<span className="font-mono num-amber">1.600.000đ</span>)</strong> và <strong>Target 650+ (<span className="font-mono num-amber">1.440.000đ</span>)</strong>, giới hạn mức giảm tối đa là <strong className="font-mono num-blue">20%</strong> cho mọi đối tượng (kể cả sinh viên SGU).
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-mono font-black num-emerald">3.</span>
                <span>
                  <strong>Thưởng nóng <span className="font-mono num-emerald">500.000đ</span> tiền mặt</strong> khi học viên thi đạt mục tiêu đầu ra tại IIG Vietnam (áp dụng cho các khóa từ Target 550 trở lên).
                </span>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* =====================================================================
          3. INTERACTIVE DISCOUNT TIER SELECTOR & VIEW MODE SWITCHER
      ===================================================================== */}
      <div className="p-5 bg-white rounded-3xl border-2 border-black shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h4 className="text-sm font-heading font-black uppercase tracking-wider text-black">
              🎯 Bước 1: Chọn Đối Tượng Ưu Đãi Của Bạn Để Xem Ngay Mức Học Phí
            </h4>
            <p className="text-xs text-neutral-600 mt-0.5">
              Bấm vào mức ưu đãi bên dưới để hệ thống tự động tính học phí và đơn giá/buổi cho từng gói:
            </p>
          </div>

          {/* View Mode Toggle */}
          <div className="inline-flex p-1 bg-neutral-100 rounded-xl border border-neutral-300 gap-1 self-start md:self-center shrink-0">
            {[
              { id: "both", label: "Xem Thẻ + Bảng Đầy Đủ" },
              { id: "cards", label: "Chỉ Xem Thẻ Tinh Gọn" },
              { id: "table", label: "Chỉ Xem Bảng Ma Trận" },
            ].map((vm) => (
              <button
                key={vm.id}
                type="button"
                onClick={() => setViewMode(vm.id)}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-heading font-bold transition cursor-pointer ${
                  viewMode === vm.id
                    ? "bg-black text-white shadow-2xs"
                    : "text-neutral-700 hover:text-black"
                }`}
              >
                {vm.label}
              </button>
            ))}
          </div>
        </div>

        {/* Tier Filter Buttons */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {DISCOUNT_TIERS.map((tier) => {
            const active = selectedTier === tier.id;
            return (
              <button
                key={tier.id}
                type="button"
                onClick={() => setSelectedTier(tier.id)}
                className={`p-3 rounded-2xl border-2 text-left transition-all cursor-pointer flex flex-col justify-between ${
                  active
                    ? "bg-black text-white border-black shadow-md scale-[1.01]"
                    : "bg-neutral-50 text-black border-neutral-300 hover:border-black"
                }`}
              >
                <div className="flex items-center justify-between gap-1 mb-1">
                  <span className="text-[10px] font-mono uppercase opacity-75 font-bold">
                    Mức ưu đãi
                  </span>
                  <span
                    className={`px-1.5 py-0.5 rounded font-mono text-[11px] font-black ${
                      active
                        ? "bg-white text-black num-amber"
                        : "bg-white border border-neutral-300 num-blue"
                    }`}
                  >
                    {tier.badge}
                  </span>
                </div>
                <div className="text-xs font-heading font-black leading-snug">
                  {tier.shortLabel}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* =====================================================================
          4. STREAMLINED CARDS VIEW (3 SINGLE COURSES & 3 COMBO PACKAGES)
      ===================================================================== */}
      {(viewMode === "cards" || viewMode === "both") && (
        <div className="space-y-8">
          {/* Group A: 3 Single Courses */}
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b-2 border-black pb-2">
              <h4 className="text-base sm:text-lg font-serif font-bold text-black">
                A. Nhóm Khóa Học Lẻ Theo Từng Cấp Độ (Trần giảm tối đa <span className="font-mono num-blue">-20%</span>)
              </h4>
              <span className="text-xs font-mono font-bold text-neutral-600">
                12 – 16 buổi/khóa • 2 tiếng/buổi
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {singlePackages.map(renderPackageCard)}
            </div>
          </div>

          {/* Group B: 3 Combo Packages */}
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b-2 border-black pb-2">
              <h4 className="text-base sm:text-lg font-serif font-bold text-black">
                B. Nhóm Lộ Trình Combo Tiết Kiệm (Mặc định giảm <span className="font-mono num-amber">-10% đến -15%</span> • Mở trần <span className="font-mono num-rose">-25%</span> SV SGU)
              </h4>
              <span className="text-xs font-mono font-bold text-neutral-600">
                28 – 44 buổi • Tiết kiệm nhất
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {comboPackages.map(renderPackageCard)}
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          5. FULL 10-COLUMN COMPARISON MATRIX TABLE
      ===================================================================== */}
      {(viewMode === "table" || viewMode === "both") && (
        <div className="bg-white rounded-3xl border-2 border-black shadow-sm overflow-hidden">
          <div className="p-5 bg-black text-white flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h4 className="text-sm sm:text-base font-heading font-black uppercase tracking-wider text-white">
                📊 Bảng Ma Trận Tổng Hợp Chi Tiết Toàn Bộ Biểu Phí & Các Mốc Ưu Đãi
              </h4>
              <p className="text-xs text-neutral-300 mt-0.5">
                So sánh trực diện 6 gói lộ trình từ Học phí gốc (0%) đến Kịch trần (-20% / -25% SGU) và Chi phí thực tế sau thưởng IIG 500.000đ
              </p>
            </div>
            <span className="px-3 py-1 rounded-full bg-white text-black font-mono text-xs font-black num-emerald shrink-0 self-start sm:self-center">
              60k – 86,9k/buổi
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs min-w-[1150px]">
              <thead>
                <tr className="bg-neutral-100 text-black border-b-2 border-black font-heading font-black text-[11px] uppercase">
                  <th className="py-3.5 px-3.5 border-r border-neutral-300">
                    Cấp độ / Gói lộ trình
                  </th>
                  <th className="py-3.5 px-3 border-r border-neutral-300 text-center">
                    Thời lượng (2h/buổi)
                  </th>
                  <th className="py-3.5 px-3 border-r border-neutral-300 text-right">
                    Giá gốc / buổi
                  </th>
                  <th className="py-3.5 px-3 border-r border-neutral-300 text-right">
                    Học phí gốc (0%)
                  </th>
                  <th className="py-3.5 px-3 border-r border-neutral-300 text-right">
                    Giảm 5% (Nhóm 2 / GT)
                  </th>
                  <th className="py-3.5 px-3 border-r border-neutral-300 text-right">
                    Giảm 10% (SGU)
                  </th>
                  <th className="py-3.5 px-3 border-r border-neutral-300 text-right">
                    Giảm 15% (Combo 3 / Cộng dồn)
                  </th>
                  <th className="py-3.5 px-3 border-r border-neutral-300 text-right bg-neutral-200/70">
                    Kịch trần HV thường (-20%)
                  </th>
                  <th className="py-3.5 px-3 border-r border-neutral-300 text-right bg-neutral-200/70">
                    Kịch trần SV SGU (-25%)*
                  </th>
                  <th className="py-3.5 px-3.5 text-right bg-neutral-200 text-black">
                    Chi phí thực tế sau thưởng IIG 500k
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200 font-medium">
                {TUITION_PACKAGES.map((pkg) => (
                  <tr
                    key={pkg.id}
                    className={`hover:bg-neutral-50 transition ${
                      pkg.isCombo ? "bg-neutral-50/50" : "bg-white"
                    }`}
                  >
                    <td className="py-3.5 px-3.5 border-r border-neutral-200 font-bold text-black">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono font-black num-blue">
                          {pkg.order}.
                        </span>
                        <span>{pkg.name}</span>
                      </div>
                      <span className="text-[10px] text-neutral-500 block font-normal mt-0.5">
                        {pkg.badge}
                      </span>
                    </td>
                    <td className="py-3.5 px-3 border-r border-neutral-200 text-center font-mono font-bold text-black">
                      {pkg.sessions}
                    </td>
                    <td className="py-3.5 px-3 border-r border-neutral-200 text-right font-mono font-bold text-neutral-700">
                      {pkg.basePerSession}
                    </td>
                    <td className="py-3.5 px-3 border-r border-neutral-200 text-right font-mono font-bold num-rose">
                      {pkg.baseTotal}
                    </td>
                    <td className="py-3.5 px-3 border-r border-neutral-200 text-right font-mono font-bold text-black">
                      {pkg.tier5}
                    </td>
                    <td className="py-3.5 px-3 border-r border-neutral-200 text-right font-mono font-bold text-black">
                      {pkg.tier10}
                      {pkg.isCombo && pkg.tier10 !== "Mặc định -15%" ? (
                        <span className="block text-[10px] num-blue">
                          ({pkg.tier10PerSession})
                        </span>
                      ) : null}
                    </td>
                    <td className="py-3.5 px-3 border-r border-neutral-200 text-right font-mono font-bold text-black">
                      {pkg.tier15}
                      {pkg.id === "combo_full_3" && (
                        <span className="block text-[10px] num-blue">
                          ({pkg.tier15PerSession})
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-3 border-r border-neutral-200 text-right font-mono font-black num-blue bg-neutral-100/70">
                      <div>{pkg.tier20}</div>
                      <span className="text-[10px] text-neutral-600">
                        ({pkg.tier20PerSession})
                      </span>
                    </td>
                    <td className="py-3.5 px-3 border-r border-neutral-200 text-right font-mono font-black num-amber bg-neutral-100/70">
                      <div>{pkg.tier25}</div>
                      <span className="text-[10px] text-neutral-600 block">
                        ({pkg.tier25PerSession})
                      </span>
                      {!pkg.isCombo &&
                        (pkg.id === "target_550" || pkg.id === "target_650") && (
                          <span className="text-[9px] font-sans font-bold text-neutral-500 block">
                            *Khóa lẻ trần 20%
                          </span>
                        )}
                    </td>
                    <td className="py-3.5 px-3.5 text-right font-mono bg-neutral-50">
                      <div className="font-black text-xs sm:text-sm num-emerald">
                        {pkg.netAfterIig}
                      </div>
                      <span className="text-[10px] font-bold num-amber block">
                        ({pkg.netPerSessionAfterIig})
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="p-4 bg-neutral-100 border-t border-neutral-300 text-xs text-black flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <strong>*Lưu ý quy định trần 25% SGU:</strong> Chỉ áp dụng khi đăng ký từ <strong>Combo 2 khóa trở lên</strong>. Với khóa lẻ Target 550 (<span className="font-mono font-bold num-amber">1.600.000đ</span>) và Target 650+ (<span className="font-mono font-bold num-amber">1.440.000đ</span>), mức giảm tối đa cho mọi đối tượng (kể cả SGU) là <strong className="font-mono num-blue">20%</strong>.
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TuitionConsultationSection;
