import React, { useState, useEffect, useRef } from "react";
import {
  MINI_PLACEMENT_TEST_QUESTIONS,
  PLACEMENT_LISTENING_CONVERSATION,
  getPlacementScoreEvaluation,
  TEACHER_PROFILE,
} from "../../data/portfolioData";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { db } from "../../config/firebase";
import { logActivity, logDebouncedPublicEvent, ACTION_TYPES } from "../../services/auditLogService";
import { sendEmailNotification } from "../../services/api";
import { PrivacyPolicyModal } from "../common/PrivacyPolicyModal";

// Helper to resolve asset paths for both Firebase root and GitHub Pages repository subpath
export const getAssetUrl = (path) => {
  if (!path) return "";
  if (path.startsWith("http")) return path;
  const clean = path.startsWith("/") ? path.slice(1) : path;
  const base =
    typeof window !== "undefined" && window.location.pathname.startsWith("/lms-toeic-mrnam")
      ? "/lms-toeic-mrnam"
      : "";
  return base ? `${base}/${clean}` : `/${clean}`;
};

// Official Audio File Path (52-second cut)
export const OFFICIAL_AUDIO_SRC = "/audio/TOEIC_Placement_Test_Listening_Full.wav";

const TARGET_GOAL_OPTIONS = [
  "Mất gốc / Căn bản (Mục tiêu 350 — 450+ TOEIC)",
  "Chuẩn đầu ra tốt nghiệp (Mục tiêu 500 — 600+ TOEIC)",
  "Bứt phá đi làm / Đa quốc gia (Mục tiêu 650 — 750+ TOEIC)",
  "Master TOEIC Thực chiến (Mục tiêu 800 — 900+ TOEIC)",
];

export const MiniPlacementTest = ({ onSelectConsultation, className = "" }) => {
  // Candidate Info State
  const [hasStarted, setHasStarted] = useState(false);
  const [candidateInfo, setCandidateInfo] = useState({
    fullName: "",
    phone: "",
    email: "",
    targetGoal: TARGET_GOAL_OPTIONS[1],
  });
  const [infoError, setInfoError] = useState("");
  const [consentGiven, setConsentGiven] = useState(false);
  const [showPrivacyModal, setShowPrivacyModal] = useState(false);

  // Quiz Navigation & Section Switcher ("listening" | "reading")
  const totalQuestions = MINI_PLACEMENT_TEST_QUESTIONS.length; // 17
  const [activeSection, setActiveSection] = useState("listening"); // "listening" | "reading"
  const [currentReadingIndex, setCurrentReadingIndex] = useState(10); // Index 10 to 16 for Reading

  // Independent array of 17 answers
  const [userAnswers, setUserAnswers] = useState(() =>
    Array.from({ length: totalQuestions }, () => ({ choiceIdx: null, text: "" }))
  );

  const [timeLeft, setTimeLeft] = useState(600); // 10 minutes (600s)
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);
  const [testResults, setTestResults] = useState(null);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [reviewFilter, setReviewFilter] = useState("all"); // 'all' | 'incorrect' | 'correct'

  // Audio Player State: Khóa tua sau khi bấm play + tối đa 2 lần nghe
  const MAX_LISTENS = 2;
  const audioRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [hasPlayed, setHasPlayed] = useState(false); // Once played, seeking is locked!
  const [listenCount, setListenCount] = useState(0); // 0 (chưa nghe), 1 (lần 1), 2 (lần 2)
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(52); // Exact 52 seconds audio
  const lastAllowedTimeRef = useRef(0);

  const isAudioAtEnd = currentTime >= (duration || 52) - 0.5;
  const isMaxListensReached = listenCount >= MAX_LISTENS && isAudioAtEnd;

  // Countdown Timer
  useEffect(() => {
    if (!hasStarted || isCompleted) return;

    if (timeLeft <= 0) {
      handleFinalSubmit();
      return;
    }

    const timer = setInterval(() => {
      setTimeLeft((prev) => prev - 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [hasStarted, isCompleted, timeLeft]);

  // Audio Event Listeners (Enforcing lock-seeking after play)
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const handleTimeUpdate = () => {
      lastAllowedTimeRef.current = audio.currentTime;
      setCurrentTime(audio.currentTime);
    };
    const handleLoadedMetadata = () => {
      if (audio.duration && !isNaN(audio.duration)) {
        setDuration(audio.duration);
      }
    };
    const handleEnded = () => setIsPlaying(false);
    const handlePause = () => setIsPlaying(false);
    const handlePlay = () => {
      setIsPlaying(true);
      setHasPlayed(true);
    };
    const handleSeeking = () => {
      // Khóa tua: if user attempts to seek forward or back after play, snap back
      if (hasPlayed && Math.abs(audio.currentTime - lastAllowedTimeRef.current) > 1) {
        audio.currentTime = lastAllowedTimeRef.current;
      }
    };

    audio.addEventListener("timeupdate", handleTimeUpdate);
    audio.addEventListener("loadedmetadata", handleLoadedMetadata);
    audio.addEventListener("ended", handleEnded);
    audio.addEventListener("pause", handlePause);
    audio.addEventListener("play", handlePlay);
    audio.addEventListener("seeking", handleSeeking);

    return () => {
      audio.removeEventListener("timeupdate", handleTimeUpdate);
      audio.removeEventListener("loadedmetadata", handleLoadedMetadata);
      audio.removeEventListener("ended", handleEnded);
      audio.removeEventListener("pause", handlePause);
      audio.removeEventListener("play", handlePlay);
      audio.removeEventListener("seeking", handleSeeking);
    };
  }, [hasStarted, hasPlayed]);

  const toggleAudio = () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (isPlaying) {
      audio.pause();
      return;
    }

    if (isAudioAtEnd) {
      if (listenCount >= MAX_LISTENS) return;
      // Start 2nd listen
      setListenCount(2);
      lastAllowedTimeRef.current = 0;
      audio.currentTime = 0;
      audio.play().then(() => {
        setIsPlaying(true);
        setHasPlayed(true);
      }).catch((e) => console.warn("[Audio] Playback notice:", e));
    } else {
      // First start or resume
      if (listenCount === 0) {
        setListenCount(1);
      }
      audio.play().then(() => {
        setIsPlaying(true);
        setHasPlayed(true);
      }).catch((e) => console.warn("[Audio] Playback notice:", e));
    }
  };

  const handleStartSecondListen = () => {
    const audio = audioRef.current;
    if (!audio || listenCount >= MAX_LISTENS) return;
    setListenCount(2);
    lastAllowedTimeRef.current = 0;
    audio.currentTime = 0;
    audio.play().then(() => {
      setIsPlaying(true);
      setHasPlayed(true);
    }).catch((e) => console.warn("[Audio] Playback notice:", e));
  };

  // Format time mm:ss
  const formatTime = (secs) => {
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  };

  // Start Test Handler
  const handleStartTest = (e) => {
    e.preventDefault();
    if (!candidateInfo.fullName.trim()) {
      setInfoError("Vui lòng nhập họ và tên của bạn để bắt đầu bài thi!");
      return;
    }
    if (!candidateInfo.phone.trim()) {
      setInfoError("Vui lòng nhập số điện thoại (Zalo) để nhận kết quả đánh giá!");
      return;
    }
    if (!consentGiven) {
      setInfoError("Vui lòng tích chọn đồng ý với điều khoản bảo vệ dữ liệu cá nhân (Luật 91/2025/QH15) trước khi bắt đầu bài thi!");
      return;
    }
    setInfoError("");
    setHasStarted(true);
    setActiveSection("listening");
    setCurrentReadingIndex(10);
    setTimeLeft(600);
    setUserAnswers(Array.from({ length: totalQuestions }, () => ({ choiceIdx: null, text: "" })));
    setIsCompleted(false);
    setTestResults(null);
    setHasPlayed(false);
    setListenCount(0);

    // Notify Zalo Bot immediately when student starts the Placement Test
    logDebouncedPublicEvent(
      `placement_start:${candidateInfo.phone.trim()}`,
      {
        action: ACTION_TYPES.PLACEMENT_TEST_START,
        resource: "placement_test",
        targetName: candidateInfo.fullName.trim(),
        details: `Thí sinh ${candidateInfo.fullName.trim()} (${candidateInfo.phone.trim()}) vừa bắt đầu làm bài Kiểm tra đầu vào TOEIC (17 câu).`,
        metadata: {
          candidateName: candidateInfo.fullName.trim(),
          phone: candidateInfo.phone.trim(),
          email: candidateInfo.email.trim(),
          targetGoal: candidateInfo.targetGoal,
          triggerSource: "Nút Bắt đầu làm bài Placement Test",
        },
      },
      60000
    );
  };

  // Handle direct text typing in Listening blanks (0 to 9)
  const handleListeningInputChange = (blankIdx, value) => {
    setUserAnswers((prev) => {
      const updated = [...prev];
      updated[blankIdx] = {
        choiceIdx: null,
        text: value,
      };
      return updated;
    });
  };

  // Handle option selection for Reading questions (10 to 16)
  const handleReadingSelectOption = (optIdx) => {
    setUserAnswers((prev) => {
      const updated = [...prev];
      const q = MINI_PLACEMENT_TEST_QUESTIONS[currentReadingIndex];
      updated[currentReadingIndex] = {
        choiceIdx: optIdx,
        text: q?.options?.[optIdx] || "",
      };
      return updated;
    });
  };

  // Calculate & Submit Test
  const handleFinalSubmit = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    setShowConfirmModal(false);

    if (audioRef.current) {
      audioRef.current.pause();
    }

    // 1. Calculate Score & Question-by-Question Results
    let correctCount = 0;
    const detailedResults = MINI_PLACEMENT_TEST_QUESTIONS.map((q, idx) => {
      const ansObj = userAnswers[idx] || { choiceIdx: null, text: "" };
      let isCorrect = false;

      if (q.section === "listening" && q.targetWord) {
        const typed = (ansObj.text || "").trim().toLowerCase();
        isCorrect = Boolean(typed && typed === q.targetWord.toLowerCase());
      } else {
        isCorrect = ansObj.choiceIdx === q.answer;
      }

      if (isCorrect) correctCount++;

      let userChoiceStr = "Chưa làm";
      if (q.section === "listening") {
        userChoiceStr = ansObj.text?.trim() || "Chưa điền";
      } else if (ansObj.choiceIdx !== null && ansObj.choiceIdx !== undefined) {
        userChoiceStr = `${String.fromCharCode(65 + ansObj.choiceIdx)} - ${q.options[ansObj.choiceIdx] || ""}`;
      }

      let correctChoiceStr = "";
      if (q.targetWord) {
        correctChoiceStr = `${q.targetWord} (${q.meaning || ""})`;
      } else {
        correctChoiceStr = `${String.fromCharCode(65 + q.answer)} - ${q.options[q.answer] || ""}`;
      }

      return {
        qNum: q.id,
        part: q.part,
        section: q.section,
        question: q.question,
        targetWord: q.targetWord || null,
        meaning: q.meaning || null,
        userChoiceIdx: ansObj.choiceIdx,
        userChoice: userChoiceStr,
        correctChoice: correctChoiceStr,
        isCorrect,
        explanation: q.explanation || "",
        tier: q.tier || "",
      };
    });

    const evaluation = getPlacementScoreEvaluation(correctCount);
    const timeSpent = Math.max(0, 600 - timeLeft);

    const resultPayload = {
      candidateName: candidateInfo.fullName.trim(),
      phone: candidateInfo.phone.trim(),
      email: candidateInfo.email.trim(),
      score: correctCount,
      totalQuestions,
      percentage: Math.round((correctCount / totalQuestions) * 100),
      evaluation,
      detailedResults,
      timeSpent,
    };

    setTestResults(resultPayload);

    // Save to localStorage for seamless Consultation form auto-fill
    try {
      localStorage.setItem("toeic_last_placement_result", JSON.stringify(resultPayload));
    } catch (e) {}

    // 2. Prepare HTML Email Notification for Teacher (dotuannamwork2809@gmail.com)
    const emailRecipient = TEACHER_PROFILE?.adminEmail || "dotuannamwork2809@gmail.com";
    const tableRowsHtml = detailedResults
      .map((r) => {
        const rowBg = r.isCorrect ? "#f0fdf4" : "#fef2f2";
        const statusText = r.isCorrect ? "✅ ĐÚNG" : "❌ SAI";
        const userColor = r.isCorrect ? "#15803d" : "#b91c1c";
        return `
          <tr style="background-color: ${rowBg}; border-bottom: 1px solid #e2e8f0;">
            <td style="padding: 10px 8px; text-align: center; font-weight: bold; color: #0f172a;">Câu ${r.qNum}</td>
            <td style="padding: 10px 8px; color: #334155;"><strong>${r.part}</strong></td>
            <td style="padding: 10px 8px; text-align: center; font-weight: bold; color: ${userColor}; font-size: 14px;">${r.userChoice}</td>
            <td style="padding: 10px 8px; text-align: center; font-weight: bold; color: #0284c7; font-size: 14px;">${r.correctChoice}</td>
            <td style="padding: 10px 8px; text-align: center; font-weight: bold; font-size: 13px;">${statusText}</td>
          </tr>
        `;
      })
      .join("");

    const emailHtmlBody = `
      <div style="font-family: 'Roboto', -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif; max-width: 650px; margin: 0 auto; background-color: #faf9f6; border: 1px solid #e7e5e4; border-radius: 20px; overflow: hidden; box-shadow: 0 4px 16px rgba(0,0,0,0.06);">
        <div style="background-color: #1c1610; padding: 26px 24px; text-align: center; border-bottom: 4px solid #c27803;">
          <h2 style="color: #ffffff; margin: 0 0 6px; font-size: 21px; font-weight: 800; letter-spacing: 0.5px;">TOEIC MR.NAM — HỆ THỐNG LMS</h2>
          <p style="color: #f59e0b; margin: 0; font-size: 13px; font-weight: 700; text-transform: uppercase; letter-spacing: 1px;">Thí Sinh Vừa Nộp Bài Mini Placement Test (17 Câu)</p>
        </div>
        
        <div style="padding: 24px;">
          <div style="background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 14px; padding: 18px 20px; margin-bottom: 20px;">
            <h3 style="margin: 0 0 12px; color: #0f172a; font-size: 15px; border-bottom: 2px solid #f8fafc; padding-bottom: 8px;">👤 Thông Tin Thí Sinh</h3>
            <table style="width: 100%; font-size: 14px; line-height: 1.6; border-collapse: collapse;">
              <tr><td style="padding: 5px 0; color: #64748b; width: 35%;">Họ và tên:</td><td style="padding: 5px 0; color: #0f172a; font-weight: bold; font-size: 15px;">${candidateInfo.fullName.trim()}</td></tr>
              <tr><td style="padding: 5px 0; color: #64748b;">Số điện thoại:</td><td style="padding: 5px 0; color: #0f172a; font-weight: bold;"><a href="tel:${candidateInfo.phone.trim()}" style="color: #0284c7; text-decoration: none;">${candidateInfo.phone.trim()}</a></td></tr>
              <tr><td style="padding: 5px 0; color: #64748b;">Email:</td><td style="padding: 5px 0; color: #0f172a; font-weight: bold;"><a href="mailto:${candidateInfo.email.trim()}" style="color: #0284c7; text-decoration: none;">${candidateInfo.email.trim() || "Chưa cung cấp"}</a></td></tr>
              <tr><td style="padding: 5px 0; color: #64748b;">Mục tiêu mong muốn:</td><td style="padding: 5px 0; color: #d97706; font-weight: bold;">${candidateInfo.targetGoal}</td></tr>
              <tr><td style="padding: 5px 0; color: #64748b;">Thời gian hoàn thành:</td><td style="padding: 5px 0; color: #0f172a;">${formatTime(timeSpent)} / 10 phút</td></tr>
              <tr><td style="padding: 5px 0; color: #64748b;">Thời điểm nộp:</td><td style="padding: 5px 0; color: #0f172a;">${new Date().toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })}</td></tr>
            </table>
          </div>

          <div style="background-color: #fefce8; border: 2px solid #f59e0b; border-radius: 14px; padding: 18px 20px; text-align: center; margin-bottom: 22px;">
            <div style="font-size: 12px; font-weight: 800; color: #92400e; text-transform: uppercase; letter-spacing: 0.5px;">Điểm Số & Xếp Lớp Năng Lực</div>
            <div style="font-size: 36px; font-weight: 900; color: #b45309; margin: 6px 0;">${correctCount} <span style="font-size: 18px; color: #78716c;">/ ${totalQuestions}</span></div>
            <div style="font-size: 14px; font-weight: bold; color: #0f172a; margin-bottom: 8px;">Độ chính xác: ${Math.round((correctCount / totalQuestions) * 100)}% • Trình độ ước tính: <span style="color: #0369a1;">${evaluation.range}</span></div>
            <div style="display: inline-block; background-color: #ffffff; border: 1px solid #fbbf24; border-radius: 8px; padding: 6px 14px; font-size: 13px; font-weight: bold; color: #78350f;">
              Khóa học đề xuất: ${evaluation.recommendedCourse}
            </div>
          </div>

          <div style="background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 14px; padding: 18px 20px; margin-bottom: 20px;">
            <h3 style="margin: 0 0 12px; color: #0f172a; font-size: 15px; border-bottom: 2px solid #f8fafc; padding-bottom: 8px;">📊 Chi Tiết Bài Làm 17 Câu</h3>
            <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
              <thead>
                <tr style="background-color: #f1f5f9; color: #475569; text-transform: uppercase; font-size: 11px;">
                  <th style="padding: 8px;">Câu</th>
                  <th style="padding: 8px; text-align: left;">Phần thi</th>
                  <th style="padding: 8px;">Thí sinh chọn</th>
                  <th style="padding: 8px;">Đáp án đúng</th>
                  <th style="padding: 8px;">Kết quả</th>
                </tr>
              </thead>
              <tbody>
                ${tableRowsHtml}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    // 3. Ultra-fast parallel execution: Firestore save + Zalo Bot trigger + Email dispatch
    Promise.allSettled([
      // Task A: Save Submission to Firestore: 'placement_test_submissions'
      addDoc(collection(db, "placement_test_submissions"), {
        candidateName: candidateInfo.fullName.trim(),
        phone: candidateInfo.phone.trim(),
        email: candidateInfo.email.trim(),
        targetGoal: candidateInfo.targetGoal,
        score: correctCount,
        totalQuestions,
        percentage: Math.round((correctCount / totalQuestions) * 100),
        tier: evaluation.range,
        recommendedCourse: evaluation.recommendedCourse,
        results: detailedResults,
        timeSpentSeconds: timeSpent,
        submittedAt: serverTimestamp(),
        createdAt: new Date().toISOString(),
        source: "landing_placement_test",
        zaloDispatched: true,
      }),

      // Task B: Write to Firestore 'activity_logs' to trigger Zalo Bot listener
      logActivity({
        action: ACTION_TYPES.PLACEMENT_TEST_SUBMISSION || "PLACEMENT_TEST_SUBMISSION",
        resource: "placement_test",
        targetName: candidateInfo.fullName.trim(),
        details: `Thí sinh ${candidateInfo.fullName.trim()} (SĐT: ${candidateInfo.phone.trim()}) vừa hoàn thành TOEIC Mini Placement Test: ${correctCount}/${totalQuestions} câu đúng (${evaluation.range}). Khóa học đề xuất: ${evaluation.recommendedCourse}`,
        metadata: {
          candidateName: candidateInfo.fullName.trim(),
          phone: candidateInfo.phone.trim(),
          email: candidateInfo.email.trim(),
          targetGoal: candidateInfo.targetGoal,
          score: correctCount,
          totalQuestions,
          percentage: Math.round((correctCount / totalQuestions) * 100),
          tier: evaluation.range,
          recommendedCourse: evaluation.recommendedCourse,
          results: detailedResults,
          timeSpentSeconds: timeSpent,
        },
      }),

      // Task C: Send HTML Email to dotuannamwork2809@gmail.com
      sendEmailNotification({
        to: emailRecipient,
        subject: `[LMS TOEIC] Thí sinh ${candidateInfo.fullName.trim()} vừa nộp bài Placement Test: ${correctCount}/${totalQuestions} câu (${evaluation.tier})`,
        htmlBody: emailHtmlBody,
        body: emailHtmlBody,
        senderName: "TOEIC MR.NAM LMS",
      }),
    ]).then((results) => {
      console.log("[PlacementTest] Async notification dispatches completed:", results);
    }).catch((dispatchErr) => {
      console.warn("[PlacementTest] Background dispatch warning:", dispatchErr);
    });

    // 4. Ultra-snappy transition (350ms): Smooth visual grading without blocking the user
    await new Promise((resolve) => setTimeout(resolve, 350));

    setIsSubmitting(false);
    setIsCompleted(true);
  };

  // Progress counters
  const answeredListeningCount = userAnswers
    .slice(0, 10)
    .filter((ans) => ans && ans.text && ans.text.trim().length > 0).length;

  const answeredReadingCount = userAnswers
    .slice(10, 17)
    .filter((ans) => ans && ans.choiceIdx !== null && ans.choiceIdx !== undefined).length;

  const totalAnsweredCount = answeredListeningCount + answeredReadingCount;
  const currentReadingQ = MINI_PLACEMENT_TEST_QUESTIONS[currentReadingIndex];

  return (
    <div
      className={`bg-[#18130E] text-white rounded-3xl border border-neutral-800 shadow-2xl overflow-hidden ${className}`}
    >
      {/* 1. INITIAL CANDIDATE FORM STATE */}
      {!hasStarted && (
        <div className="p-6 sm:p-8 md:p-12 max-w-2xl mx-auto space-y-8 text-white">
          <div className="text-center space-y-3">
            <span className="inline-flex items-center gap-2 px-3 py-1 bg-amber-500/20 text-amber-300 border border-amber-400/40 rounded-full text-xs font-heading font-black uppercase tracking-wider">
              <span>⚡</span> Khảo Sát Năng Lực Toàn Diện
            </span>
            <h3 className="text-2xl sm:text-3xl font-serif font-black text-white tracking-tight">
              BÀI TEST XẾP LỚP 10 PHÚT
            </h3>
            <p className="text-xs sm:text-sm text-neutral-300 font-medium leading-relaxed">
              Khảo sát 2 kỹ năng: <strong>Nghe điền từ trực tiếp (Part 3 Cloze - 10 chỗ trống)</strong> và{" "}
              <strong>Đọc hiểu & Ngữ pháp (Part 5 - 7: 7 câu)</strong>. Hệ thống tự động chấm điểm tức thì và gợi ý lộ trình bứt phá điểm số cùng Mr. Đỗ Tuấn Nam.
            </p>

            {/* Disclaimer Callout */}
            <div className="p-3.5 bg-amber-500/15 border border-amber-400/40 rounded-2xl flex items-center justify-center gap-2.5 text-xs text-amber-200 font-medium text-left">
              <span className="text-base shrink-0">ℹ️</span>
              <p className="leading-relaxed">
                <strong>Lưu ý quan trọng:</strong> Bài kiểm tra này chỉ mang tính chất tham khảo và đánh giá năng lực sơ bộ, không phải format bài thi tiêu chuẩn.
              </p>
            </div>
          </div>

          {/* Key Test Specs Badge */}
          <div className="grid grid-cols-3 gap-3 p-4 bg-[#231C16] rounded-2xl border border-neutral-800 text-center">
            <div className="space-y-0.5">
              <span className="text-[10px] uppercase font-bold text-neutral-400 block">Thời gian</span>
              <span className="text-sm sm:text-base font-black text-white font-mono">10 Phút</span>
            </div>
            <div className="space-y-0.5 border-x border-neutral-800">
              <span className="text-[10px] uppercase font-bold text-neutral-400 block">Số lượng</span>
              <span className="text-sm sm:text-base font-black text-amber-400 font-mono">17 Câu hỏi</span>
            </div>
            <div className="space-y-0.5">
              <span className="text-[10px] uppercase font-bold text-neutral-400 block">Kỹ năng</span>
              <span className="text-sm sm:text-base font-black text-white font-mono">LC + RC</span>
            </div>
          </div>

          {/* Form */}
          <form onSubmit={handleStartTest} className="space-y-4">
            {infoError && (
              <div className="p-3 bg-rose-950/80 border border-rose-500 rounded-xl text-rose-200 text-xs font-semibold animate-shake">
                {infoError}
              </div>
            )}

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-neutral-200 uppercase tracking-wider mb-1">
                  Họ và Tên <span className="text-rose-400">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ví dụ: Nguyễn Văn An"
                  value={candidateInfo.fullName}
                  onChange={(e) =>
                    setCandidateInfo((prev) => ({ ...prev, fullName: e.target.value }))
                  }
                  className="w-full px-4 py-2.5 bg-[#231C16] border border-neutral-700 rounded-xl text-sm text-white placeholder:text-neutral-500 font-medium focus:ring-2 focus:ring-amber-500 focus:border-amber-500 outline-hidden transition"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-neutral-200 uppercase tracking-wider mb-1">
                    Số Điện Thoại / Zalo <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="Ví dụ: 0912 345 678"
                    value={candidateInfo.phone}
                    onChange={(e) =>
                      setCandidateInfo((prev) => ({ ...prev, phone: e.target.value }))
                    }
                    className="w-full px-4 py-2.5 bg-[#231C16] border border-neutral-700 rounded-xl text-sm text-white placeholder:text-neutral-500 font-medium focus:ring-2 focus:ring-amber-500 focus:border-amber-500 outline-hidden transition font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-neutral-200 uppercase tracking-wider mb-1">
                    Email (Nhận kết quả)
                  </label>
                  <input
                    type="email"
                    placeholder="email@example.com"
                    value={candidateInfo.email}
                    onChange={(e) =>
                      setCandidateInfo((prev) => ({ ...prev, email: e.target.value }))
                    }
                    className="w-full px-4 py-2.5 bg-[#231C16] border border-neutral-700 rounded-xl text-sm text-white placeholder:text-neutral-500 font-medium focus:ring-2 focus:ring-amber-500 focus:border-amber-500 outline-hidden transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-neutral-200 uppercase tracking-wider mb-1">
                  Mục Tiêu Điểm Số TOEIC Của Bạn
                </label>
                <select
                  value={candidateInfo.targetGoal}
                  onChange={(e) =>
                    setCandidateInfo((prev) => ({ ...prev, targetGoal: e.target.value }))
                  }
                  className="w-full px-4 py-2.5 bg-[#231C16] border border-neutral-700 rounded-xl text-sm text-white font-semibold focus:ring-2 focus:ring-amber-500 focus:border-amber-500 outline-hidden transition"
                >
                  {TARGET_GOAL_OPTIONS.map((goal, idx) => (
                    <option key={idx} value={goal} className="bg-[#1C1610] text-white">
                      {goal}
                    </option>
                  ))}
                </select>
              </div>

              {/* Consent Checkbox compliant with Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 */}
              <div className="p-3.5 bg-[#231C16] border border-neutral-700 rounded-2xl space-y-2">
                <label className="flex items-start gap-3 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={consentGiven}
                    onChange={(e) => {
                      setConsentGiven(e.target.checked);
                      if (e.target.checked && infoError.includes("đồng ý")) setInfoError("");
                    }}
                    className="mt-0.5 w-4 h-4 text-amber-500 border-neutral-600 rounded focus:ring-amber-400 cursor-pointer shrink-0 bg-neutral-900"
                  />
                  <span className="text-xs text-neutral-200 leading-relaxed font-medium">
                    Tôi đồng ý cung cấp thông tin để phục vụ chấm điểm và nhận phân tích lộ trình học TOEIC từ Mr. Đỗ Tuấn Nam (tuân thủ <strong>Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15</strong>).
                  </span>
                </label>
                <div className="text-[11px] text-neutral-400 pl-7 flex flex-wrap items-center gap-2">
                  <span>🔒 Thông tin được bảo mật tuyệt đối, không chia sẻ cho bên thứ ba.</span>
                  <button
                    type="button"
                    onClick={() => setShowPrivacyModal(true)}
                    className="text-amber-400 underline font-bold hover:text-amber-300 cursor-pointer"
                  >
                    Xem chính sách bảo mật
                  </button>
                </div>
              </div>
            </div>

            <div className="pt-3">
              <button
                type="submit"
                className="w-full py-4 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-heading font-black text-sm uppercase tracking-wider rounded-xl shadow-lg hover:shadow-amber-500/25 transition-all transform hover:-translate-y-0.5 cursor-pointer flex items-center justify-center gap-2"
              >
                <span>Bắt Đầu Làm Bài Thi (10 Phút)</span>
                <span className="text-lg">→</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 2. QUIZ IN-PROGRESS STATE */}
      {hasStarted && !isCompleted && (
        <div className="p-4 sm:p-6 md:p-8 space-y-6">
          {/* Top Sticky Header: Timer & Actions */}
          <div className="bg-neutral-900 text-white p-4 rounded-2xl shadow-md flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-400 font-bold text-lg">
                ⏱️
              </div>
              <div>
                <span className="text-[11px] uppercase tracking-wider text-neutral-400 font-bold block">
                  Thời Gian Còn Lại
                </span>
                <span
                  className={`text-xl sm:text-2xl font-mono font-black tracking-wider ${
                    timeLeft < 90 ? "text-rose-400 animate-pulse" : "text-amber-400"
                  }`}
                >
                  {formatTime(timeLeft)}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-4 text-xs">
              <div className="hidden sm:block text-right">
                <span className="text-neutral-400 block font-semibold">Tiến độ hoàn thành</span>
                <span className="font-bold text-emerald-400">
                  {totalAnsweredCount} / {totalQuestions} câu đã làm
                </span>
              </div>

              <button
                type="button"
                onClick={() => setShowConfirmModal(true)}
                className="px-5 py-2.5 bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 text-white font-heading font-black text-xs uppercase tracking-wider rounded-xl shadow-md transition cursor-pointer"
              >
                Nộp Bài Thi
              </button>
            </div>
          </div>

          {/* Section Navigation Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-800 pb-2">
            <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 w-full sm:w-auto">
              <button
                type="button"
                onClick={() => setActiveSection("listening")}
                className={`flex-1 sm:flex-initial px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl text-xs font-heading font-black uppercase tracking-wider transition cursor-pointer flex items-center justify-center gap-1.5 sm:gap-2 ${
                  activeSection === "listening"
                    ? "bg-amber-500 text-slate-950 shadow-md ring-2 ring-amber-300"
                    : "bg-neutral-800 hover:bg-neutral-700 text-neutral-300 border border-neutral-700"
                }`}
              >
                <span>🎧</span>
                <span>Phần 1: Nghe</span>
                <span className="px-1.5 py-0.5 rounded-md bg-black/30 text-[10px] font-mono text-inherit">
                  {answeredListeningCount}/10
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActiveSection("reading")}
                className={`flex-1 sm:flex-initial px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl text-xs font-heading font-black uppercase tracking-wider transition cursor-pointer flex items-center justify-center gap-1.5 sm:gap-2 ${
                  activeSection === "reading"
                    ? "bg-amber-500 text-slate-950 shadow-md ring-2 ring-amber-300"
                    : "bg-neutral-800 hover:bg-neutral-700 text-neutral-300 border border-neutral-700"
                }`}
              >
                <span>📖</span>
                <span>Phần 2: Đọc</span>
                <span className="px-1.5 py-0.5 rounded-md bg-black/30 text-[10px] font-mono text-inherit">
                  {answeredReadingCount}/7
                </span>
              </button>
            </div>

            <span className="text-xs text-neutral-400 font-medium hidden sm:inline">
              Tổng số: {totalAnsweredCount}/{totalQuestions} câu
            </span>
          </div>

          {/* =========================================================================
              SECTION 1: LISTENING CLOZE (AUDIO WITH LOCKED SEEKING + INLINE INPUTS)
              ========================================================================= */}
          {activeSection === "listening" && (
            <div className="space-y-6">
              {/* Audio Player Card with LOCKED SEEKING + MAXIMUM 2 LISTENS */}
              <div className="bg-[#1C1610] text-white p-4 sm:p-5 rounded-2xl border border-amber-500/40 space-y-3 shadow-md">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-800 pb-2.5">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-1 bg-amber-500 text-slate-950 font-black text-xs uppercase tracking-wider rounded-md">
                      🎧 Listening Audio
                    </span>
                    <span className="text-xs text-neutral-200 font-semibold">
                      Part 3: Đoạn Đối Thoại Hội Thoại (52 Giây)
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold border ${
                      listenCount === 0
                        ? "bg-neutral-800 text-neutral-300 border-neutral-700"
                        : listenCount === 1
                        ? "bg-amber-500/20 text-amber-300 border-amber-400/40"
                        : isAudioAtEnd
                        ? "bg-rose-500/20 text-rose-300 border-rose-400/40"
                        : "bg-amber-500/20 text-amber-300 border-amber-400/40"
                    }`}>
                      {listenCount === 0 && "Lượt nghe: 0 / 2"}
                      {listenCount === 1 && "Lượt nghe: 1 / 2"}
                      {listenCount === 2 && (isAudioAtEnd ? "Đã hết 2 / 2 lượt" : "Lượt nghe: 2 / 2 (Lượt cuối)")}
                    </span>
                    <div className="text-xs font-mono text-neutral-300">
                      <span>{formatTime(currentTime)}</span>
                      <span>/</span>
                      <span>{duration ? formatTime(duration) : "00:52"}</span>
                    </div>
                  </div>
                </div>

                {/* Hidden HTML5 Audio Element */}
                <audio
                  ref={audioRef}
                  src={getAssetUrl(OFFICIAL_AUDIO_SRC)}
                  preload="metadata"
                />

                {/* Notice: Audio Info & Locked Seeking Disclaimer */}
                <div className="px-3.5 py-2.5 bg-amber-500/15 border border-amber-400/40 rounded-xl text-xs text-amber-200 font-medium flex items-start gap-2.5">
                  <span className="text-amber-400 shrink-0 mt-0.5 text-base">ℹ️</span>
                  <div className="leading-relaxed space-y-1">
                    <p>
                      <strong>Quy định bài nghe:</strong> Bạn được nghe <strong>tối đa 2 lần</strong> toàn bộ đoạn hội thoại 52 giây. Tính năng tua âm thanh bị <strong>khóa tuyệt đối (🔒 Khóa tua)</strong> theo quy chế thi.
                    </p>
                    <p className="text-[11px] text-amber-300 font-normal">
                      {listenCount === 0 && "👉 Bấm nút bên dưới để bắt đầu Lượt nghe 1 (1/2)."}
                      {listenCount === 1 && !isAudioAtEnd && "🎧 Đang phát Lượt nghe 1 (1/2). Khi nghe xong bạn có thể bấm phát lại Lần 2 (lượt cuối)."}
                      {listenCount === 1 && isAudioAtEnd && "✅ Bạn đã hoàn thành Lượt nghe 1. Bấm nút bên dưới để nghe Lần 2 (lượt cuối cùng)."}
                      {listenCount === 2 && !isAudioAtEnd && "⚠️ Đang phát Lượt nghe 2 (2/2 - Lượt cuối cùng)."}
                      {listenCount >= 2 && isAudioAtEnd && "🔒 Bạn đã sử dụng hết 2/2 lượt nghe cho phép. Vui lòng kiểm tra lại 10 ô trống và chuyển sang Phần 2."}
                    </p>
                  </div>
                </div>

                {/* Player Controls Bar */}
                <div className="flex flex-col sm:flex-row items-center gap-3 pt-1">
                  <div className="flex items-center gap-2 w-full sm:w-auto">
                    <button
                      type="button"
                      disabled={isMaxListensReached}
                      onClick={toggleAudio}
                      className={`w-full sm:w-auto px-6 py-2.5 rounded-xl font-heading font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition cursor-pointer shadow-sm shrink-0 ${
                        isMaxListensReached
                          ? "bg-neutral-800 text-neutral-500 border border-neutral-700 cursor-not-allowed opacity-60"
                          : isPlaying
                          ? "bg-amber-600 hover:bg-amber-700 text-white"
                          : listenCount === 1 && isAudioAtEnd
                          ? "bg-amber-500 hover:bg-amber-600 text-slate-950 font-black shadow-lg animate-pulse"
                          : "bg-neutral-800 hover:bg-neutral-700 text-neutral-100"
                      }`}
                    >
                      <span>
                        {isMaxListensReached && "🔒 Đã Hết 2 Lượt Nghe"}
                        {!isMaxListensReached && isPlaying && "⏸ Tạm Dừng"}
                        {!isMaxListensReached && !isPlaying && listenCount === 0 && "▶ Bật Âm Thanh Nghe (Lần 1 / 2)"}
                        {!isMaxListensReached && !isPlaying && listenCount === 1 && !isAudioAtEnd && "▶ Tiếp Tục Nghe (Lần 1 / 2)"}
                        {!isMaxListensReached && !isPlaying && listenCount === 1 && isAudioAtEnd && "🔄 Phát Lại Lần 2 (Lượt Cuối)"}
                        {!isMaxListensReached && !isPlaying && listenCount === 2 && !isAudioAtEnd && "▶ Tiếp Tục Nghe (Lần 2 / 2)"}
                      </span>
                    </button>

                    {/* Secondary early restart if user wishes to use second attempt early */}
                    {listenCount === 1 && !isAudioAtEnd && currentTime > 3 && (
                      <button
                        type="button"
                        onClick={handleStartSecondListen}
                        className="text-[11px] font-bold text-amber-400 hover:text-amber-300 underline cursor-pointer shrink-0"
                        title="Bắt đầu lượt nghe thứ 2 từ đầu"
                      >
                        Phát lại lượt 2 ↺
                      </button>
                    )}
                  </div>

                  {/* Non-scrubbable Visual Progress Bar (KHÓA TUA TUYỆT ĐỐI) */}
                  <div className="w-full flex items-center gap-3">
                    <div
                      className="flex-1 h-3 bg-neutral-800 rounded-full overflow-hidden p-0.5 border border-neutral-700/80 relative select-none"
                      title={hasPlayed ? "Tính năng tua audio đã bị khóa trong bài kiểm tra" : "Tiến độ bài nghe"}
                    >
                      <div
                        className="h-full bg-gradient-to-r from-amber-500 to-amber-400 rounded-full transition-all duration-150 ease-linear"
                        style={{ width: `${Math.min(100, (currentTime / (duration || 52)) * 100)}%` }}
                      />
                    </div>
                    {hasPlayed && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-400 shrink-0 bg-neutral-800 px-2.5 py-1 rounded-md border border-neutral-700">
                        🔒 Khóa tua
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* LISTENING CONVERSATION BOX WITH DIRECT INLINE INPUTS (DARK THEME + WHITE TEXT) */}
              <div className="bg-[#1C1610] text-white border-2 border-amber-500/50 rounded-3xl p-5 sm:p-7 space-y-5 shadow-2xl">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-800 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xl">💬</span>
                    <div>
                      <h4 className="font-heading font-black text-sm sm:text-base text-white uppercase tracking-wide">
                        Đoạn Đối Thoại Hội Thoại — Điền Từ Trực Tiếp Vào 10 Chỗ Trống
                      </h4>
                      <p className="text-xs text-neutral-300">
                        Gõ từ tiếng Anh bạn nghe được vào ô tương ứng trong từng câu thoại (có thể nhấn phím <strong>Tab</strong> để chuyển nhanh sang chỗ trống tiếp theo):
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-mono font-bold text-amber-300 bg-amber-500/20 px-3 py-1 rounded-full border border-amber-400/40 shrink-0">
                    Đã điền: {answeredListeningCount} / 10 từ
                  </span>
                </div>

                {/* 10 Dialogue Lines with Inline Text Input Fields */}
                <div className="space-y-3.5 font-sans text-xs sm:text-sm text-white leading-loose">
                  {PLACEMENT_LISTENING_CONVERSATION.map((item) => {
                    const blankIdx = item.blankNum - 1;
                    const parts = item.text.split(`(${item.blankNum}) ________`);
                    const val = userAnswers[blankIdx]?.text || "";

                    return (
                      <div
                        key={item.blankNum}
                        className="p-3.5 sm:p-4 rounded-2xl bg-[#282017] border border-[#3E3224] shadow-sm hover:border-amber-500/60 transition-all flex flex-col sm:flex-row items-start gap-2.5 sm:gap-3"
                      >
                        <div className="shrink-0 flex items-center gap-1.5 mt-0.5">
                          <span className="font-heading font-black text-xs px-2.5 py-1 bg-amber-500 text-slate-950 rounded-lg shadow-xs">
                            {item.speakerName}
                          </span>
                        </div>

                        <div className="flex-1 leading-loose text-white font-medium text-xs sm:text-sm">
                          <span className="text-white">{parts[0]}</span>
                          <span className="inline-flex items-center mx-1.5 align-baseline">
                            <span className="text-xs font-mono font-black text-amber-400 bg-neutral-900 px-2.5 py-1 rounded-l-xl border-y border-l border-amber-500/60 select-none">
                              ({item.blankNum})
                            </span>
                            <input
                              type="text"
                              id={`blank-input-${item.blankNum}`}
                              placeholder="gõ từ..."
                              value={val}
                              autoComplete="off"
                              spellCheck="false"
                              autoCorrect="off"
                              autoCapitalize="none"
                              onChange={(e) => handleListeningInputChange(blankIdx, e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter" && item.blankNum < 10) {
                                  const nextInput = document.getElementById(`blank-input-${item.blankNum + 1}`);
                                  if (nextInput) nextInput.focus();
                                }
                              }}
                              className={`w-28 sm:w-44 px-2.5 sm:px-3 py-1 text-xs sm:text-sm font-bold font-mono text-center rounded-r-xl border-y border-r outline-hidden transition shadow-inner focus:ring-2 focus:ring-amber-400 ${
                                val.trim()
                                  ? "border-emerald-400 bg-emerald-950 text-emerald-200"
                                  : "border-amber-500/60 bg-[#16120D] text-white placeholder:text-neutral-500 focus:border-amber-400"
                              }`}
                            />
                          </span>
                          <span className="text-white">{parts[1]}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Navigation CTA: Proceed to Section 2 Reading */}
                <div className="pt-4 border-t border-neutral-800 flex flex-col sm:flex-row items-center justify-between gap-3">
                  <span className="text-xs text-neutral-400 font-medium">
                    * Bạn có thể quay lại sửa các từ nghe bất kỳ lúc nào trước khi nộp bài.
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveSection("reading");
                      setCurrentReadingIndex(10);
                    }}
                    className="w-full sm:w-auto px-6 py-3 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-heading font-black text-xs uppercase tracking-wider rounded-xl shadow-md transition cursor-pointer flex items-center justify-center gap-2"
                  >
                    <span>Chuyển Sang Phần 2: Đọc Hiểu (Câu 11 — 17)</span>
                    <span className="text-base">→</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* =========================================================================
              SECTION 2: READING COMPREHENSION (QUESTIONS 11 — 17: PART 5, 6, 7)
              ========================================================================= */}
          {activeSection === "reading" && (
            <div className="space-y-6">
              {/* Reading Questions Jump Palette (11 to 17) */}
              <div className="p-4 bg-[#1C1610] rounded-2xl border border-neutral-800 space-y-2 text-white">
                <div className="flex items-center justify-between text-xs font-bold text-neutral-200">
                  <span>Phần 2: Đọc Hiểu & Ngữ Pháp (Câu 11 — 17):</span>
                  <span className="text-neutral-400 font-normal">
                    {answeredReadingCount}/7 câu đã chọn
                  </span>
                </div>

                <div className="flex flex-wrap gap-2">
                  {MINI_PLACEMENT_TEST_QUESTIONS.slice(10, 17).map((q, qSubIdx) => {
                    const qIdx = 10 + qSubIdx;
                    const isCurrent = qIdx === currentReadingIndex;
                    const isAnswered =
                      userAnswers[qIdx]?.choiceIdx !== null &&
                      userAnswers[qIdx]?.choiceIdx !== undefined;

                    let pillStyle = "bg-neutral-800 text-neutral-300 border-neutral-700 hover:bg-neutral-700";
                    if (isAnswered) {
                      pillStyle = "bg-emerald-950 text-emerald-300 border-emerald-600 font-bold";
                    }
                    if (isCurrent) {
                      pillStyle =
                        "bg-amber-500 text-slate-950 border-amber-400 font-black shadow-md ring-2 ring-amber-300";
                    }

                    return (
                      <button
                        key={q.id}
                        type="button"
                        onClick={() => setCurrentReadingIndex(qIdx)}
                        className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl border text-xs font-heading transition-all cursor-pointer flex items-center justify-center ${pillStyle}`}
                        title={`Câu ${q.id} (${q.part})`}
                      >
                        {q.id}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Current Reading Question Card */}
              <div className="border-2 border-amber-500/40 rounded-3xl p-5 sm:p-7 space-y-6 bg-[#1C1610] text-white shadow-xl">
                {/* Header: Part badge & Question Number */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-800 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="px-3 py-1 bg-amber-500 text-slate-950 font-heading font-black text-xs uppercase tracking-wider rounded-lg">
                      {currentReadingQ.part}
                    </span>
                    <span className="text-xs font-bold text-amber-300 bg-amber-500/20 px-2.5 py-0.5 rounded-full border border-amber-400/40">
                      {currentReadingQ.tier}
                    </span>
                  </div>

                  <span className="text-xs text-neutral-400 font-mono font-bold">
                    Câu {currentReadingIndex + 1} / {totalQuestions}
                  </span>
                </div>

                {/* Part 6 & 7: Reading Passage Text */}
                {currentReadingQ.passage && (
                  <div className="p-5 bg-[#120F0C] rounded-2xl border border-neutral-800 font-mono text-xs sm:text-sm text-neutral-100 leading-relaxed whitespace-pre-wrap max-h-72 overflow-y-auto">
                    {currentReadingQ.passage}
                  </div>
                )}

                {/* Question Stem */}
                <div className="p-4 bg-[#282017] rounded-2xl border border-[#3E3224]">
                  <p className="font-heading font-bold text-white text-sm sm:text-base leading-relaxed">
                    {currentReadingQ.question}
                  </p>
                </div>

                {/* Multiple-Choice Options */}
                <div className="space-y-3">
                  <div className="text-xs font-bold text-neutral-300 uppercase tracking-wider">
                    Chọn đáp án đúng (A, B, C, D):
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {currentReadingQ.options.map((option, optIdx) => {
                      const letter = String.fromCharCode(65 + optIdx);
                      const isSelected = userAnswers[currentReadingIndex]?.choiceIdx === optIdx;

                      let optClass =
                        "bg-[#282017] border-2 border-[#3E3224] hover:border-amber-500/60 hover:bg-[#32281d] text-white";
                      if (isSelected) {
                        optClass =
                          "bg-amber-500/20 border-2 border-amber-400 text-amber-200 font-bold shadow-md";
                      }

                      return (
                        <button
                          key={optIdx}
                          type="button"
                          onClick={() => handleReadingSelectOption(optIdx)}
                          className={`w-full text-left p-4 rounded-xl border text-sm transition-all flex items-center justify-between cursor-pointer ${optClass}`}
                        >
                          <div className="flex items-center gap-3">
                            <span
                              className={`w-8 h-8 rounded-lg flex items-center justify-center font-mono font-black text-xs ${
                                isSelected
                                  ? "bg-amber-500 text-slate-950 shadow-xs"
                                  : "bg-neutral-800 text-amber-300"
                              }`}
                            >
                              {letter}
                            </span>
                            <span className={`font-semibold ${isSelected ? "text-amber-200" : "text-white"}`}>
                              {option}
                            </span>
                          </div>

                          {isSelected && (
                            <span className="w-5 h-5 rounded-full bg-amber-500 text-slate-950 flex items-center justify-center text-xs font-bold shrink-0">
                              ✓
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Previous / Next Controls */}
                <div className="flex items-center justify-between pt-4 border-t border-neutral-800">
                  {currentReadingIndex === 10 ? (
                    <button
                      type="button"
                      onClick={() => setActiveSection("listening")}
                      className="px-5 py-2.5 bg-neutral-800 hover:bg-neutral-700 text-neutral-200 font-heading font-bold text-xs uppercase tracking-wider rounded-xl transition cursor-pointer border border-neutral-700"
                    >
                      ← Về Phần 1: Nghe Điền Từ
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setCurrentReadingIndex((prev) => Math.max(10, prev - 1))}
                      className="px-5 py-2.5 bg-neutral-800 hover:bg-neutral-700 text-neutral-200 font-heading font-bold text-xs uppercase tracking-wider rounded-xl transition cursor-pointer border border-neutral-700"
                    >
                      ← Câu Trước
                    </button>
                  )}

                  {currentReadingIndex < totalQuestions - 1 ? (
                    <button
                      type="button"
                      onClick={() => setCurrentReadingIndex((prev) => Math.min(totalQuestions - 1, prev + 1))}
                      className="px-6 py-2.5 bg-white hover:bg-neutral-200 text-neutral-950 font-heading font-black text-xs uppercase tracking-wider rounded-xl transition cursor-pointer shadow-md"
                    >
                      Câu Tiếp Theo →
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => setShowConfirmModal(true)}
                      className="px-6 py-2.5 bg-amber-500 hover:bg-amber-600 disabled:opacity-50 disabled:cursor-not-allowed text-slate-950 font-heading font-black text-xs uppercase tracking-wider rounded-xl shadow-md transition cursor-pointer"
                    >
                      {isSubmitting ? "Đang Nộp Bài..." : "Xem Lại & Nộp Bài →"}
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 3. CONFIRMATION MODAL BEFORE SUBMISSION */}
      {showConfirmModal && !isSubmitting && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto">
          <div className="bg-[#1C1610] text-white rounded-3xl p-5 sm:p-8 max-w-md w-full shadow-2xl border border-neutral-800 space-y-5 sm:space-y-6 animate-scaleUp text-center max-h-[92vh] overflow-y-auto my-auto">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-2xl text-amber-400">
              📝
            </div>

            <div className="space-y-2">
              <h4 className="text-xl font-heading font-black text-white">
                Xác Nhận Nộp Bài Thi
              </h4>
              <p className="text-sm text-neutral-300">
                Bạn đã hoàn thành <strong>{totalAnsweredCount}</strong> / {totalQuestions} câu hỏi.
                {totalAnsweredCount < totalQuestions && (
                  <span className="block mt-1 text-rose-400 font-bold text-xs">
                    ⚠️ Còn {totalQuestions - totalAnsweredCount} câu chưa điền hoặc chưa chọn đáp án. Các câu chưa làm sẽ tính là 0 điểm.
                  </span>
                )}
              </p>
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setShowConfirmModal(false)}
                className="flex-1 py-3 bg-neutral-800 hover:bg-neutral-700 text-neutral-200 font-bold text-xs uppercase tracking-wider rounded-xl transition cursor-pointer border border-neutral-700"
              >
                Tiếp tục làm bài
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleFinalSubmit}
                className="flex-1 py-3 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-heading font-black text-xs uppercase tracking-wider rounded-xl shadow-lg transition cursor-pointer"
              >
                {isSubmitting ? "Đang Chấm Điểm..." : "Nộp Bài Ngay"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 3.1. SUBMISSION LOADING POPUP MODAL (Ngăn học viên bấm nộp lần 2) */}
      {isSubmitting && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 backdrop-blur-md p-4 select-none">
          <div className="bg-[#1C1610] text-white rounded-3xl p-6 sm:p-8 max-w-sm w-full shadow-2xl border-2 border-amber-500/60 text-center space-y-5 animate-scaleUp">
            {/* Animated Loading Ring & Icon */}
            <div className="relative w-20 h-20 mx-auto flex items-center justify-center">
              <div className="absolute inset-0 rounded-full border-4 border-amber-500/20 border-t-amber-400 animate-spin"></div>
              <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-400/40 flex items-center justify-center text-2xl text-amber-400 shadow-inner">
                ⏳
              </div>
            </div>

            <div className="space-y-2">
              <h4 className="text-lg font-heading font-black text-white tracking-wide uppercase">
                Đang Chấm Điểm & Phân Tích
              </h4>
              <p className="text-xs text-neutral-300 leading-relaxed font-medium">
                Hệ thống đang đối chiếu đáp án, tổng hợp kết quả chi tiết và ghi nhận vào hệ thống của Mr. Đỗ Tuấn Nam.
              </p>
            </div>

            {/* Visual Pulse Badge */}
            <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-amber-500/15 border border-amber-400/40 rounded-full text-[11px] font-bold text-amber-300">
              <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping"></span>
              <span>Vui lòng đợi trong giây lát...</span>
            </div>

            <p className="text-[11px] text-neutral-500 italic">
              * Vui lòng không đóng trình duyệt hoặc tải lại trang trong khi nộp bài.
            </p>
          </div>
        </div>
      )}

      {/* 4. COMPLETED RESULTS STATE */}
      {isCompleted && testResults && (
        <div className="p-6 md:p-10 space-y-8 animate-fadeIn text-white">
          {/* Header Badge */}
          <div className="text-center space-y-3">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-500/20 text-emerald-300 font-extrabold text-xs uppercase tracking-wider rounded-full border border-emerald-400/40">
              <span>✓</span> Hoàn Thành TOEIC Mini Placement Test
            </span>
            <h3 className="text-2xl sm:text-3xl font-heading font-black text-white">
              Bảng Đánh Giá Năng Lực & Phân Tích Lộ Trình
            </h3>
            <p className="text-xs sm:text-sm text-neutral-300 font-medium max-w-lg mx-auto">
              Thí sinh: <strong className="text-white">{candidateInfo.fullName}</strong> • SĐT: <strong className="text-white">{candidateInfo.phone}</strong> • Thời gian làm bài: <strong className="text-amber-400">{formatTime(testResults.timeSpent)}</strong>
            </p>
          </div>

          {/* Score & Evaluation Grid (Balanced & Symmetrical Alignment) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-2xl mx-auto items-stretch">
            {/* Box 1: Tổng Điểm Đạt Được */}
            <div className="p-6 bg-[#231C16] rounded-2xl border border-neutral-800 text-center flex flex-col justify-between items-center shadow-md space-y-3 min-h-[175px]">
              <span className="text-xs uppercase tracking-wider font-extrabold text-neutral-400">
                Tổng Điểm Đạt Được
              </span>
              <div className="my-auto py-2">
                <div className="text-3xl sm:text-4xl font-heading font-black text-amber-400 leading-none">
                  {testResults.score} <span className="text-lg sm:text-xl text-neutral-500 font-normal">/ {totalQuestions}</span>
                </div>
              </div>
              <p className="text-xs text-neutral-300 font-bold">
                Độ chính xác: {testResults.percentage}%
              </p>
            </div>

            {/* Box 2: Trình Độ Ước Tính */}
            <div className="p-6 bg-[#231C16] rounded-2xl border border-neutral-800 text-center flex flex-col justify-between items-center shadow-md space-y-3 min-h-[175px]">
              <span className="text-xs uppercase tracking-wider font-extrabold text-neutral-400">
                Trình Độ Ước Tính
              </span>
              <div className="my-auto py-2 space-y-1">
                <div className="text-2xl sm:text-3xl font-heading font-black text-amber-400 tracking-tight leading-tight">
                  {testResults.evaluation.range.split("(")[0].trim()}
                </div>
                <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-neutral-400 bg-neutral-900/80 px-2.5 py-0.5 rounded-md border border-neutral-800">
                  {testResults.evaluation.tier.includes("Tier") ? testResults.evaluation.tier : `${testResults.evaluation.tier} Tier`}
                </span>
              </div>
              <p className="text-xs text-neutral-300 font-bold truncate max-w-full" title={testResults.evaluation.recommendedCourse}>
                Khóa đề xuất: {testResults.evaluation.recommendedCourse.split("(")[0].trim()}
              </p>
            </div>
          </div>

          {/* Teacher Recommendation Box */}
          <div className="p-5 bg-amber-500/15 rounded-2xl border border-amber-400/40 text-xs sm:text-sm space-y-2 max-w-2xl mx-auto">
            <div className="flex items-center gap-2 text-amber-300 font-bold font-heading text-sm">
              <span>🎯</span>
              <span className="uppercase tracking-wider">
                Nhận xét & Lộ trình đề xuất từ Mr. Đỗ Tuấn Nam (Thạc sĩ Ngôn ngữ Anh • TOEIC Trainer):
              </span>
            </div>
            <p className="text-neutral-200 font-medium leading-relaxed">
              {testResults.evaluation.desc}
            </p>
            <p className="text-neutral-400 italic text-xs pt-1 border-t border-amber-400/30">
              * Toàn bộ kết quả và chi tiết câu làm bài của bạn đã được chuyển thẳng tới Mr. Đỗ Tuấn Nam qua Email và hệ thống Zalo Bot điều hành.
            </p>
          </div>

          {/* Download Word DOCX Transcript CTA */}
          <div className="max-w-2xl mx-auto p-4 bg-sky-950/50 border-2 border-sky-600/60 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-3 text-left">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-sky-600 text-white flex items-center justify-center font-bold text-xl shrink-0">
                📄
              </div>
              <div>
                <h5 className="font-heading font-black text-xs sm:text-sm text-white">
                  Tải Bản Word Transcript & Đáp Án Giải Thích Chi Tiết
                </h5>
                <p className="text-[11px] text-sky-200">
                  Bao gồm đoạn hội thoại song ngữ Part 3 điền từ, đáp án 10 từ vựng và giải thích Part 5 - 7 (.docx)
                </p>
              </div>
            </div>
            <a
              href={getAssetUrl("/TOEIC_Placement_Test_Listening_Transcript.docx")}
              download="TOEIC_Placement_Test_Listening_Transcript.docx"
              className="px-4 py-2.5 bg-sky-600 hover:bg-sky-500 text-white font-heading font-black text-xs uppercase tracking-wider rounded-xl shadow-xs transition whitespace-nowrap"
            >
              Tải File Word ↓
            </a>
          </div>

          {/* Question Review Section with Filter */}
          <div className="max-w-3xl mx-auto space-y-4 pt-4 border-t border-neutral-800">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h4 className="font-heading font-black text-white text-base">
                Chi Tiết Đáp Án & Lời Giải {totalQuestions} Câu
              </h4>
              <div className="flex items-center gap-1.5 text-xs">
                <button
                  type="button"
                  onClick={() => setReviewFilter("all")}
                  className={`px-3 py-1 rounded-lg font-bold transition cursor-pointer ${
                    reviewFilter === "all"
                      ? "bg-white text-neutral-950"
                      : "bg-neutral-800 text-neutral-300 hover:bg-neutral-700"
                  }`}
                >
                  Tất cả ({totalQuestions})
                </button>
                <button
                  type="button"
                  onClick={() => setReviewFilter("incorrect")}
                  className={`px-3 py-1 rounded-lg font-bold transition cursor-pointer ${
                    reviewFilter === "incorrect"
                      ? "bg-rose-600 text-white"
                      : "bg-neutral-800 text-neutral-300 hover:bg-neutral-700"
                  }`}
                >
                  Câu sai ({totalQuestions - testResults.score})
                </button>
                <button
                  type="button"
                  onClick={() => setReviewFilter("correct")}
                  className={`px-3 py-1 rounded-lg font-bold transition cursor-pointer ${
                    reviewFilter === "correct"
                      ? "bg-emerald-600 text-white"
                      : "bg-neutral-800 text-neutral-300 hover:bg-neutral-700"
                  }`}
                >
                  Câu đúng ({testResults.score})
                </button>
              </div>
            </div>

            {/* List of Questions */}
            <div className="space-y-4">
              {testResults.detailedResults
                .filter((r) => {
                  if (reviewFilter === "incorrect") return !r.isCorrect;
                  if (reviewFilter === "correct") return r.isCorrect;
                  return true;
                })
                .map((r) => {
                  return (
                    <div
                      key={r.qNum}
                      className={`p-5 rounded-2xl border-2 transition-all space-y-3 ${
                        r.isCorrect
                          ? "bg-emerald-950/40 border-emerald-600/70"
                          : "bg-rose-950/40 border-rose-600/70"
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span
                            className={`w-6 h-6 rounded-md flex items-center justify-center font-bold text-xs ${
                              r.isCorrect ? "bg-emerald-600 text-white" : "bg-rose-600 text-white"
                            }`}
                          >
                            {r.isCorrect ? "✓" : "✗"}
                          </span>
                          <span className="font-heading font-black text-sm text-white">
                            Câu {r.qNum}: {r.part}
                          </span>
                        </div>

                        <div className="flex items-center gap-2 text-xs font-bold">
                          <span className="text-neutral-300">
                            Bạn điền:{" "}
                            <strong className={r.isCorrect ? "text-emerald-400" : "text-rose-400"}>
                              {r.userChoice}
                            </strong>
                          </span>
                          <span>•</span>
                          <span className="text-neutral-200">
                            Đáp án: <strong className="text-amber-300">{r.correctChoice}</strong>
                          </span>
                        </div>
                      </div>

                      <p className="text-xs sm:text-sm font-semibold text-white">
                        {r.question}
                      </p>

                      {/* Cloze Vocabulary Meaning */}
                      {r.targetWord && r.meaning && (
                        <div className="p-3 bg-[#1C1610] rounded-xl border border-neutral-800 text-xs text-neutral-200 space-y-1">
                          <span className="font-bold text-sky-400 block">
                            🔑 Từ vựng cốt lõi & Dịch nghĩa:
                          </span>
                          <p className="text-neutral-300 font-medium">
                            <strong className="text-white">{r.targetWord}</strong>: {r.meaning}
                          </p>
                        </div>
                      )}

                      {/* Explanation */}
                      <div className="p-3 bg-[#1C1610] rounded-xl border border-neutral-800 text-xs text-neutral-200 space-y-1">
                        <span className="font-bold text-amber-400 block">
                          💡 Giải thích chi tiết từ Mr. Nam:
                        </span>
                        <p className="leading-relaxed font-medium text-neutral-300">{r.explanation}</p>
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>

          {/* Disclaimer Reference Footnote */}
          <div className="p-4 bg-amber-500/15 border border-amber-400/40 rounded-2xl text-center text-xs text-amber-200 font-medium max-w-2xl mx-auto leading-relaxed">
            ℹ️ <strong>Lưu ý:</strong> Bài kiểm tra này chỉ mang tính chất tham khảo và đánh giá năng lực sơ bộ, không phải format bài thi tiêu chuẩn.
          </div>

          {/* Action CTAs */}
          <div className="flex flex-col sm:flex-row gap-3 pt-6 border-t border-neutral-800 max-w-2xl mx-auto">
            <button
              onClick={() => {
                logDebouncedPublicEvent(
                  `consult_after_test:${candidateInfo.phone.trim()}`,
                  {
                    action: ACTION_TYPES.CONSULTATION_CLICK,
                    resource: "consultation",
                    targetName: candidateInfo.fullName.trim(),
                    details: `Thí sinh ${candidateInfo.fullName.trim()} (${candidateInfo.phone.trim()}) vừa bấm "Đăng Ký Tư Vấn 1-1 Theo Trình Độ Này" sau bài Placement Test (${testResults.score}/${totalQuestions}).`,
                    metadata: {
                      studentName: candidateInfo.fullName.trim(),
                      phone: candidateInfo.phone.trim(),
                      email: candidateInfo.email.trim(),
                      buttonLabel: "Đăng Ký Tư Vấn 1-1 Theo Trình Độ Này",
                      program: testResults.evaluation.recommendedCourse,
                      selectionSummary: `Điểm Placement Test: ${testResults.score}/${totalQuestions} (${testResults.evaluation.range})`,
                    },
                  },
                  45000
                );
                if (onSelectConsultation) {
                  onSelectConsultation({
                    name: candidateInfo.fullName,
                    phone: candidateInfo.phone,
                    email: candidateInfo.email,
                    quizScore: testResults.score,
                    quizMaxScore: totalQuestions,
                    quizLevel: testResults.evaluation.range,
                    recommendedCourse: testResults.evaluation.recommendedCourse,
                  });
                }
              }}
              className="flex-1 py-4 px-6 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-heading font-black text-xs uppercase tracking-wider rounded-xl shadow-lg transition text-center cursor-pointer"
            >
              Đăng Ký Tư Vấn 1-1 Theo Trình Độ Này →
            </button>
            <button
              onClick={() => {
                setHasStarted(false);
                setIsCompleted(false);
                setTestResults(null);
                setActiveSection("listening");
                setCurrentReadingIndex(10);
                setUserAnswers(Array.from({ length: totalQuestions }, () => ({ choiceIdx: null, text: "" })));
                setTimeLeft(600);
                setHasPlayed(false);
              }}
              className="py-4 px-5 border border-neutral-700 text-neutral-200 hover:bg-neutral-800 font-bold text-xs rounded-xl transition cursor-pointer"
            >
              Làm lại bài test
            </button>
          </div>
        </div>
      )}

      {/* Privacy Policy Modal */}
      <PrivacyPolicyModal
        isOpen={showPrivacyModal}
        onClose={() => setShowPrivacyModal(false)}
      />
    </div>
  );
};

export default MiniPlacementTest;
