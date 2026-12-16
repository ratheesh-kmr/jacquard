import { PublishTarget } from '../models/PublishTarget.js';
import { SocialAccount } from '../models/SocialAccount.js';
import { MetricSnapshot } from '../models/MetricSnapshot.js';
import { getConnector } from '../connectors/registry.js';

const HOUR_MS = 3600 * 1000;
const DAY_MS = 24 * HOUR_MS;

export function getSyncIntervalMs(publishedAt, now = new Date()) {
  const ageMs = Math.max(0, now.getTime() - new Date(publishedAt).getTime());
  if (ageMs < DAY_MS) return 30 * 60 * 1000;
  if (ageMs < 7 * DAY_MS) return 6 * HOUR_MS;
  if (ageMs < 30 * DAY_MS) return DAY_MS;
  return 7 * DAY_MS;
}

function normalizeMetric(raw, fallbackSource = 'unavailable') {
  if (raw && typeof raw === 'object' && 'value' in raw) {
    const val = typeof raw.value === 'number' && !Number.isNaN(raw.value) ? raw.value : null;
    return {
      value: val,
      source: val === null ? 'unavailable' : raw.source || fallbackSource,
    };
  }
  if (typeof raw === 'number' && !Number.isNaN(raw)) {
    return { value: raw, source: fallbackSource };
  }
  return { value: null, source: 'unavailable' };
}

export function isSimulatedTarget(target, account) {
  const ext = target.externalId || '';
  return Boolean(
    account?.isDemo ||
      ext.startsWith('simulated_') ||
      ext.startsWith('dry_run_') ||
      ext.startsWith('mock_')
  );
}

export async function syncTargetMetrics(target, account, now = new Date()) {
  const connector = getConnector(target.platform);
  const simulated = isSimulatedTarget(target, account);
  const defaultSource = simulated ? 'mock' : 'api';

  let rawMetrics = {};
  if (connector?.fetchMetrics) {
    rawMetrics = (await connector.fetchMetrics(account, target.externalId)) || {};
  } else if (connector?.getMetrics) {
    rawMetrics = (await connector.getMetrics(account, target.externalId)) || {};
  }

  const impressionsVal = rawMetrics.impressions ?? rawMetrics.views;
  const reachVal = rawMetrics.reach ?? rawMetrics.views ?? rawMetrics.impressions;
  const likesVal = rawMetrics.likes ?? rawMetrics.reactions;

  return MetricSnapshot.create({
    targetId: target._id,
    contentId: target.contentId,
    platform: target.platform,
    capturedAt: now,
    isSimulated: simulated,
    reach: normalizeMetric(reachVal, defaultSource),
    impressions: normalizeMetric(impressionsVal, defaultSource),
    likes: normalizeMetric(likesVal, defaultSource),
    comments: normalizeMetric(rawMetrics.comments, defaultSource),
    shares: normalizeMetric(rawMetrics.shares, defaultSource),
    followers: normalizeMetric(rawMetrics.followers, defaultSource),
  });
}

export async function runMetricsSyncTick({ now = new Date(), limit = 25 } = {}) {
  const targets = await PublishTarget.find({ status: 'published' })
    .sort({ sentAt: -1 })
    .limit(limit * 2)
    .lean();

  const rateLimitedPlatforms = new Set();
  let synced = 0;

  for (const target of targets) {
    if (synced >= limit) break;
    if (rateLimitedPlatforms.has(target.platform)) continue;

    const publishedAt = target.sentAt || target.updatedAt || target.createdAt;
    const intervalMs = getSyncIntervalMs(publishedAt, now);

    const latest = await MetricSnapshot.findOne({ targetId: target._id })
      .sort({ capturedAt: -1 })
      .lean();

    if (latest && now.getTime() - new Date(latest.capturedAt).getTime() < intervalMs) {
      continue;
    }

    const account = await SocialAccount.findById(target.accountId).lean();
    if (!account) continue;

    try {
      await syncTargetMetrics(target, account, now);
      synced += 1;
    } catch (err) {
      if (err?.code === 'RATE_LIMIT' || err?.status === 429) {
        rateLimitedPlatforms.add(target.platform);
      }
    }
  }

  return { synced, rateLimitedPlatforms: [...rateLimitedPlatforms] };
}
