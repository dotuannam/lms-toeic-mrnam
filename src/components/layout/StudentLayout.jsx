import React from "react";
import { useAuth } from "../../context/AuthContext";
import { useLanguage } from "../../context/LanguageContext";
import { useSettings } from "../../context/SettingsContext";
import { DEFAULT_CENTER_CONFIG } from "../../services/settingsService";
import { LanguageSwitcher } from "../common/LanguageSwitcher";
import { ThemeToggle } from "../common/ThemeToggle";

export const StudentLayout = ({ children, studentProfile, onSwitchToAdminView, onViewLandingPage }) => {
  const { currentUser, logout, isStaff } = useAuth();
  const { t, lang } = useLanguage();
  const { centerConfig } = useSettings();
  const isVi = lang === "vi";

  // Đồng nhất tuyệt đối thông tin trung tâm với system_settings/center_config
  const hotline = centerConfig?.hotline || centerConfig?.phone || DEFAULT_CENTER_CONFIG.hotline;
  const adminEmail = centerConfig?.adminEmail || centerConfig?.email || DEFAULT_CENTER_CONFIG.adminEmail;
  const centerName = centerConfig?.centerName || DEFAULT_CENTER_CONFIG.centerName;
  const address = centerConfig?.address || DEFAULT_CENTER_CONFIG.address;
  const slogan = centerConfig?.slogan || DEFAULT_CENTER_CONFIG.slogan;
  const websiteUrl = centerConfig?.websiteUrl || DEFAULT_CENTER_CONFIG.websiteUrl;
  const fanpageUrl = centerConfig?.fanpageUrl || DEFAULT_CENTER_CONFIG.fanpageUrl;

  const cleanHotline = (hotline || "").replace(/\s+/g, "");

  const handleSignOut = async () => {
    try {
      await logout();
      window.location.reload();
    } catch (e) {
      console.error("Sign out error", e);
    }
  };

  return (
    <div className="min-h-screen bg-white dark:bg-black flex flex-col font-sans transition-colors duration-200">
      {/* 1. Top Navigation Bar (High-Contrast Black & White) */}
      <div className="bg-black text-neutral-300 text-xs border-b border-neutral-800">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-1.5 sm:py-2 flex flex-col sm:flex-row items-center justify-between gap-1.5 sm:gap-2">
          {/* Top Contact Info */}
          <div className="flex items-center gap-3 sm:gap-4 text-[10px] sm:text-[11px] text-neutral-300 flex-wrap justify-center sm:justify-start">
            <a
              href={`tel:${cleanHotline}`}
              className="flex items-center gap-1.5 hover:text-white transition cursor-pointer"
              title={isVi ? "Gọi Hotline trung tâm" : "Call center hotline"}
            >
              <span>📞</span>
              <span className="font-mono font-bold num-emerald">{hotline}</span>
            </a>
            <span className="text-neutral-700">|</span>
            <a
              href={`mailto:${adminEmail}`}
              className="flex items-center gap-1.5 hover:text-white transition cursor-pointer truncate max-w-[200px]"
              title={isVi ? "Gửi email hỗ trợ học viên" : "Send support email"}
            >
              <span>✉️</span>
              <span className="text-neutral-200 truncate">{adminEmail}</span>
            </a>
            {websiteUrl && (
              <>
                <span className="text-neutral-700 hidden md:inline">|</span>
                <a
                  href={websiteUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="hidden md:flex items-center gap-1.5 hover:text-white transition cursor-pointer text-neutral-300"
                  title={isVi ? "Truy cập website trung tâm" : "Visit center website"}
                >
                  <span>🌐</span>
                  <span className="truncate max-w-[160px]">{websiteUrl.replace(/^https?:\/\//, "")}</span>
                </a>
              </>
            )}
          </div>

          {/* Top Right Controls */}
          <div className="flex items-center gap-2 sm:gap-3 flex-wrap justify-center">
            <ThemeToggle variant="pill" />
            <LanguageSwitcher />

            <span className="hidden sm:inline-block w-px h-3 bg-neutral-700"></span>

            <div className="flex items-center gap-1.5 sm:gap-2">
              {onViewLandingPage && (
                <button
                  type="button"
                  onClick={onViewLandingPage}
                  className="px-2 py-1 text-neutral-300 hover:text-white hover:bg-white/10 rounded transition text-[11px] font-medium flex items-center gap-1"
                  title="Xem Landing Page"
                >
                  <span>🌐</span>
                  <span className="hidden sm:inline">Trang chủ</span>
                </button>
              )}
              {onSwitchToAdminView && (
                <button
                  type="button"
                  onClick={onSwitchToAdminView}
                  className="px-2.5 py-1 bg-white text-black hover:bg-neutral-200 rounded-lg transition text-[10px] sm:text-[11px] font-heading font-bold uppercase tracking-wider shadow-xs"
                >
                  🛡️ Admin →
                </button>
              )}
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-neutral-800 text-white border border-neutral-700">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                <span>{t("learnerView")}</span>
              </span>

              <button
                onClick={handleSignOut}
                className="px-2 py-1 text-neutral-300 hover:text-white hover:bg-white/10 rounded transition text-[11px] font-medium"
              >
                {t("signOut")}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Main Header */}
      <header className="bg-white dark:bg-[#0a0a0a] border-b-2 border-black dark:border-neutral-800 sticky top-0 z-30 shadow-xs transition-colors duration-200">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between">
          {/* Logo & Brand */}
          <div className="flex items-center gap-2.5 sm:gap-3.5">
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-black text-white dark:bg-white dark:text-black flex items-center justify-center font-heading font-extrabold text-lg sm:text-xl shadow-md shrink-0">
              🎓
            </div>
            <div>
              <div className="flex items-center gap-1.5 sm:gap-2">
                <h1 className="font-heading font-extrabold text-black dark:text-white text-sm sm:text-base md:text-lg tracking-tight uppercase truncate max-w-[180px] sm:max-w-none">
                  {centerName}
                </h1>
                <span className="px-1.5 sm:px-2 py-0.5 bg-black text-white dark:bg-white dark:text-black font-heading font-bold text-[9px] sm:text-[10px] rounded tracking-wide uppercase">
                  LMS
                </span>
              </div>
              <p className="text-[10px] sm:text-[11px] text-neutral-500 dark:text-neutral-400 font-medium tracking-wide truncate">
                {t("studentPortal")} &bull; Academic Excellence System
              </p>
            </div>
          </div>

          {/* Student Profile Widget */}
          <div className="flex items-center gap-2.5 sm:gap-3.5">
            <button
              type="button"
              onClick={() => {
                const el = document.getElementById("student-notification-hub");
                if (el) el.scrollIntoView({ behavior: "smooth" });
              }}
              className="px-3 py-1.5 rounded-xl bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-900 dark:hover:bg-neutral-800 border border-neutral-300 dark:border-neutral-700 text-black dark:text-white text-xs font-heading font-bold flex items-center gap-1.5 transition cursor-pointer"
              title={isVi ? "Xem thông báo điểm số, lịch nghỉ học, học phí" : "View notifications"}
            >
              <span>🔔</span>
              <span className="hidden md:inline">{isVi ? "Thông báo" : "Alerts"}</span>
            </button>

            <div className="hidden sm:flex flex-col text-right">
              <span className="text-xs font-heading font-bold text-black dark:text-white">
                {studentProfile?.fullName || currentUser?.displayName || "Student"}
              </span>
              <span className="text-[11px] font-mono font-bold num-blue">
                ID: {studentProfile?.studentId || currentUser?.email?.split("@")[0]}
              </span>
            </div>

            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-black text-white dark:bg-white dark:text-black flex items-center justify-center font-heading font-bold text-xs sm:text-sm shadow-xs border-2 border-black dark:border-white">
              {(studentProfile?.fullName || currentUser?.email || "S").charAt(0).toUpperCase()}
            </div>
          </div>
        </div>
      </header>

      {/* 3. Main Body */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-3 sm:p-5 lg:p-8 space-y-5 sm:space-y-6">
        {children}
      </main>

      {/* 4. Clever Course Footer */}
      <footer className="bg-[#261e16] text-slate-300 border-t border-[#2a354b] mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 grid grid-cols-1 md:grid-cols-3 gap-8 text-xs">
          {/* Col 1: Center Brand & Slogan */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-[#c27803] to-[#f59e0b] flex items-center justify-center text-white font-heading font-bold text-base shadow-sm">
                🎓
              </div>
              <div>
                <span className="font-heading font-black text-white text-sm tracking-wide block uppercase">
                  {centerName}
                </span>
                <span className="text-[10px] text-[#c27803] font-bold uppercase tracking-wider">
                  Clever Course LMS
                </span>
              </div>
            </div>

            {slogan && (
              <p className="text-slate-300 text-xs italic font-medium leading-relaxed">
                "{slogan}"
              </p>
            )}

            <p className="text-slate-400 text-xs leading-relaxed">
              {isVi
                ? "Nền tảng quản lý học tập và luyện thi chuyên nghiệp chuẩn Clever Course LMS. Đồng bộ học liệu Google Drive, Google Classroom và kết quả học tập tự động."
                : "Professional Clever Course LMS learning management system. Real-time Google Drive courseware sync, Google Classroom integration, and automated progress tracking."}
            </p>

            {/* Quick links to website / fanpage */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {websiteUrl && (
                <a
                  href={websiteUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="px-2.5 py-1 bg-white/5 hover:bg-white/10 text-[#c27803] border border-slate-700 hover:border-[#c27803]/40 rounded-lg text-[11px] font-semibold transition inline-flex items-center gap-1.5"
                >
                  <span>🌐</span>
                  <span>Website</span>
                </a>
              )}
              {fanpageUrl && (
                <a
                  href={fanpageUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="px-2.5 py-1 bg-white/5 hover:bg-white/10 text-[#f59e0b] border border-slate-700 hover:border-[#f59e0b]/40 rounded-lg text-[11px] font-semibold transition inline-flex items-center gap-1.5"
                >
                  <span>💬</span>
                  <span>Fanpage / Zalo</span>
                </a>
              )}
            </div>
          </div>

          {/* Col 2: Center Contact & Support */}
          <div className="space-y-3">
            <h4 className="font-heading font-bold text-white uppercase tracking-wider text-xs border-b border-slate-700 pb-2">
              {isVi ? "Thông tin liên hệ trung tâm" : "Center Contact & Support"}
            </h4>
            <div className="space-y-2.5 text-slate-300 text-xs">
              <div className="flex items-start gap-2">
                <span className="text-sm leading-none text-[#c27803] mt-0.5">📍</span>
                <div>
                  <span className="text-slate-400 text-[11px] block">{isVi ? "Địa chỉ cơ sở:" : "Address:"}</span>
                  <span className="text-white font-medium">{address}</span>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-sm leading-none text-[#c27803] mt-0.5">📞</span>
                <div>
                  <span className="text-slate-400 text-[11px] block">{isVi ? "Đường dây nóng (Hotline):" : "Hotline:"}</span>
                  <a
                    href={`tel:${cleanHotline}`}
                    className="text-white font-bold hover:text-[#c27803] transition text-sm cursor-pointer"
                  >
                    {hotline}
                  </a>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-sm leading-none text-[#c27803] mt-0.5">✉️</span>
                <div>
                  <span className="text-slate-400 text-[11px] block">{isVi ? "Email hỗ trợ học vụ:" : "Support Email:"}</span>
                  <a
                    href={`mailto:${adminEmail}`}
                    className="text-[#c27803] font-medium hover:underline break-all cursor-pointer"
                  >
                    {adminEmail}
                  </a>
                </div>
              </div>
            </div>
          </div>

          {/* Col 3: LMS Capabilities */}
          <div className="space-y-3">
            <h4 className="font-heading font-bold text-white uppercase tracking-wider text-xs border-b border-slate-700 pb-2">
              {isVi ? "Tiện ích đào tạo" : "LMS Capabilities"}
            </h4>
            <div className="space-y-1.5 text-slate-400">
              <div className="flex items-center gap-2">
                <span className="text-[#c27803]">✓</span>
                <span>{isVi ? "Tài liệu Google Drive trực tiếp" : "Direct Google Drive Courseware"}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[#c27803]">✓</span>
                <span>{isVi ? "Thanh toán học phí VietQR tự động" : "Automated VietQR Tuition Payment"}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[#c27803]">✓</span>
                <span>{isVi ? "Theo dõi chuyên cần & điểm số Realtime" : "Realtime Attendance & Score Tracking"}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Copyright */}
        <div className="border-t border-[#2a354b] py-4 bg-[#1c1610] text-center text-[11px] text-slate-500">
          <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
            <span>Theme Clever Course LMS &bull; GoodLayers Design Concept</span>
            <span>&copy; {new Date().getFullYear()} {centerName}. All rights reserved.</span>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default StudentLayout;
