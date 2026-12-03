import React, { useState, useEffect } from "react";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { LanguageProvider } from "./context/LanguageContext";
import { SettingsProvider } from "./context/SettingsContext";
import { ThemeProvider } from "./context/ThemeContext";
import { Login } from "./pages/auth/Login";
import { AdminLayout } from "./components/layout/AdminLayout";
import { StudentLayout } from "./components/layout/StudentLayout";
import { StudentsPage } from "./pages/admin/StudentsPage";
import { ClassesPage } from "./pages/admin/ClassesPage";
import { AttendancePage } from "./pages/admin/AttendancePage";
import { ScoresPage } from "./pages/admin/ScoresPage";
import { FinancePage } from "./pages/admin/FinancePage";
import { ReportsPage } from "./pages/admin/ReportsPage";
import { WebsiteAdminPage } from "./pages/admin/WebsiteAdminPage";
import { StaffManagementPage } from "./pages/admin/StaffManagementPage";
import { LearningResourcesPage } from "./pages/admin/LearningResourcesPage";
import { VocabGamesAdminPage } from "./pages/admin/VocabGamesAdminPage";
import { FeedbackAdminPage } from "./pages/admin/FeedbackAdminPage";
import { DiscordBotAdminPage } from "./pages/admin/DiscordBotAdminPage";
import { StudentDashboard } from "./pages/student/StudentDashboard";
import { LandingPage } from "./components/landing/LandingPage";
import { PlacementTestPage } from "./pages/placement/PlacementTestPage";
import { GlobalAnnouncementBanner } from "./components/common/GlobalAnnouncementBanner";
import { DesktopTitleBar } from "./components/layout/DesktopTitleBar";

const AppContent = () => {
  const { currentUser, role, isStaff, userProfile, loading, logout } = useAuth();
  const [adminTab, setAdminTab] = useState(() => (role === "instructor" ? "classes" : "students"));
  const [viewMode, setViewMode] = useState("admin"); // 'admin' | 'student_preview' | 'landing'
  const [previewLandingOnAdminApp, setPreviewLandingOnAdminApp] = useState(false);

  const isAndroidAdminApp =
    typeof window !== "undefined" &&
    (Boolean(window.androidAdminAPI?.isAndroidAdmin) ||
      new URLSearchParams(window.location.search).get("platform") === "android-admin");

  // Subpage Route tracking for Placement Test (/placement-test)
  const [currentRoute, setCurrentRoute] = useState(() => {
    const path = (typeof window !== "undefined" ? window.location.pathname : "").toLowerCase();
    const hash = (typeof window !== "undefined" ? window.location.hash : "").toLowerCase();
    const search = typeof window !== "undefined" ? new URLSearchParams(window.location.search) : null;
    if (
      path.includes("placement-test") ||
      hash.includes("placement-test") ||
      search?.get("page") === "placement-test"
    ) {
      return "placement-test";
    }
    return "home";
  });

  useEffect(() => {
    const handleLocationChange = () => {
      const path = (window.location.pathname || "").toLowerCase();
      const hash = (window.location.hash || "").toLowerCase();
      const search = new URLSearchParams(window.location.search);
      if (
        path.includes("placement-test") ||
        hash.includes("placement-test") ||
        search.get("page") === "placement-test"
      ) {
        setCurrentRoute("placement-test");
      } else {
        setCurrentRoute("home");
      }
    };

    window.addEventListener("popstate", handleLocationChange);
    window.addEventListener("hashchange", handleLocationChange);
    return () => {
      window.removeEventListener("popstate", handleLocationChange);
      window.removeEventListener("hashchange", handleLocationChange);
    };
  }, []);

  const getBasePath = () => {
    if (typeof window === "undefined") return "";
    return window.location.pathname.startsWith("/lms-toeic-mrnam") ? "/lms-toeic-mrnam" : "";
  };

  const navigateToPlacementTest = () => {
    const base = getBasePath();
    window.history.pushState(null, "", `${base}/placement-test`);
    setCurrentRoute("placement-test");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const navigateToHome = (hash = "") => {
    const base = getBasePath();
    window.history.pushState(null, "", `${base}/` + (hash ? `#${hash}` : ""));
    setCurrentRoute("home");
    if (hash) {
      setTimeout(() => {
        const el = document.getElementById(hash);
        if (el) el.scrollIntoView({ behavior: "smooth" });
      }, 150);
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  // Update tab default if instructor logs in
  useEffect(() => {
    if (role === "instructor" && adminTab === "students") {
      setAdminTab("classes");
    }
  }, [role]);

  // Register Android Hardware Back Button handler
  useEffect(() => {
    if (typeof window === "undefined") return;
    window.__handleAndroidBack = () => {
      if (currentRoute === "placement-test") {
        navigateToHome();
        return true;
      }
      if (!currentUser && previewLandingOnAdminApp) {
        setPreviewLandingOnAdminApp(false);
        return true;
      }
      if (currentUser && isStaff && viewMode !== "admin") {
        setViewMode("admin");
        return true;
      }
      const defaultTab = role === "instructor" ? "classes" : "students";
      if (currentUser && isStaff && adminTab !== defaultTab) {
        setAdminTab(defaultTab);
        return true;
      }
      return false;
    };
    return () => {
      delete window.__handleAndroidBack;
    };
  }, [currentRoute, currentUser, previewLandingOnAdminApp, isStaff, viewMode, adminTab, role]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#1c1610] flex flex-col text-white">
        <DesktopTitleBar />
        <div className="flex-1 flex flex-col items-center justify-center">
          <div className="w-12 h-12 border-4 border-[#c27803] border-t-transparent rounded-full animate-spin mb-4"></div>
          <p className="text-sm font-heading font-bold tracking-wider uppercase text-amber-200">Initializing LMS Platform...</p>
        </div>
      </div>
    );
  }

  // 1. Subpage: Placement Test (/placement-test)
  if (currentRoute === "placement-test") {
    return (
      <div className="min-h-screen flex flex-col">
        <DesktopTitleBar />
        <GlobalAnnouncementBanner />
        <PlacementTestPage
          onBackToHome={navigateToHome}
          onSelectConsultation={(res) => {
            navigateToHome("booking");
          }}
        />
      </div>
    );
  }

  // Unauthenticated -> In Android Admin App, open Dedicated Admin Login directly (unless previewing landing page)
  if (!currentUser) {
    if (isAndroidAdminApp && !previewLandingOnAdminApp) {
      return (
        <div className="min-h-screen flex flex-col">
          <DesktopTitleBar />
          <Login
            adminOnly={true}
            onPreviewLanding={() => setPreviewLandingOnAdminApp(true)}
          />
        </div>
      );
    }

    return (
      <div className="min-h-screen flex flex-col">
        <DesktopTitleBar />
        {isAndroidAdminApp && previewLandingOnAdminApp && (
          <div className="bg-black text-white px-4 py-2.5 flex items-center justify-between text-xs font-bold border-b border-neutral-700 sticky top-0 z-50">
            <div className="flex items-center gap-2">
              <span>🛡️</span>
              <span>Xem thử Landing Page (Ứng dụng Admin Android)</span>
            </div>
            <button
              type="button"
              onClick={() => setPreviewLandingOnAdminApp(false)}
              className="px-3 py-1.5 bg-white text-black rounded-lg text-xs font-heading font-extrabold uppercase tracking-wider cursor-pointer"
            >
              ← Đăng nhập Admin
            </button>
          </div>
        )}
        <GlobalAnnouncementBanner />
        <LandingPage
          onGoToPortal={() => {
            if (isAndroidAdminApp) setPreviewLandingOnAdminApp(false);
          }}
          onNavigateToPlacementTest={navigateToPlacementTest}
        />
      </div>
    );
  }

  // Dedicated Android Admin App Role Guard: Block non-staff (student) accounts
  if (isAndroidAdminApp && !isStaff) {
    return (
      <div className="min-h-screen bg-black text-white flex flex-col items-center justify-center p-6 text-center">
        <div className="max-w-md w-full bg-white text-black rounded-2xl p-6 border-2 border-black shadow-2xl">
          <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-black text-white flex items-center justify-center text-2xl font-black">
            🛡️
          </div>
          <h2 className="text-lg font-heading font-black uppercase tracking-wider mb-2">
            Ứng Dụng Dành Riêng Cho Admin
          </h2>
          <p className="text-xs text-neutral-600 mb-4 leading-relaxed">
            Tài khoản hiện tại (<strong>{currentUser.email}</strong>) là tài khoản <strong>Học viên</strong>. Ứng dụng Android này chỉ dành riêng cho Ban Quản Trị, Tư vấn viên và Giảng viên của TOEIC Mr. Nam.
          </p>
          <button
            type="button"
            onClick={() => logout()}
            className="w-full py-3 px-4 bg-black text-white rounded-xl text-xs font-heading font-extrabold uppercase tracking-wider hover:bg-neutral-800 transition cursor-pointer"
          >
            Đăng xuất & Đổi tài khoản Admin
          </button>
        </div>
      </div>
    );
  }

  // Authenticated user explicitly viewing Landing Page
  if (viewMode === "landing") {
    return (
      <div className="min-h-screen flex flex-col">
        <DesktopTitleBar />
        <GlobalAnnouncementBanner />
        <div className="bg-[#261e16] text-amber-100 px-4 py-2.5 flex items-center justify-between text-xs font-semibold shadow-md border-b border-[#c27803]/40 sticky top-0 z-50">
          <div className="flex items-center gap-2">
            <span className="text-amber-400">🌐</span>
            <span className="font-heading font-medium tracking-wide">
              Bạn đang xem Landing Page ({isStaff ? "Admin / Staff" : "Học viên"})
            </span>
          </div>
          <button
            onClick={() => setViewMode(isStaff ? "admin" : "student")}
            className="px-3.5 py-1.5 bg-[#c27803] text-white hover:bg-[#92400e] rounded-lg text-xs font-heading font-bold uppercase tracking-wider transition shadow-sm cursor-pointer"
          >
            Quay lại Portal Dashboard →
          </button>
        </div>
        <LandingPage
          onGoToPortal={() => setViewMode(isStaff ? "admin" : "student")}
          onNavigateToPlacementTest={navigateToPlacementTest}
        />
      </div>
    );
  }

  // Admin & Staff Portal View (for Super Admin, Admin, Consultants, Instructors)
  if (isStaff && viewMode === "admin") {
    return (
      <div className="relative min-h-screen flex flex-col">
        <DesktopTitleBar />
        <GlobalAnnouncementBanner />
        <AdminLayout
          activeTab={adminTab}
          onTabChange={setAdminTab}
          onSwitchToStudentView={() => setViewMode("student_preview")}
          onViewLandingPage={() => setViewMode("landing")}
        >
          {adminTab === "students" && <StudentsPage />}
          {adminTab === "classes" && <ClassesPage />}
          {adminTab === "attendance" && <AttendancePage />}
          {adminTab === "scores" && <ScoresPage />}
          {adminTab === "finance" && <FinancePage />}
          {adminTab === "reports" && <ReportsPage />}
          {adminTab === "feedbacks" && <FeedbackAdminPage />}
          {/* Tạm ẩn Kho học liệu mô phỏng cho đến khi hoàn thiện tài liệu chính thức */}
          {/* adminTab === "resources" && <LearningResourcesPage /> */}
          {adminTab === "vocab-games" && <VocabGamesAdminPage />}
          {adminTab === "discord-bot" && <DiscordBotAdminPage />}
          {adminTab === "staff" && <StaffManagementPage />}
          {(adminTab === "website-admin" || adminTab === "email-templates") && (
            <WebsiteAdminPage
              initialSubTab={adminTab === "email-templates" ? "email-templates" : "email-templates"}
            />
          )}
        </AdminLayout>
      </div>
    );
  }

  // Student Portal View (Default for students, or preview for admins/staff)
  return (
    <div className="relative min-h-screen flex flex-col">
      <DesktopTitleBar />
      <GlobalAnnouncementBanner />
      {isStaff && (
        <div className="bg-[#261e16] text-amber-100 px-4 py-2.5 flex items-center justify-between text-xs font-semibold shadow-md border-b border-[#c27803]/40 sticky top-0 z-50">
          <div className="flex items-center gap-2">
            <span className="text-amber-400">🛡️</span>
            <span className="font-heading font-medium tracking-wide">Bạn đang xem thử giao diện Học viên (Preview Mode)</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setViewMode("landing")}
              className="px-3 py-1 bg-stone-700 hover:bg-stone-600 text-white rounded-lg text-xs font-heading font-bold uppercase tracking-wider transition shadow-sm cursor-pointer"
            >
              🌐 Landing Page
            </button>
            <button
              onClick={() => setViewMode("admin")}
              className="px-3 py-1 bg-[#c27803] text-white hover:bg-[#92400e] rounded-lg text-xs font-heading font-bold uppercase tracking-wider transition shadow-sm cursor-pointer"
            >
              Quay lại Admin/Staff Dashboard →
            </button>
          </div>
        </div>
      )}
      <StudentLayout
        studentProfile={userProfile}
        onSwitchToAdminView={isStaff ? () => setViewMode("admin") : undefined}
        onViewLandingPage={() => setViewMode("landing")}
      >
        <StudentDashboard />
      </StudentLayout>
    </div>
  );
};

export const App = () => {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <AuthProvider>
          <SettingsProvider>
            <AppContent />
          </SettingsProvider>
        </AuthProvider>
      </LanguageProvider>
    </ThemeProvider>
  );
};

export default App;
