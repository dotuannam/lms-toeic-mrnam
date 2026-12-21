import React, { useState, useEffect } from "react";
import { useSettings } from "../../context/SettingsContext";
import { subscribeClasses } from "../../services/classService";
import {
  DEFAULT_ENROLLMENT_SLOTS_CONFIG,
  DEFAULT_OPENING_SLOT_CLASSES,
  mergeEnrollmentSlotsConfig,
  revertEnrollmentSlotLog,
} from "../../services/settingsService";

export const EnrollmentSlotsManager = () => {
  const { enrollmentSlotsConfig, updateEnrollmentSlotsConfig } = useSettings();
  const [formData, setFormData] = useState(() =>
    mergeEnrollmentSlotsConfig(enrollmentSlotsConfig || DEFAULT_ENROLLMENT_SLOTS_CONFIG)
  );
  const [lmsClasses, setLmsClasses] = useState([]);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");

  useEffect(() => {
    if (enrollmentSlotsConfig) {
      setFormData(mergeEnrollmentSlotsConfig(enrollmentSlotsConfig));
    }
  }, [enrollmentSlotsConfig]);

  useEffect(() => {
    const unsub = subscribeClasses((list) => {
      setLmsClasses(list || []);
    });
    return () => {
      if (typeof unsub === "function") unsub();
    };
  }, []);

  const flashSaved = (msg = "Đã lưu & đồng bộ trực tiếp lên Landing Page!") => {
    setSaveMessage(msg);
    setTimeout(() => setSaveMessage(""), 3500);
  };

  const persistImmediately = async (nextConfig, customMsg) => {
    const normalized = mergeEnrollmentSlotsConfig(nextConfig);
    setFormData(normalized);
    setSaving(true);
    try {
      await updateEnrollmentSlotsConfig(normalized);
      flashSaved(customMsg);
    } catch (err) {
      alert("Lỗi khi lưu cấu hình suất khai giảng: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveForm = async (e) => {
    if (e) e.preventDefault();
    await persistImmediately(formData);
  };

  // Điều chỉnh nhanh số lượng lớp mở tuyển do Admin chỉ định thủ công
  const handleSetClassCount = (targetCountRaw) => {
    const targetCount = Math.max(1, Math.min(16, Number(targetCountRaw) || 1));
    const currentList = [...(formData.classes || [])];
    const defaultMax = Number(formData.defaultMaxSlots) || 10;

    if (targetCount === currentList.length) return;

    let nextList = currentList;
    if (targetCount > currentList.length) {
      for (let i = currentList.length; i < targetCount; i++) {
        const preset = DEFAULT_OPENING_SLOT_CLASSES[i];
        nextList.push({
          id: `slot_jan2027_${i + 1}_${Date.now()}`,
          name: preset?.name || `Lớp Khai Giảng ${formData.intakeMonth || "01/2027"} — Lớp ${i + 1}`,
          schedule: preset?.schedule || "2 buổi/tuần • 120 phút/buổi",
          courseTag: preset?.courseTag || "target550",
          maxSlots: defaultMax,
          remainingSlots: defaultMax,
          linkedClassId: "",
          isDefaultTarget: i === 0,
        });
      }
    } else {
      nextList = currentList.slice(0, targetCount);
      if (!nextList.some((c) => c.isDefaultTarget) && nextList[0]) {
        nextList[0] = { ...nextList[0], isDefaultTarget: true };
      }
    }

    setFormData((prev) => ({ ...prev, classes: nextList }));
  };

  const handleUpdateSlotClass = (idx, field, value) => {
    const updated = [...(formData.classes || [])];
    const item = { ...updated[idx] };

    if (field === "maxSlots") {
      const nextMax = Math.max(1, Number(value) || 10);
      item.maxSlots = nextMax;
      if (item.remainingSlots > nextMax) item.remainingSlots = nextMax;
    } else if (field === "remainingSlots") {
      const rawVal = Number(value);
      item.remainingSlots = Math.max(
        0,
        Math.min(item.maxSlots || 10, isNaN(rawVal) ? 0 : rawVal)
      );
    } else if (field === "isDefaultTarget") {
      updated.forEach((c, i) => {
        updated[i] = { ...c, isDefaultTarget: i === idx };
      });
      setFormData((prev) => ({ ...prev, classes: updated }));
      return;
    } else {
      item[field] = value;
    }

    updated[idx] = item;
    setFormData((prev) => ({ ...prev, classes: updated }));
  };

  // Nút cộng / trừ nhanh 1 suất & lưu tức thì lên Landing Page
  const handleQuickStepSlot = async (idx, delta) => {
    const updated = [...(formData.classes || [])];
    const item = { ...updated[idx] };
    const nextRem = Math.max(
      0,
      Math.min(item.maxSlots || 10, (Number(item.remainingSlots) || 0) + delta)
    );
    item.remainingSlots = nextRem;
    updated[idx] = item;

    await persistImmediately(
      { ...formData, classes: updated },
      `Đã cập nhật "${item.name}" → Còn ${nextRem}/${item.maxSlots} suất!`
    );
  };

  const handleRemoveClass = (idx) => {
    if ((formData.classes || []).length <= 1) {
      alert("Cần giữ lại ít nhất 1 lớp khai giảng.");
      return;
    }
    const updated = formData.classes.filter((_, i) => i !== idx);
    if (!updated.some((c) => c.isDefaultTarget) && updated[0]) {
      updated[0] = { ...updated[0], isDefaultTarget: true };
    }
    setFormData((prev) => ({ ...prev, classes: updated }));
  };

  const handleRevertLog = async (logId) => {
    setSaving(true);
    try {
      const next = await revertEnrollmentSlotLog(logId);
      setFormData(mergeEnrollmentSlotsConfig(next));
      flashSaved("Đã hoàn tác (+1 suất trống) thành công!");
    } catch (err) {
      alert("Lỗi hoàn tác: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleClearClaimRegistry = async () => {
    if (
      !window.confirm(
        "Làm mới bộ nhớ các mã học viên đã giữ suất? (Số suất hiện tại vẫn giữ nguyên, nhưng cho phép các mã HV cũ được tính trừ suất lại nếu thao tác mới)"
      )
    ) {
      return;
    }
    await persistImmediately(
      { ...formData, claimedRegistry: [] },
      "Đã làm mới danh sách mã học viên giữ suất!"
    );
  };

  const totalRemaining = (formData.classes || []).reduce(
    (acc, c) => acc + (Number(c.remainingSlots) || 0),
    0
  );
  const totalCapacity = (formData.classes || []).reduce(
    (acc, c) => acc + (Number(c.maxSlots) || 10),
    0
  );

  return (
    <form onSubmit={handleSaveForm} className="space-y-6">
      {/* HEADER BAR */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="px-2.5 py-0.5 rounded-full bg-black text-white text-[11px] font-black uppercase tracking-wider">
                Tuyển Sinh 01/2027 &amp; Biểu Phí PA1
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold">
                Đang mở {formData.classes?.length || 1} lớp • Tổng còn {totalRemaining}/{totalCapacity} suất
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900">
              Quản Lý Đếm Suất Khai Giảng Tháng 01/2027 &amp; Chuyển Đổi Biểu Phí
            </h2>
            <p className="text-xs text-slate-500 mt-1 max-w-3xl">
              Chỉ định thủ công số lượng lớp mở tuyển, số suất trống từng lớp (<strong>Còn X/10 suất</strong>) và cấu hình tự động trừ suất khi Admin thêm mới học viên, xác nhận thu tiền cọc hoặc hoàn tất học phí.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <a
              href="/#tuition"
              target="_blank"
              rel="noreferrer"
              className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold transition flex items-center gap-1.5"
            >
              <span>👁️</span>
              <span>Xem Landing Page</span>
            </a>

            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 bg-[#c27803] hover:bg-[#92400e] text-white rounded-xl text-xs font-black uppercase tracking-wider shadow-md transition cursor-pointer disabled:opacity-60 flex items-center gap-2"
            >
              <span>💾</span>
              <span>{saving ? "Đang lưu..." : "Lưu Cấu Hình & Đồng Bộ"}</span>
            </button>
          </div>
        </div>

        {saveMessage && (
          <div className="p-3.5 bg-emerald-50 border border-emerald-300 rounded-2xl text-emerald-900 text-xs font-bold flex items-center gap-2">
            <span>✓</span>
            <span>{saveMessage}</span>
          </div>
        )}

        {/* 1. CHẾ ĐỘ KÍCH HOẠT SAU COUNTDOWN */}
        <div className="space-y-3">
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-800">
            1. Chế Độ Chuyển Đổi Biểu Phí Phương Án 1 (01/01/2027) &amp; Thay Thế Countdown Timer
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {[
              {
                id: "auto",
                badge: "Mặc định khi Deploy",
                title: "⏱️ Tự động lúc 00:00 — 01/01/2027",
                desc: "Trước 01/01/2027 hiện đồng hồ Countdown + giá cũ. Ngay khi hết giờ tự động đổi sang Giá gốc Phương án 1 + Đếm suất trống.",
              },
              {
                id: "post_countdown",
                badge: "Kích hoạt tức thì",
                title: "🚀 Bật ngay Giá PA1 + Đếm suất trống",
                desc: "Thay thế ngay Countdown bằng Đếm suất trống lớp khai giảng tháng 01/2027 & áp dụng giá gốc mới (giữ nguyên mọi % ưu đãi).",
              },
              {
                id: "pre_countdown",
                badge: "Giữ Countdown",
                title: "⏪ Giữ Đồng hồ Countdown + Giá cũ",
                desc: "Luôn giữ đồng hồ đếm ngược và biểu phí khai trương cũ bất kể thời gian hệ thống.",
              },
            ].map((opt) => {
              const active = formData.transitionMode === opt.id;
              return (
                <div
                  key={opt.id}
                  onClick={() =>
                    setFormData((prev) => ({ ...prev, transitionMode: opt.id }))
                  }
                  className={`p-4 rounded-2xl border-2 cursor-pointer transition space-y-1.5 ${
                    active
                      ? "bg-amber-50/70 border-black shadow-sm"
                      : "bg-slate-50/60 border-slate-200 hover:border-slate-400"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-black text-white">
                      {opt.badge}
                    </span>
                    <input
                      type="radio"
                      name="transitionMode"
                      checked={active}
                      onChange={() =>
                        setFormData((prev) => ({ ...prev, transitionMode: opt.id }))
                      }
                      className="w-4 h-4 accent-black"
                    />
                  </div>
                  <div className="font-bold text-sm text-slate-900 pt-1">{opt.title}</div>
                  <p className="text-xs text-slate-600 leading-relaxed">{opt.desc}</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* 2. CHỈ ĐỊNH THỦ CÔNG SỐ LƯỢNG LỚP & SỐ LƯỢNG SUẤT */}
        <div className="pt-4 border-t border-slate-100 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-800">
                2. Chỉ Định Thủ Công Số Lượng Lớp &amp; Số Suất Trống Trên Landing Page
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Nút <strong>-1 suất</strong> / <strong>+1 suất</strong> trên mỗi lớp sẽ cập nhật ngay lập tức lên giao diện Landing Page.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5 bg-slate-100 px-3 py-1.5 rounded-xl border border-slate-200 text-xs">
                <span className="font-bold text-slate-700">Số lượng lớp:</span>
                <button
                  type="button"
                  onClick={() => handleSetClassCount((formData.classes?.length || 1) - 1)}
                  className="w-6 h-6 rounded-lg bg-white border border-slate-300 font-black text-slate-800 hover:bg-slate-200 cursor-pointer"
                >
                  -
                </button>
                <input
                  type="number"
                  min="1"
                  max="16"
                  value={formData.classes?.length || 1}
                  onChange={(e) => handleSetClassCount(e.target.value)}
                  className="w-12 text-center font-mono font-black text-sm bg-white border border-slate-300 rounded-lg py-0.5"
                />
                <button
                  type="button"
                  onClick={() => handleSetClassCount((formData.classes?.length || 1) + 1)}
                  className="w-6 h-6 rounded-lg bg-white border border-slate-300 font-black text-slate-800 hover:bg-slate-200 cursor-pointer"
                >
                  +
                </button>
              </div>

              <button
                type="button"
                onClick={() => handleSetClassCount((formData.classes?.length || 0) + 1)}
                className="px-3.5 py-2 bg-black hover:bg-neutral-800 text-white rounded-xl text-xs font-bold transition cursor-pointer"
              >
                + Thêm Lớp Mở Tuyển
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-200">
            <div className="md:col-span-7">
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                Tiêu đề hiển thị trên Landing Page
              </label>
              <input
                type="text"
                value={formData.campaignTitle || ""}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, campaignTitle: e.target.value }))
                }
                placeholder="Đếm suất trống của lớp khai giảng tháng 01/2027"
                className="w-full px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-900"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                Đợt khai giảng
              </label>
              <input
                type="text"
                value={formData.intakeMonth || ""}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, intakeMonth: e.target.value }))
                }
                placeholder="01/2027"
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-mono font-bold text-slate-900"
              />
            </div>
            <div className="md:col-span-3">
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                Sĩ số chuẩn / lớp
              </label>
              <input
                type="number"
                min="1"
                max="50"
                value={formData.defaultMaxSlots || 10}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    defaultMaxSlots: Math.max(1, Number(e.target.value) || 10),
                  }))
                }
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-mono font-bold text-slate-900"
              />
            </div>
          </div>

          {/* DANH SÁCH TỪNG LỚP KHAI GIẢNG */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {(formData.classes || []).map((cls, idx) => {
              const isFull = cls.remainingSlots <= 0;
              const isLow = cls.remainingSlots > 0 && cls.remainingSlots <= 3;

              return (
                <div
                  key={cls.id}
                  className={`p-5 rounded-2xl border-2 space-y-3.5 transition ${
                    cls.isDefaultTarget
                      ? "bg-amber-50/40 border-black"
                      : "bg-white border-slate-200"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-200/80">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-md bg-black text-white font-mono text-xs font-black">
                        Lớp #{idx + 1}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-mono font-black border ${
                          isFull
                            ? "bg-rose-50 text-rose-700 border-rose-300"
                            : isLow
                            ? "bg-amber-50 text-amber-800 border-amber-300"
                            : "bg-emerald-50 text-emerald-700 border-emerald-300"
                        }`}
                      >
                        Còn {cls.remainingSlots}/{cls.maxSlots} suất
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <label className="flex items-center gap-1.5 text-[11px] font-bold text-slate-700 cursor-pointer">
                        <input
                          type="radio"
                          name="defaultAutoSlotTarget"
                          checked={Boolean(cls.isDefaultTarget)}
                          onChange={() =>
                            handleUpdateSlotClass(idx, "isDefaultTarget", true)
                          }
                          className="accent-black"
                        />
                        <span>Mặc định nhận tự động</span>
                      </label>

                      {(formData.classes || []).length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveClass(idx)}
                          className="text-xs text-rose-600 hover:text-rose-800 font-bold px-2 py-0.5 rounded hover:bg-rose-50 cursor-pointer"
                        >
                          Xóa
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">
                        Tên lớp hiển thị
                      </label>
                      <input
                        type="text"
                        value={cls.name}
                        onChange={(e) =>
                          handleUpdateSlotClass(idx, "name", e.target.value)
                        }
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-900"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">
                        Ca học / Lịch khai giảng
                      </label>
                      <input
                        type="text"
                        value={cls.schedule}
                        onChange={(e) =>
                          handleUpdateSlotClass(idx, "schedule", e.target.value)
                        }
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs text-slate-800"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">
                        Liên kết Lớp học LMS (Để tự động trừ đúng lớp)
                      </label>
                      <select
                        value={cls.linkedClassId || ""}
                        onChange={(e) =>
                          handleUpdateSlotClass(idx, "linkedClassId", e.target.value)
                        }
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-semibold text-slate-800"
                      >
                        <option value="">-- Tự động theo tên khóa / Mặc định --</option>
                        {lmsClasses.map((lc) => (
                          <option key={lc.classId} value={lc.classId}>
                            [{lc.code}] {lc.name} (Đang có {lc.studentCount || 0} HV)
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">
                        Nhóm lộ trình tư vấn khi khách bấm giữ suất
                      </label>
                      <select
                        value={cls.courseTag || "foundation"}
                        onChange={(e) =>
                          handleUpdateSlotClass(idx, "courseTag", e.target.value)
                        }
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-semibold text-slate-800"
                      >
                        <option value="foundation">Foundation (Mất gốc → 400+)</option>
                        <option value="target550">Target 550 (400 → 550+)</option>
                        <option value="target650">Target 650+ (550 → 650+)</option>
                        <option value="combo_f_550">Combo Foundation + 550</option>
                        <option value="combo_550_650">Combo 550 + 650+</option>
                        <option value="combo_full">Combo Trọn lộ trình 3 khóa</option>
                      </select>
                    </div>
                  </div>

                  {/* Bộ điều khiển Số suất còn trống X / Tổng suất Y */}
                  <div className="p-3 bg-slate-100/90 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleQuickStepSlot(idx, -1)}
                        className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-black transition cursor-pointer"
                        title="Giảm ngay 1 suất trống và đồng bộ tức thì"
                      >
                        -1 Suất
                      </button>
                      <button
                        type="button"
                        onClick={() => handleQuickStepSlot(idx, 1)}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black transition cursor-pointer"
                        title="Tăng lại 1 suất trống và đồng bộ tức thì"
                      >
                        +1 Suất
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5 text-xs">
                      <span className="font-bold text-slate-700">Còn trống:</span>
                      <input
                        type="number"
                        min="0"
                        max={cls.maxSlots}
                        value={cls.remainingSlots}
                        onChange={(e) =>
                          handleUpdateSlotClass(idx, "remainingSlots", e.target.value)
                        }
                        className="w-16 px-2 py-1 bg-white border border-slate-300 rounded-lg text-center font-mono font-black text-sm text-slate-900"
                      />
                      <span className="font-bold text-slate-500">/</span>
                      <input
                        type="number"
                        min="1"
                        max="50"
                        value={cls.maxSlots}
                        onChange={(e) =>
                          handleUpdateSlotClass(idx, "maxSlots", e.target.value)
                        }
                        className="w-16 px-2 py-1 bg-white border border-slate-300 rounded-lg text-center font-mono font-bold text-sm text-slate-700"
                      />
                      <span className="font-bold text-slate-700">suất</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 3. QUY TẮC TỰ ĐỘNG CẬP NHẬT SUẤT TRỐNG QUA THAO TÁC ADMIN */}
        <div className="pt-4 border-t border-slate-100 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-800">
                3. Tự Động Trừ Suất Trống Khi Admin Thao Tác Học Viên &amp; Thu Học Phí
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Hệ thống tự động chống trừ trùng: Cùng 1 mã học viên nếu đã trừ suất khi thêm mới hoặc đặt cọc thì khi đóng nốt học phí sẽ không bị trừ lần 2.
              </p>
            </div>

            <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-50 border border-emerald-200 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.autoDeduct?.enabled !== false}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    autoDeduct: {
                      ...(prev.autoDeduct || {}),
                      enabled: e.target.checked,
                    },
                  }))
                }
                className="w-4 h-4 accent-emerald-600"
              />
              <span className="text-xs font-black text-emerald-900">
                Kích hoạt Tự động cập nhật
              </span>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              {
                key: "onConfirmDeposit",
                title: "💰 Xác nhận thu tiền cọc",
                desc: "Tự động -1 suất khi Admin thu cọc giữ chỗ tại POS, Theo dõi Học phí hoặc Hồ sơ HV.",
              },
              {
                key: "onCompleteTuition",
                title: "✅ Hoàn tất học phí",
                desc: "Tự động -1 suất khi Admin xác nhận học viên đóng đủ 100% học phí.",
              },
              {
                key: "onCreateStudent",
                title: "👤 Thêm mới học viên",
                desc: "Tự động -1 suất ngay khi Admin tạo mới hồ sơ học viên vào lớp.",
              },
              {
                key: "fallbackToFirstAvailable",
                title: "🎯 Tự gán vào lớp mặc định",
                desc: "Nếu lớp LMS chưa nối liên kết riêng, tự trừ vào lớp khai giảng mặc định còn chỗ.",
              },
            ].map((rule) => (
              <label
                key={rule.key}
                className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-start gap-2.5 cursor-pointer hover:border-slate-400 transition"
              >
                <input
                  type="checkbox"
                  checked={formData.autoDeduct?.[rule.key] !== false}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      autoDeduct: {
                        ...(prev.autoDeduct || {}),
                        [rule.key]: e.target.checked,
                      },
                    }))
                  }
                  className="w-4 h-4 mt-0.5 accent-black shrink-0"
                />
                <div className="space-y-1">
                  <span className="text-xs font-bold text-slate-900 block">
                    {rule.title}
                  </span>
                  <span className="text-[11px] text-slate-500 block leading-snug">
                    {rule.desc}
                  </span>
                </div>
              </label>
            ))}
          </div>
        </div>

        {/* 4. BẢNG ĐỐI CHIẾU NHANH BIỂU PHÍ PHƯƠNG ÁN 1 (01/01/2027) */}
        <div className="pt-4 border-t border-slate-100 space-y-2.5">
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-800">
            4. Bảng Đối Chiếu Giá Gốc Chuyển Đổi (Giữ Nguyên Toàn Bộ Tỷ Lệ Khuyến Mãi)
          </h3>
          <div className="overflow-x-auto rounded-2xl border border-slate-200">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100 text-slate-700 font-bold uppercase">
                <tr>
                  <th className="py-2.5 px-3">Khóa học / Combo</th>
                  <th className="py-2.5 px-3">Số buổi</th>
                  <th className="py-2.5 px-3 text-right">Giá gốc cũ (Trước 01/01/2027)</th>
                  <th className="py-2.5 px-3 text-right">Giá gốc mới PA1 (Từ 01/01/2027)</th>
                  <th className="py-2.5 px-3">Tỷ lệ ưu đãi &amp; Trần giữ nguyên</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {[
                  ["Foundation (Mất gốc → 400+)", "16 buổi", "1.280.000đ", "1.440.000đ", "Lẻ 0% • Nhóm 2/GT -5% • Nhóm 3+ -10% • SGU -10% (Trần 20%)"],
                  ["Target 550 (400 → 550+)", "16 buổi", "1.600.000đ", "1.760.000đ", "Giữ nguyên trần 20% + Thưởng IIG 500.000đ"],
                  ["Target 650+ (550 → 650+)", "12 buổi", "1.440.000đ", "1.560.000đ", "Giữ nguyên trần 20% + Thưởng IIG 500.000đ"],
                  ["Combo Nền tảng (F + 550)", "32 buổi", "2.880.000đ", "3.200.000đ", "Giảm sẵn 10% • Trần HV thường 20% • Trần SGU 25% + IIG 500k"],
                  ["Combo Bứt phá (550 + 650+)", "28 buổi", "3.040.000đ", "3.320.000đ", "Giảm sẵn 10% • Trần HV thường 20% • Trần SGU 25% + IIG 500k"],
                  ["Combo 3 khóa (0 → 650+)", "44 buổi", "4.320.000đ", "4.760.000đ", "Giảm sẵn 15% • Trần HV thường 20% • Trần SGU 25% + IIG 500k"],
                ].map(([name, sessions, oldFee, newFee, rule], i) => (
                  <tr key={i}>
                    <td className="py-2 px-3 font-bold text-slate-900">{name}</td>
                    <td className="py-2 px-3 font-mono text-slate-600">{sessions}</td>
                    <td className="py-2 px-3 text-right font-mono text-slate-400 line-through">{oldFee}</td>
                    <td className="py-2 px-3 text-right font-mono font-black text-emerald-700">{newFee}</td>
                    <td className="py-2 px-3 text-slate-600">{rule}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* 5. NHẬT KÝ TỰ ĐỘNG CẬP NHẬT SUẤT GẦN ĐÂY */}
        <div className="pt-4 border-t border-slate-100 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-800">
                5. Nhật Ký Tự Động Trừ Suất Gần Đây ({formData.recentAutoLogs?.length || 0})
              </h3>
              <p className="text-[11px] text-slate-500">
                Đang lưu {formData.claimedRegistry?.length || 0} học viên trong bộ nhớ chống trừ trùng suất.
              </p>
            </div>

            {(formData.claimedRegistry?.length || 0) > 0 && (
              <button
                type="button"
                onClick={handleClearClaimRegistry}
                className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition cursor-pointer"
              >
                🧹 Làm mới bộ nhớ mã HV giữ suất
              </button>
            )}
          </div>

          {!formData.recentAutoLogs || formData.recentAutoLogs.length === 0 ? (
            <div className="p-5 bg-slate-50 rounded-2xl border border-slate-200 text-center text-xs text-slate-500">
              Chưa có lượt tự động trừ suất nào. Khi Admin thêm học viên mới, xác nhận thu tiền cọc hoặc hoàn tất học phí, hệ thống sẽ ghi nhận chi tiết tại đây.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-slate-200">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 font-bold uppercase">
                  <tr>
                    <th className="py-2.5 px-3">Thời gian</th>
                    <th className="py-2.5 px-3">Thao tác Admin</th>
                    <th className="py-2.5 px-3">Học viên</th>
                    <th className="py-2.5 px-3">Lớp khai giảng bị trừ</th>
                    <th className="py-2.5 px-3 text-center">Biến động suất</th>
                    <th className="py-2.5 px-3 text-right">Hoàn tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {formData.recentAutoLogs.slice(0, 15).map((log) => (
                    <tr key={log.id} className={log.reverted ? "opacity-50 bg-slate-50" : ""}>
                      <td className="py-2.5 px-3 font-mono text-[11px] text-slate-500">
                        {log.timestamp
                          ? new Date(log.timestamp).toLocaleString("vi-VN")
                          : "Vừa xong"}
                      </td>
                      <td className="py-2.5 px-3">
                        <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 font-bold text-[11px]">
                          {log.reasonLabel}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 font-bold text-slate-900">
                        {log.studentName}{" "}
                        {log.studentId && (
                          <span className="font-mono text-[11px] text-slate-500">
                            ({log.studentId})
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 font-semibold text-slate-800">
                        {log.slotName}
                      </td>
                      <td className="py-2.5 px-3 text-center font-mono font-bold">
                        <span className="text-slate-500">
                          {log.prevRemaining}/{log.maxSlots}
                        </span>{" "}
                        →{" "}
                        <span className="text-emerald-700">
                          Còn {log.nextRemaining}/{log.maxSlots}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        {log.reverted ? (
                          <span className="text-[11px] text-slate-400 italic">
                            Đã hoàn +1 suất
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleRevertLog(log.id)}
                            className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-700 text-white text-[11px] font-bold cursor-pointer"
                          >
                            ↩ Hoàn +1 suất
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </form>
  );
};

export default EnrollmentSlotsManager;
