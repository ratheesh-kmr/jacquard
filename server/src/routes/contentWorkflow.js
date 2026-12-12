import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { Content } from '../models/Content.js';
import { PublishTarget } from '../models/PublishTarget.js';
import { Notification } from '../models/Notification.js';
import { User } from '../models/User.js';
import { transitionContent } from '../services/workflow.js';
import { validateTargets } from './content.js';

const router = Router();
router.use(requireAuth);

router.post('/:id/submit', async (req, res, next) => {
  try {
    const content = await Content.findById(req.params.id);
    if (!content) return res.status(404).json({ error: 'Content not found' });

    const targets = await PublishTarget.find({ contentId: content._id, status: { $ne: 'cancelled' } });
    const errors = validateTargets(targets, content.body, content.media);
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
    await transitionContent({ content, toStatus: 'scheduled', actor: req.user });

    await PublishTarget.updateMany(
      { contentId: content._id, status: { $in: ['pending', 'scheduled'] } },
      {
        $set: {
          status: 'scheduled',
          scheduledAt: scheduledAt ? new Date(scheduledAt) : new Date(),
          timezone: timezone || req.user.timezone || 'UTC',
        },
      }
    );

    res.json({ content });
  } catch (err) {
    next(err);
  }
});

export default router;
