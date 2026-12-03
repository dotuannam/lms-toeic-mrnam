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
  buildMorningBriefingEmbed,
  buildEveningBriefingEmbed,
  buildAlertEmbed,
} from "../utils/embedBuilder.js";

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
export const sendMorningBriefing = async (client, forceManual = false) => {
  const liveCfg = getLiveBotConfig();
  if (!forceManual && liveCfg.schedules?.enableMorningBriefing === false) return;

  const channelId = liveCfg.channels?.dailyReports || config.discord.channels.dailyReports;

  try {
    console.log("🌅 [Scheduler] Generating morning briefing...");
    const todayClasses = await getTodayClasses();
    const embed = buildMorningBriefingEmbed(todayClasses);

    await notifyAdminAndChannel(
      client,
      channelId,
      { embeds: [embed] },
      { bypassMasterSwitch: forceManual }
    );
    console.log("✅ [Scheduler] Morning briefing dispatched.");
  } catch (error) {
    console.error("[Scheduler Error] Morning briefing:", error);
  }
};

/**
 * Dispatch Evening Briefing (Scheduled or Manual Remote Trigger)
 */
export const sendEveningBriefing = async (client, forceManual = false) => {
  const liveCfg = getLiveBotConfig();
  if (!forceManual && liveCfg.schedules?.enableEveningBriefing === false) return;

  const channelId = liveCfg.channels?.dailyReports || config.discord.channels.dailyReports;

  try {
    console.log("🌙 [Scheduler] Generating evening summary briefing...");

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

    const newStudentsCount = todayLogs.filter(
      (l) => l.action === "STUDENT_CREATE"
    ).length;

    const stats = {
      todayIncome: finance.income,
      paymentCount: finance.txCount,
      attendedClassesCount: sessions.length,
      totalPresent,
      totalAbsent,
      newStudentsToday: newStudentsCount,
      todayActivityCount: todayLogs.length,
    };

    const embed = buildEveningBriefingEmbed(stats);
    await notifyAdminAndChannel(
      client,
      channelId,
      { embeds: [embed] },
      { bypassMasterSwitch: forceManual }
    );
    console.log("✅ [Scheduler] Evening summary briefing dispatched.");
  } catch (error) {
    console.error("[Scheduler Error] Evening briefing:", error);
  }
};

/**
 * Scheduled or manual check for students needing attention
 */
export const checkAndAlertAbsentees = async (client, forceManual = false) => {
  const liveCfg = getLiveBotConfig();
  if (!forceManual && liveCfg.schedules?.enableAbsentAlertCheck === false) return;

  const channelId = liveCfg.channels?.alerts || config.discord.channels.alerts;
  const threshold = Number(liveCfg.schedules?.absentThreshold || 2);

  try {
    const absents = await checkAbsentAlerts(threshold);
    if (absents.length === 0) {
      if (forceManual) {
        const okEmbed = buildAlertEmbed(
          "info",
          "KIỂM TRA CHUYÊN CẦN HOÀN TẤT",
          `✅ Không phát hiện học viên nào vắng không phép từ **${threshold} buổi** trở lên trong các buổi học gần đây.`
        );
        await notifyAdminAndChannel(
          client,
          channelId,
          { embeds: [okEmbed] },
          { bypassMasterSwitch: true }
        );
      }
      return;
    }

    const absentFields = absents.slice(0, 5).map((a) => ({
      name: `👤 ${a.studentName} (${a.studentId}) - Lớp: ${a.classId}`,
      value: `⚠️ Vắng **${a.count} buổi** không phép gần đây (${a.dates.join(", ")})`,
    }));

    const embed = buildAlertEmbed(
      "danger",
      "CẢNH BÁO CHUYÊN CẦN HỌC VIÊN",
      `Phát hiện **${absents.length} học viên** vắng từ **${threshold} buổi** trở lên không phép. Vui lòng kiểm tra và liên hệ học viên:`,
      absentFields
    );

    await notifyAdminAndChannel(
      client,
      channelId,
      { embeds: [embed] },
      { urgent: true, bypassMasterSwitch: forceManual }
    );
  } catch (error) {
    console.error("[Scheduler Error] Alert check:", error);
  }
};

/**
 * Stop old cron jobs and register fresh schedules from liveBotConfig
 */
export const reloadSchedulers = (client, customCfg = null) => {
  activeCronTasks.forEach((t) => {
    try {
      t.stop();
    } catch (e) {}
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
      cron.schedule(morningExpr, () => sendMorningBriefing(client), { timezone: tz })
    );
    console.log(`⏰ [Scheduler] Morning briefing active: ${morningExpr} (${tz})`);
  }

  if (sched.enableEveningBriefing !== false && cron.validate(eveningExpr)) {
    activeCronTasks.push(
      cron.schedule(eveningExpr, () => sendEveningBriefing(client), { timezone: tz })
    );
    console.log(`⏰ [Scheduler] Evening briefing active: ${eveningExpr} (${tz})`);
  }

  if (sched.enableAbsentAlertCheck !== false && cron.validate(absentExpr)) {
    activeCronTasks.push(
      cron.schedule(absentExpr, () => checkAndAlertAbsentees(client), { timezone: tz })
    );
    console.log(`⏰ [Scheduler] Absent check active: ${absentExpr} (${tz})`);
  }
};

export const initSchedulers = (client) => reloadSchedulers(client);

export default {
  initSchedulers,
  reloadSchedulers,
  sendMorningBriefing,
  sendEveningBriefing,
  checkAndAlertAbsentees,
};
