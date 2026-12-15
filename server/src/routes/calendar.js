import { Router } from 'express';
import { DateTime } from 'luxon';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { PublishTarget } from '../models/PublishTarget.js';
import { Content } from '../models/Content.js';

const router = Router();
router.use(requireAuth);

router.get('/', async (req, res, next) => {
  try {
    const { from, to, platform, type } = req.query;
    const query = { status: { $ne: 'cancelled' }, scheduledAt: { $ne: null } };
    if (from || to) {
      query.scheduledAt = {};
      if (from) query.scheduledAt.$gte = new Date(from);
      if (to) query.scheduledAt.$lte = new Date(to);
    }
    if (platform && platform !== 'all') {
      query.platform = platform;
    }

    const targets = await PublishTarget.find(query)
      .populate('contentId', 'title body type status media version approvedVersion')
      .populate('accountId', 'platform name handle status')
      .sort({ scheduledAt: 1 });

    const filtered = targets.filter((t) => {
      if (!t.contentId) return false;
      if (type && type !== 'all' && t.contentId.type !== type) return false;
      return true;
    });

    res.json({ targets: filtered });
  } catch (err) {
    next(err);
  }
});

router.patch('/targets/:targetId/reschedule', requireRole('admin', 'manager'), async (req, res, next) => {
  try {
    const { scheduledAt, timezone } = req.body;
    if (!scheduledAt) {
      return res.status(400).json({ error: 'scheduledAt is required' });
    }
    const tz = timezone || req.user?.timezone || 'UTC';
    const dt = DateTime.fromISO(scheduledAt, { zone: tz });
    if (!dt.isValid) {
      return res.status(400).json({ error: 'Invalid date or timezone' });
    }
    if (dt.toUTC().toMillis() <= Date.now()) {
      return res.status(400).json({ error: 'Cannot schedule in the past' });
    }

    const target = await PublishTarget.findById(req.params.targetId);
    if (!target) return res.status(404).json({ error: 'Target not found' });
    if (target.status === 'published') {
      return res.status(400).json({ error: 'Cannot reschedule already published target' });
    }

    target.scheduledAt = dt.toUTC().toJSDate();
    target.timezone = tz;
    if (target.status === 'pending') target.status = 'scheduled';
    await target.save();

    res.json({ target });
  } catch (err) {
    next(err);
  }
});

router.post('/targets/:targetId/retry', requireRole('admin', 'manager'), async (req, res, next) => {
  try {
    const target = await PublishTarget.findById(req.params.targetId);
    if (!target) return res.status(404).json({ error: 'Target not found' });
    if (!['failed', 'needs_check'].includes(target.status)) {
      return res.status(400).json({ error: 'Only failed or needs_check targets can be retried' });
    }

    target.status = 'scheduled';
    target.nextAttemptAt = new Date();
    target.lastError = null;
    target.attempts = 0;
    target.sentAt = null;
    target.lockedUntil = null;
    target.lockedBy = null;
    await target.save();

    await Content.findOneAndUpdate(
      { _id: target.contentId, status: 'failed' },
      { status: 'scheduled' }
    );

    res.json({ target });
  } catch (err) {
    next(err);
  }
});

router.get('/dashboard-counts', async (_req, res, next) => {
  try {
    const [scheduled, published, failed, inReview, drafts] = await Promise.all([
      PublishTarget.countDocuments({ status: 'scheduled' }),
      PublishTarget.countDocuments({ status: 'published' }),
      PublishTarget.countDocuments({ status: { $in: ['failed', 'needs_check'] } }),
      Content.countDocuments({ status: 'in_review' }),
      Content.countDocuments({ status: 'draft' }),
    ]);
    res.json({ scheduled, published, failed, inReview, drafts });
  } catch (err) {
    next(err);
  }
});

export default router;
