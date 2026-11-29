import React, { useState, useEffect } from "react";

export const DesktopTitleBar = () => {
  const isElectron = typeof window !== "undefined" && Boolean(window.electronAPI?.isElectron);
  const [isMaximized, setIsMaximized] = useState(false);

  useEffect(() => {
    if (!isElectron || !window.electronAPI) return;

    window.electronAPI.isMaximized().then(setIsMaximized).catch(() => {});

    const unsubscribe = window.electronAPI.onMaximizedChange?.((maxState) => {
      setIsMaximized(maxState);
    });

    return () => {
      if (typeof unsubscribe === "function") unsubscribe();
    };
  }, [isElectron]);

  if (!isElectron) {
    return null;
  }

  const handleMinimize = () => {
    window.electronAPI?.minimize();
  };

  const handleMaximize = () => {
    window.electronAPI?.maximize();
  };

  const handleClose = () => {
    window.electronAPI?.close();
  };

  return (
    <header
      className="h-9 w-full bg-black border-b border-neutral-800 select-none flex items-center justify-between text-xs text-white sticky top-0 z-[99999] shadow-sm"
      style={{ WebkitAppRegion: "drag" }}
      onDoubleClick={handleMaximize}
    >
      {/* Left: Brand & Status */}
      <div className="flex items-center gap-2 pl-3" style={{ WebkitAppRegion: "no-drag" }}>
        <div className="w-5 h-5 rounded-md bg-white text-black flex items-center justify-center shadow-sm font-black text-[11px]">
          TN
        </div>
        <span className="font-heading font-bold text-white tracking-wide text-xs">
          TOEIC MR. NAM
        </span>
        <span className="text-[10px] font-semibold tracking-wider uppercase px-1.5 py-0.5 rounded bg-neutral-800 text-neutral-200 border border-neutral-700">
          Admin Desktop PC
        </span>
      </div>

      {/* Center: Draggable Title Info */}
      <div className="hidden md:flex items-center gap-2 text-neutral-400 text-[11px] font-medium tracking-wide">
        <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
        <span>Hệ Thống Quản Trị Trung Tâm TOEIC Mr. Nam (Online Sync)</span>
      </div>

      {/* Right: Window Controls */}
      <div className="flex items-center h-full" style={{ WebkitAppRegion: "no-drag" }}>
        <button
          onClick={handleMinimize}
          title="Thu nhỏ"
          className="w-11 h-full flex items-center justify-center text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors cursor-pointer"
        >
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" />
          </svg>
        </button>

        <button
          onClick={handleMaximize}
          title={isMaximized ? "Khôi phục kích thước" : "Phóng to"}
          className="w-11 h-full flex items-center justify-center text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors cursor-pointer"
        >
          {isMaximized ? (
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 3h10a2 2 0 0 1 2 2v10m-4 6H5a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2z"
              />
            </svg>
          ) : (
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <rect x="4" y="4" width="16" height="16" rx="2" strokeWidth={2} />
            </svg>
          )}
        </button>

        <button
          onClick={handleClose}
          title="Đóng ứng dụng"
          className="w-11 h-full flex items-center justify-center text-neutral-400 hover:text-white hover:bg-neutral-700 transition-colors cursor-pointer"
        >
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
    </header>
  );
};
export default DesktopTitleBar;
