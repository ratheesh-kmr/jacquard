import { Router } from 'express';
import { z } from 'zod';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { AbTest } from '../models/AbTest.js';
import { Content } from '../models/Content.js';
import { MetricSnapshot } from '../models/MetricSnapshot.js';

const router = Router();

const createSchema = z.object({
  name: z.string().min(2).max(120),
  platform: z.enum(['x', 'linkedin', 'instagram', 'facebook', 'devto', 'ghost']),
  variantAId: z.string().min(1),
  variantBId: z.string().min(1),
  slotA: z.string().datetime().optional().nullable(),
  slotB: z.string().datetime().optional().nullable(),
  minSampleImpressions: z.number().int().min(10).max(100000).optional(),
});

async function getLatestVariantMetrics(contentId, platform) {
  const snap = await MetricSnapshot.findOne({
    contentId,
    platform,
    isSimulated: false,
  })
    .sort({ capturedAt: -1 })
    .lean();

  if (!snap) {
    return { reach: null, impressions: null, likes: null, comments: null, shares: null, engagementRate: null };
  }
  const reach = snap.reach?.value ?? null;
  const impressions = snap.impressions?.value ?? null;
  const likes = snap.likes?.value ?? null;
  const comments = snap.comments?.value ?? null;
  const shares = snap.shares?.value ?? null;
  const engagementRate =
    typeof reach === 'number' && reach > 0
      ? Number((((likes || 0) + (comments || 0) + (shares || 0)) / reach * 100).toFixed(2))
      : null;

  return { reach, impressions, likes, comments, shares, engagementRate };
}

function areComparableSlots(slotA, slotB) {
  if (!slotA || !slotB) return false;
  const hourA = new Date(slotA).getUTCHours();
  const hourB = new Date(slotB).getUTCHours();
  const diff = Math.abs(hourA - hourB);
  return Math.min(diff, 24 - diff) <= 2;
}

router.get('/', requireAuth, async (_req, res, next) => {
  try {
    const tests = await AbTest.find().sort({ createdAt: -1 }).lean();
    const results = await Promise.all(
      tests.map(async (t) => {
        const [contentA, contentB, metricsA, metricsB] = await Promise.all([
          Content.findById(t.variantAId).select('title body status').lean(),
          Content.findById(t.variantBId).select('title body status').lean(),
          getLatestVariantMetrics(t.variantAId, t.platform),
          getLatestVariantMetrics(t.variantBId, t.platform),
        ]);
        const impA = metricsA.impressions ?? 0;
        const impB = metricsB.impressions ?? 0;
        const minSample = t.minSampleImpressions || 100;
        const hasEnoughData = impA >= minSample && impB >= minSample;

        let winner = null;
        if (hasEnoughData && metricsA.engagementRate !== null && metricsB.engagementRate !== null) {
          if (metricsA.engagementRate > metricsB.engagementRate) winner = 'A';
          else if (metricsB.engagementRate > metricsA.engagementRate) winner = 'B';
          else winner = 'tie';
        }

        return {
          ...t,
          comparableSlots: areComparableSlots(t.slotA, t.slotB),
          hasEnoughData,
          statusLabel: hasEnoughData ? 'Ready' : 'Not enough data',
          winner,
          variantA: { content: contentA, metrics: metricsA },
          variantB: { content: contentB, metrics: metricsB },
        };
      })
    );
    res.json({ tests: results });
  } catch (err) {
    next(err);
  }
});

router.post('/', requireAuth, requireRole('admin', 'manager', 'creator'), async (req, res, next) => {
  try {
    const parsed = createSchema.parse(req.body);
    const doc = await AbTest.create({
      ...parsed,
      slotA: parsed.slotA ? new Date(parsed.slotA) : null,
      slotB: parsed.slotB ? new Date(parsed.slotB) : null,
      createdBy: req.user._id,
    });
    res.status(201).json({ test: doc });
  } catch (err) {
    next(err);
  }
});

export default router;
