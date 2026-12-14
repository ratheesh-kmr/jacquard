import fs from 'fs/promises';
import path from 'path';
import { DateTime } from 'luxon';
import { User } from '../models/User.js';
import { PublishTarget } from '../models/PublishTarget.js';
import { SocialAccount } from '../models/SocialAccount.js';
import { AIUsage } from '../models/AIUsage.js';
import { WeeklyReportLog } from '../models/WeeklyReportLog.js';
import { getAnalyticsOverview } from './analyticsService.js';

export async function buildWeeklyReportData(now = new Date()) {
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 3600 * 1000);
  const [analytics, failures, reconnects, aiAgg] = await Promise.all([
    getAnalyticsOverview({ range: '7d', to: now.toISOString() }),
    PublishTarget.find({ status: 'failed', updatedAt: { $gte: sevenDaysAgo } })
      .select('platform lastError updatedAt')
      .limit(10)
      .lean(),
    SocialAccount.find({ status: { $in: ['expired', 'needs_reconnect', 'error'] } })
      .select('platform accountName status')
      .lean(),
    AIUsage.aggregate([
      { $match: { createdAt: { $gte: sevenDaysAgo } } },
      { $group: { _id: null, totalCost: { $sum: '$costUsd' }, calls: { $sum: 1 } } },
    ]),
  ]);

  return {
    generatedAt: now.toISOString(),
    topPosts: analytics.bestContent,
    platformChanges: analytics.platformComparison,
    trends: analytics.trends,
    failures,
    reconnects,
    aiCost: {
      totalUsd: Number((aiAgg[0]?.totalCost || 0).toFixed(4)),
      calls: aiAgg[0]?.calls || 0,
    },
  };
}

function renderReportHtml(data, weekKey) {
  const topRows = data.topPosts
    .map((p) => `<li><strong>${p.title}</strong> (${p.platform}) — Likes: ${p.likes ?? 'N/A'}, Reach: ${p.reach ?? 'N/A'}</li>`)
    .join('');
  const platRows = data.platformChanges
    .map((p) => `<li>${p.platform}: ${p.posts} posts, Reach: ${p.reach ?? 'N/A'}, ER: ${p.engagementRate ?? 'N/A'}%</li>`)
    .join('');
  const failRows = data.failures
    .map((f) => `<li>${f.platform}: ${f.lastError || 'Unknown error'}</li>`)
    .join('');
  const reconRows = data.reconnects
    .map((r) => `<li>${r.platform} (${r.accountName}): ${r.status}</li>`)
    .join('');

  return `<!doctype html>
<html><body style="font-family:Inter,sans-serif;color:#171717;background:#F5F4FA;padding:24px;">
  <div style="max-width:640px;margin:0 auto;background:#fff;border-radius:16px;padding:24px;border:1px solid #E2E1EC;">
    <h1 style="color:#087F5B;margin-top:0;">Jacquard.Ai Weekly Report (${weekKey})</h1>
    <h3>Top Posts</h3><ul>${topRows || '<li>No published posts with metrics this week.</li>'}</ul>
    <h3>Platform Summary</h3><ul>${platRows || '<li>No platform data.</li>'}</ul>
    <h3>Failures (${data.failures.length})</h3><ul>${failRows || '<li>None</li>'}</ul>
    <h3>Accounts Needing Reconnect (${data.reconnects.length})</h3><ul>${reconRows || '<li>None</li>'}</ul>
    <h3>AI Cost (7d)</h3><p>$${data.aiCost.totalUsd} across ${data.aiCost.calls} calls</p>
  </div>
</body></html>`;
}

export function isMonday9AmInTimezone(timezone = 'UTC', now = new Date()) {
  const dt = DateTime.fromJSDate(now, { zone: timezone });
  return dt.weekday === 1 && dt.hour === 9;
}

export async function sendWeeklyReport({ force = false, now = new Date() } = {}) {
  const manager = await User.findOne({ role: { $in: ['manager', 'admin'] }, isActive: true })
    .sort({ role: -1 })
    .lean();
  const tz = manager?.timezone || 'UTC';
  const dt = DateTime.fromJSDate(now, { zone: tz });
  const weekKey = `${dt.weekYear}-W${String(dt.weekNumber).padStart(2, '0')}`;

  if (!force) {
    const existing = await WeeklyReportLog.findOne({ weekKey, isScheduledRun: true }).lean();
    if (existing) return { skipped: true, reason: 'already_sent', weekKey };
  }

  const data = await buildWeeklyReportData(now);
  const htmlContent = renderReportHtml(data, weekKey);
  const apiKey = process.env.BREVO_API_KEY;
  const senderEmail = process.env.BREVO_SENDER_EMAIL;
  const recipientEmail = process.env.MANAGER_REPORT_EMAIL || manager?.email;

  if (apiKey && senderEmail && recipientEmail) {
    const resp = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'api-key': apiKey,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        sender: { email: senderEmail, name: 'Jacquard.Ai' },
        to: [{ email: recipientEmail }],
        subject: `Jacquard.Ai Weekly Report — ${weekKey}`,
        htmlContent,
      }),
    });
    if (!resp.ok) {
      const errText = await resp.text();
      throw new Error(`Brevo API error (${resp.status}): ${errText}`);
    }
    const log = await WeeklyReportLog.create({
      weekKey,
      mode: 'brevo',
      recipient: recipientEmail,
      isScheduledRun: !force,
    });
    return { skipped: false, mode: 'brevo', weekKey, log, data };
  }

  const previewsDir = path.resolve(process.cwd(), 'previews');
  await fs.mkdir(previewsDir, { recursive: true });
  const filename = `weekly-report-${weekKey}-${Date.now()}.html`;
  const previewPath = path.join(previewsDir, filename);
  await fs.writeFile(previewPath, htmlContent, 'utf8');

  const log = await WeeklyReportLog.create({
    weekKey,
    mode: 'local_preview',
    recipient: recipientEmail || 'local-preview',
    previewPath,
    isScheduledRun: !force,
  });

  return { skipped: false, mode: 'local_preview', weekKey, previewPath, log, data };
}
