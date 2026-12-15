import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { Content } from '../models/Content.js';
import { PublishTarget } from '../models/PublishTarget.js';
import { Notification } from '../models/Notification.js';
import { User } from '../models/User.js';
import { BrandProfile } from '../models/BrandProfile.js';
import { AuditLog } from '../models/AuditLog.js';
import { transitionContent } from '../services/workflow.js';
import { processTarget } from '../services/publisher.js';
import { validateTargets } from './content.js';

const router = Router();
router.use(requireAuth);

router.post('/:id/submit', async (req, res, next) => {
  try {
    const content = await Content.findById(req.params.id);
    if (!content) return res.status(404).json({ error: 'Content not found' });

    const targets = await PublishTarget.find({ contentId: content._id, status: { $ne: 'cancelled' } });
    const errors = validateTargets(targets, content.body, content.media);

    if (content.type === 'article') {
      if (!content.title?.trim()) errors.push('Article title is required');
      if (!content.body?.trim()) errors.push('Article body is required');
    }

    const brand = await BrandProfile.findOne();
    if (brand?.avoidHashtags?.length) {
      const textToCheck = [content.body, ...targets.map((t) => t.text || '')].join(' ').toLowerCase();
      const foundBanned = brand.avoidHashtags.filter((tag) => {
        const normalized = tag.startsWith('#') ? tag.toLowerCase() : `#${tag.toLowerCase()}`;
        return textToCheck.includes(normalized);
      });
      if (foundBanned.length > 0) {
        errors.push(`Banned hashtags present: ${foundBanned.join(', ')}`);
      }
    }

    if (errors.length > 0) {
      return res.status(400).json({ error: errors.join('; '), errors });
    }

    await transitionContent({ content, toStatus: 'in_review', actor: req.user });

    const reviewers = await User.find({
      role: { $in: ['admin', 'manager'] },
      active: true,
      _id: { $ne: req.user._id },
    }).select('_id');

    if (reviewers.length > 0) {
      await Notification.insertMany(
        reviewers.map((r) => ({
          userId: r._id,
          type: 'review_requested',
          title: 'Review requested',
          message: `${req.user.name} submitted "${content.title || 'Untitled'}" for review.`,
          contentId: content._id,
        }))
      );
    }

    res.json({ content });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/approve', async (req, res, next) => {
  try {
    const content = await Content.findById(req.params.id);
    if (!content) return res.status(404).json({ error: 'Content not found' });

    await transitionContent({
      content,
      toStatus: 'approved',
      actor: req.user,
      comment: req.body.comment || '',
    });

    if (content.createdBy.toString() !== req.user._id.toString()) {
      await Notification.create({
        userId: content.createdBy,
        type: 'approved',
        title: 'Content approved',
        message: `${req.user.name} approved "${content.title || 'Untitled'}".`,
        contentId: content._id,
      });
    }

    res.json({ content });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/reject', async (req, res, next) => {
  try {
    const content = await Content.findById(req.params.id);
    if (!content) return res.status(404).json({ error: 'Content not found' });

    await transitionContent({
      content,
      toStatus: 'draft',
      actor: req.user,
      comment: req.body.comment || '',
    });

    if (content.createdBy.toString() !== req.user._id.toString()) {
      await Notification.create({
        userId: content.createdBy,
        type: 'rejected',
        title: 'Changes requested',
        message: `${req.user.name} requested changes on "${content.title || 'Untitled'}": ${req.body.comment}`,
        contentId: content._id,
      });
    }

    res.json({ content });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/schedule', async (req, res, next) => {
  try {
    const content = await Content.findById(req.params.id);
    if (!content) return res.status(404).json({ error: 'Content not found' });

    const { scheduledAt, timezone } = req.body;
    const scheduleDate = scheduledAt ? new Date(scheduledAt) : new Date();
    if (scheduledAt && scheduleDate.getTime() <= Date.now() - 5000) {
      return res.status(400).json({ error: 'Scheduled date/time must be in the future' });
    }

    await transitionContent({ content, toStatus: 'scheduled', actor: req.user });

    await PublishTarget.updateMany(
      { contentId: content._id, status: { $in: ['pending', 'scheduled'] } },
      {
        $set: {
          status: 'scheduled',
          scheduledAt: scheduleDate,
          timezone: timezone || req.user.timezone || 'UTC',
        },
      }
    );

    res.json({ content });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/edit-and-approve', requireRole('admin', 'manager'), async (req, res, next) => {
  try {
    const content = await Content.findById(req.params.id);
    if (!content) return res.status(404).json({ error: 'Content not found' });
    if (content.status !== 'in_review') {
      return res.status(400).json({ error: 'Content must be in_review to edit and approve' });
    }
    if (String(content.createdBy) === String(req.user._id)) {
      return res.status(403).json({ error: 'Users cannot approve their own content' });
    }

    const { title, body, slug, comment } = req.body;
    if (title !== undefined) content.title = title;
    if (body !== undefined) content.body = body;
    if (slug !== undefined) content.slug = slug;
    content.version += 1;

    await AuditLog.create({
      entityType: 'content',
      entityId: content._id,
      action: 'edited_in_review',
      actorId: req.user._id,
      actorName: req.user.name || '',
      actorRole: req.user.role,
      fromStatus: 'in_review',
      toStatus: 'in_review',
      comment: comment || `Minor edit before approval (v${content.version})`,
    });

    await transitionContent({
      content,
      toStatus: 'approved',
      actor: req.user,
      comment: comment || 'Edited and approved',
    });

    res.json({ content });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/publish-now', requireRole('admin', 'manager'), async (req, res, next) => {
  try {
    const content = await Content.findById(req.params.id);
    if (!content) return res.status(404).json({ error: 'Content not found' });
    if (content.status !== 'approved') {
      return res.status(400).json({ error: 'Content must be approved to publish now' });
    }

    const now = new Date();
    await transitionContent({ content, toStatus: 'scheduled', actor: req.user, comment: 'Publish now' });

    await PublishTarget.updateMany(
      { contentId: content._id, status: { $in: ['pending', 'scheduled'] } },
      { $set: { status: 'scheduled', scheduledAt: now, nextAttemptAt: now } }
    );

    const targets = await PublishTarget.find({ contentId: content._id, status: 'scheduled' });
    const results = await Promise.all(targets.map((t) => processTarget(t, { now })));
    const updated = await Content.findById(content._id);

    res.json({ content: updated, results });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/retry', requireRole('admin', 'manager'), async (req, res, next) => {
  try {
    const content = await Content.findById(req.params.id);
    if (!content) return res.status(404).json({ error: 'Content not found' });
    if (!['failed', 'partially_published'].includes(content.status)) {
      return res.status(400).json({ error: 'Only failed or partially_published content can be retried' });
    }

    const now = new Date();
    await transitionContent({ content, toStatus: 'scheduled', actor: req.user, comment: 'Manual retry' });

    await PublishTarget.updateMany(
      { contentId: content._id, status: { $in: ['failed', 'needs_check'] } },
      { $set: { status: 'scheduled', attempts: 0, nextAttemptAt: now, lastError: null } }
    );

    res.json({ content });
  } catch (err) {
    next(err);
  }
});

router.post('/campaigns/:campaignId/submit', async (req, res, next) => {
  try {
    const items = await Content.find({ campaignId: req.params.campaignId, status: 'draft' });
    if (!items.length) return res.status(404).json({ error: 'No draft items found in campaign' });

    const submitted = [];
    for (const content of items) {
      const targets = await PublishTarget.find({ contentId: content._id, status: { $ne: 'cancelled' } });
      const errors = validateTargets(targets, content.body, content.media);
      if (errors.length > 0) {
        return res.status(400).json({ error: `${content.title || content._id}: ${errors.join('; ')}`, errors });
      }
      await transitionContent({ content, toStatus: 'in_review', actor: req.user, comment: 'Campaign bundle submit' });
      submitted.push(content);
    }

    res.json({ submitted });
  } catch (err) {
    next(err);
  }
});

router.post('/campaigns/:campaignId/approve', requireRole('admin', 'manager'), async (req, res, next) => {
  try {
    const items = await Content.find({ campaignId: req.params.campaignId, status: 'in_review' });
    if (!items.length) return res.status(404).json({ error: 'No in_review items found in campaign' });

    const approved = [];
    for (const content of items) {
      await transitionContent({
        content,
        toStatus: 'approved',
        actor: req.user,
        comment: req.body.comment || 'Campaign bundle approved',
      });
      approved.push(content);
    }

    res.json({ approved });
  } catch (err) {
    next(err);
  }
});

export default router;
