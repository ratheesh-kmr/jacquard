import { Content } from '../models/Content.js';
import { MetricSnapshot } from '../models/MetricSnapshot.js';
import { PublishTarget } from '../models/PublishTarget.js';

function parseDateRange({ from, to, range = '30d' }) {
  const end = to ? new Date(to) : new Date();
  let start;
  if (from) {
    start = new Date(from);
  } else {
    const days = range === '7d' ? 7 : range === '90d' ? 90 : 30;
    start = new Date(end.getTime() - days * 24 * 3600 * 1000);
  }
  const durationMs = Math.max(24 * 3600 * 1000, end.getTime() - start.getTime());
  const prevEnd = new Date(start.getTime());
  const prevStart = new Date(start.getTime() - durationMs);
  return { start, end, prevStart, prevEnd };
}

function sumMetric(snapshots, key) {
  let sum = 0;
  let hasAny = false;
  for (const s of snapshots) {
    const val = s[key]?.value;
    if (typeof val === 'number' && !Number.isNaN(val)) {
      sum += val;
      hasAny = true;
    }
  }
  return hasAny ? sum : null;
}

function calcEngagementRate({ likes, comments, shares, reach }) {
  if (typeof reach !== 'number' || reach <= 0) return null;
  const eng = (likes || 0) + (comments || 0) + (shares || 0);
  return Number(((eng / reach) * 100).toFixed(2));
}

function calcTrend(curr, prev) {
  if (curr === null || prev === null || prev === 0) return null;
  return Number((((curr - prev) / prev) * 100).toFixed(1));
}

async function getLatestSnapshotsForWindow({ start, end, platform, campaignId, createdBy }) {
  const contentFilter = { status: { $ne: 'draft' } };
  if (campaignId) contentFilter.campaignId = campaignId;
  if (createdBy) contentFilter.createdBy = createdBy;
  const validContents = await Content.find(contentFilter).select('_id title type').lean();
  const contentMap = new Map(validContents.map((c) => [String(c._id), c]));
  const contentIds = validContents.map((c) => c._id);

  if (contentIds.length === 0) return { snapshots: [], contentMap };

  const match = {
    isSimulated: false,
    contentId: { $in: contentIds },
    capturedAt: { $gte: start, $lte: end },
  };
  if (platform && platform !== 'all') match.platform = platform;

  const allSnaps = await MetricSnapshot.find(match).sort({ capturedAt: -1 }).lean();
  const latestByTarget = new Map();
  for (const s of allSnaps) {
    const k = String(s.targetId);
    if (!latestByTarget.has(k)) latestByTarget.set(k, s);
  }
  return { snapshots: [...latestByTarget.values()], contentMap, allSnaps };
}

export async function getAnalyticsOverview(filters = {}) {
  const { start, end, prevStart, prevEnd } = parseDateRange(filters);
  const { platform, campaignId, createdBy } = filters;

  const [curr, prev, workflowAgg, publishedTargets] = await Promise.all([
    getLatestSnapshotsForWindow({ start, end, platform, campaignId, createdBy }),
    getLatestSnapshotsForWindow({ start: prevStart, end: prevEnd, platform, campaignId, createdBy }),
    Content.aggregate([
      ...(createdBy ? [{ $match: { createdBy } }] : []),
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    PublishTarget.find({
      status: 'published',
      sentAt: { $gte: start, $lte: end },
      ...(platform && platform !== 'all' ? { platform } : {}),
    })
      .select('sentAt platform contentId')
      .lean(),
  ]);

  const summarize = (snaps) => {
    const reach = sumMetric(snaps, 'reach');
    const impressions = sumMetric(snaps, 'impressions');
    const likes = sumMetric(snaps, 'likes');
    const comments = sumMetric(snaps, 'comments');
    const shares = sumMetric(snaps, 'shares');
    const engagementRate = calcEngagementRate({ likes, comments, shares, reach });
    return { reach, impressions, likes, comments, shares, engagementRate };
  };

  const currentTotals = summarize(curr.snapshots);
  const prevTotals = summarize(prev.snapshots);

  const trends = {
    reach: calcTrend(currentTotals.reach, prevTotals.reach),
    impressions: calcTrend(currentTotals.impressions, prevTotals.impressions),
    likes: calcTrend(currentTotals.likes, prevTotals.likes),
    comments: calcTrend(currentTotals.comments, prevTotals.comments),
    shares: calcTrend(currentTotals.shares, prevTotals.shares),
    engagementRate: calcTrend(currentTotals.engagementRate, prevTotals.engagementRate),
  };

  // Platform comparison
  const byPlatform = new Map();
  for (const s of curr.snapshots) {
    if (!byPlatform.has(s.platform)) byPlatform.set(s.platform, []);
    byPlatform.get(s.platform).push(s);
  }
  const platformComparison = [...byPlatform.entries()].map(([plat, snaps]) => ({
    platform: plat,
    posts: snaps.length,
    ...summarize(snaps),
  }));

  // Best content (top 5 by engagement or likes) and full per-blog/post analytics
  const targetByContentPlat = new Map(
    publishedTargets.map((t) => [`${t.contentId}:${t.platform}`, t.sentAt])
  );

  const allContentAnalytics = curr.snapshots.map((s) => {
    const c = curr.contentMap.get(String(s.contentId));
    const likes = s.likes?.value ?? null;
    const comments = s.comments?.value ?? null;
    const shares = s.shares?.value ?? null;
    const reach = s.reach?.value ?? null;
    const impressions = s.impressions?.value ?? null;
    const engagementRate = calcEngagementRate({ likes, comments, shares, reach });
    const score = (likes || 0) + (comments || 0) * 2 + (shares || 0) * 3;
    const publishedAt = targetByContentPlat.get(`${s.contentId}:${s.platform}`) || s.capturedAt;
    return {
      contentId: s.contentId,
      title: c?.title || 'Untitled',
      type: c?.type || 'post',
      platform: s.platform,
      publishedAt,
      reach,
      impressions,
      likes,
      comments,
      shares,
      engagementRate,
      score,
    };
  });

  const bestContent = [...allContentAnalytics]
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);

  const blogAnalytics = [...allContentAnalytics].sort(
    (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
  );

  // Posting-time performance (by UTC hour bucket)
  const hourBuckets = new Map();
  for (const s of curr.snapshots) {
    const sentAt = targetByContentPlat.get(`${s.contentId}:${s.platform}`) || s.capturedAt;
    const hour = new Date(sentAt).getUTCHours();
    if (!hourBuckets.has(hour)) hourBuckets.set(hour, []);
    hourBuckets.get(hour).push(s);
  }
  const postingTimePerformance = [...hourBuckets.entries()]
    .map(([hour, snaps]) => ({
      hour,
      posts: snaps.length,
      ...summarize(snaps),
    }))
    .sort((a, b) => a.hour - b.hour);

  // Audience growth (latest followers per day)
  const growthByDay = new Map();
  for (const s of curr.allSnaps || []) {
    if (typeof s.followers?.value !== 'number') continue;
    const day = new Date(s.capturedAt).toISOString().slice(0, 10);
    if (!growthByDay.has(day)) growthByDay.set(day, s.followers.value);
  }
  const audienceGrowth = [...growthByDay.entries()]
    .map(([date, followers]) => ({ date, followers }))
    .sort((a, b) => a.date.localeCompare(b.date));

  const workflowCounts = {
    draft: 0,
    in_review: 0,
    approved: 0,
    scheduled: 0,
    published: 0,
    failed: 0,
  };
  for (const row of workflowAgg) {
    if (row._id in workflowCounts) workflowCounts[row._id] = row.count;
  }

  return {
    range: { start, end },
    totals: currentTotals,
    trends,
    platformComparison,
    bestContent,
    blogAnalytics,
    postingTimePerformance,
    audienceGrowth,
    workflowCounts,
    hasData: curr.snapshots.length > 0,
  };
}
