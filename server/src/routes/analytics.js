import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { getAnalyticsOverview } from '../services/analyticsService.js';
import { runMetricsSyncTick } from '../services/metricsSync.js';

const router = Router();

router.get('/overview', requireAuth, async (req, res, next) => {
  try {
    const { platform, campaignId, from, to, range } = req.query;
    const createdBy = req.user.role === 'creator' ? req.user._id : undefined;
    const overview = await getAnalyticsOverview({ platform, campaignId, from, to, range, createdBy });
    res.json(overview);
  } catch (err) {
    next(err);
  }
});

router.post('/sync', requireAuth, requireRole('admin', 'manager'), async (_req, res, next) => {
  try {
    const result = await runMetricsSyncTick();
    res.json(result);
  } catch (err) {
    next(err);
  }
});

export default router;
