import cron from "node-cron";
import config from "../config/env.js";
import { getLiveBotConfig } from "../services/botConfigSync.js";
import { notifyAdminAndChannel } from "../utils/notifier.js";
import {
  getTodayClasses,
  getAttendanceToday,
  getFinanceSummary,
  checkAbsentAlerts,
} from "../services/lmsQueryService.js";
import { getTodayLogs } from "../services/auditService.js";
import {
  buildMorningBriefingMessage,
  buildEveningBriefingMessage,
  buildAlertMessage,
} from "../utils/messageBuilder.js";

let activeCronTasks = [];

const timeToCron = (hhmm, fallbackCron) => {
  if (!hhmm || typeof hhmm !== "string") return fallbackCron;
  const match = hhmm.trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return fallbackCron;
  const h = Math.min(23, Math.max(0, parseInt(match[1], 10)));
  const m = Math.min(59, Math.max(0, parseInt(match[2], 10)));
  return `${m} ${h} * * *`;
};

/**
 * Dispatch Morning Briefing (Scheduled or Manual Remote Trigger)
 */
export const sendMorningBriefing = async (zaloClient, forceManual = false) => {
  const liveCfg = getLiveBotConfig();
  if (!forceManual && liveCfg.schedules?.enableMorningBriefing === false) return;

  const chatId = liveCfg.channels?.dailyReports || config.zalo.channels.dailyReports;

  try {
    console.log("🌅 [Scheduler] Generating Zalo morning briefing...");
    const todayClasses = await getTodayClasses();
    const msgPayload = buildMorningBriefingMessage(todayClasses);

    await notifyAdminAndChannel(zaloClient, chatId, msgPayload, {
      bypassMasterSwitch: forceManual,
    });
    console.log("✅ [Scheduler] Zalo morning briefing dispatched.");
  } catch (error) {
    console.error("[Scheduler Error] Morning briefing:", error);
  }
};

/**
 * Dispatch Evening Briefing (Scheduled or Manual Remote Trigger)
 */
export const sendEveningBriefing = async (zaloClient, forceManual = false) => {
  const liveCfg = getLiveBotConfig();
  if (!forceManual && liveCfg.schedules?.enableEveningBriefing === false) return;

  const chatId = liveCfg.channels?.dailyReports || config.zalo.channels.dailyReports;

  try {
    console.log("🌙 [Scheduler] Generating Zalo evening summary briefing...");

    const [finance, sessions, todayLogs] = await Promise.all([
      getFinanceSummary("today"),
      getAttendanceToday(),
      getTodayLogs("all", 100),
    ]);

    let totalPresent = 0;
    let totalAbsent = 0;

    sessions.forEach((s) => {
      if (s.summary) {
        totalPresent += Number(s.summary.present || 0);
        totalAbsent += Number(s.summary.unexcused || 0) + Number(s.summary.excused || 0);
      }
    });

    const newStudentsCount = todayLogs.filter((l) => l.action === "STUDENT_CREATE").length;

    const stats = {
      todayIncome: finance.income,
      paymentCount: finance.txCount,
      attendedClassesCount: sessions.length,
      totalPresent,
      totalAbsent,
      newStudentsToday: newStudentsCount,
      todayActivityCount: todayLogs.length,
    };

    const msgPayload = buildEveningBriefingMessage(stats);
    await notifyAdminAndChannel(zaloClient, chatId, msgPayload, {
      bypassMasterSwitch: forceManual,
    });
    console.log("✅ [Scheduler] Zalo evening summary briefing dispatched.");
  } catch (error) {
    console.error("[Scheduler Error] Evening briefing:", error);
  }
};

/**
 * Scheduled or manual check for students needing attention
 */
export const checkAndAlertAbsentees = async (zaloClient, forceManual = false) => {
  const liveCfg = getLiveBotConfig();
  if (!forceManual && liveCfg.schedules?.enableAbsentAlertCheck === false) return;

  const chatId = liveCfg.channels?.alerts || config.zalo.channels.alerts;
  const threshold = Number(liveCfg.schedules?.absentThreshold || 2);

  try {
    const absents = await checkAbsentAlerts(threshold);
    if (absents.length === 0) {
      if (forceManual) {
        const okMsg = buildAlertMessage(
          "info",
          "KIỂM TRA CHUYÊN CẦN HOÀN TẤT",
          `✅ Không phát hiện học viên nào vắng không phép từ **${threshold} buổi** trở lên trong các buổi học gần đây.`
        );
        await notifyAdminAndChannel(zaloClient, chatId, okMsg, {
          bypassMasterSwitch: true,
        });
      }
      return;
    }

    const absentFields = absents.slice(0, 6).map((a) => ({
      name: `👤 ${a.studentName} (${a.studentId}) - Lớp ${a.classId}`,
      value: `⚠️ Vắng **${a.count} buổi** không phép gần đây (${a.dates.join(", ")})`,
    }));

    const alertMsg = buildAlertMessage(
      "danger",
      "CẢNH BÁO CHUYÊN CẦN HỌC VIÊN",
      `Phát hiện **${absents.length} học viên** vắng từ **${threshold} buổi** trở lên không phép. Vui lòng kiểm tra và liên hệ học viên:`,
      absentFields
    );

    await notifyAdminAndChannel(zaloClient, chatId, alertMsg, {
      urgent: true,
      bypassMasterSwitch: forceManual,
    });
  } catch (error) {
    console.error("[Scheduler Error] Alert check:", error);
  }
};

/**
 * Stop old cron jobs and register fresh schedules from liveBotConfig
 */
export const reloadSchedulers = (zaloClient, customCfg = null) => {
  activeCronTasks.forEach((t) => {
    try {
      t.stop();
    } catch {}
  });
  activeCronTasks = [];

  const liveCfg = customCfg || getLiveBotConfig();
  const tz = config.cron.timezone || "Asia/Ho_Chi_Minh";
  const sched = liveCfg.schedules || {};

  const morningExpr = timeToCron(sched.morningTime, config.cron.morningBriefing);
  const eveningExpr = timeToCron(sched.eveningTime, config.cron.eveningBriefing);
  const intervalHrs = Math.max(1, Math.min(23, Number(sched.absentCheckIntervalHours || 3)));
  const absentExpr = `0 */${intervalHrs} * * *`;

  if (sched.enableMorningBriefing !== false && cron.validate(morningExpr)) {
    activeCronTasks.push(
      cron.schedule(morningExpr, () => sendMorningBriefing(zaloClient), { timezone: tz })
    );
    console.log(`⏰ [Scheduler] Morning briefing active: ${morningExpr} (${tz})`);
  }

  if (sched.enableEveningBriefing !== false && cron.validate(eveningExpr)) {
    activeCronTasks.push(
      cron.schedule(eveningExpr, () => sendEveningBriefing(zaloClient), { timezone: tz })
    );
    console.log(`⏰ [Scheduler] Evening briefing active: ${eveningExpr} (${tz})`);
  }

  if (sched.enableAbsentAlertCheck !== false && cron.validate(absentExpr)) {
    activeCronTasks.push(
      cron.schedule(absentExpr, () => checkAndAlertAbsentees(zaloClient), { timezone: tz })
    );
    console.log(`⏰ [Scheduler] Absent check active: ${absentExpr} (${tz})`);
  }
};

export const initSchedulers = (zaloClient) => reloadSchedulers(zaloClient);

export default {
  initSchedulers,
  reloadSchedulers,
  sendMorningBriefing,
  sendEveningBriefing,
  checkAndAlertAbsentees,
};
