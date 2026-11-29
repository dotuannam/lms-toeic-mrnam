import React, { useState, useEffect } from "react";
import { useSettings } from "../../context/SettingsContext";

export const GlobalAnnouncementBanner = () => {
  const { announcementConfig } = useSettings();
  const [isDismissed, setIsDismissed] = useState(false);

  const isVisible =
    announcementConfig?.enabled &&
    typeof announcementConfig?.content === "string" &&
    announcementConfig.content.trim().length > 0;

  useEffect(() => {
    setIsDismissed(false);
  }, [announcementConfig?.content, announcementConfig?.updatedAt]);

  if (!isVisible || isDismissed) {
    return null;
  }

  const { content, type = "info", linkText, linkUrl } = announcementConfig;

  const typeMeta = {
    info: { icon: "📢", badge: "Thông báo" },
    warning: { icon: "⚠️", badge: "Lưu ý" },
    alert: { icon: "🚨", badge: "Khẩn cấp" },
    success: { icon: "🎉", badge: "Tin mới" },
  };

  const meta = typeMeta[type] || typeMeta.info;

  return (
    <div
      role="alert"
      className="relative z-[9999] w-full bg-black text-white border-b border-neutral-800 shadow-md transition-all duration-300 animate-fadeIn"
    >
      <div className="max-w-7xl mx-auto px-4 py-2.5 sm:px-6 lg:px-8 flex items-center justify-between gap-3 text-xs sm:text-sm">
        <div className="flex items-center gap-2.5 flex-1 min-w-0">
          <span className="text-base sm:text-lg shrink-0" aria-hidden="true">
            {meta.icon}
          </span>
          <span className="hidden sm:inline-block px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-white text-black">
            {meta.badge}
          </span>
          <p className="font-medium truncate sm:whitespace-normal leading-tight text-white">
            {content}
          </p>
          {linkUrl && linkText && (
            <a
              href={linkUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="shrink-0 ml-2 px-3 py-0.5 rounded-full font-bold text-xs bg-white text-black hover:bg-neutral-200 shadow-xs transition-colors duration-150"
            >
              {linkText} →
            </a>
          )}
        </div>

        <button
          onClick={() => setIsDismissed(true)}
          className="shrink-0 p-1 rounded-md text-neutral-400 hover:text-white hover:bg-neutral-800 transition cursor-pointer"
          title="Tạm ẩn thông báo này"
          aria-label="Đóng thông báo"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
    </div>
  );
};

export default GlobalAnnouncementBanner;
