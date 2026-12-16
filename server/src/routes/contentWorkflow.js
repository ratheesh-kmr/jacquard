import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { Content } from '../models/Content.js';
import { PublishTarget } from '../models/PublishTarget.js';
import { SocialAccount } from '../models/SocialAccount.js';
import { Notification } from '../models/Notification.js';
import { User } from '../models/User.js';
import { transitionContent } from '../services/workflow.js';
import { processTarget } from '../services/publisher.js';
import { encryptToken } from '../connectors/crypto.js';
import { env } from '../config/env.js';
import { validateTargets } from './content.js';

function stripHtmlForSocial(title = '', html = '', maxLen = 2850) {
  const plain = String(html || '')
    .replace(/<\/(h[1-6]|p|li|div|blockquote)>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  const combined = title ? `${title}\n\n${plain}` : plain;
  return combined.length > maxLen ? `${combined.slice(0, maxLen - 3)}...` : combined;
}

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
          link: '/approvals',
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
      const isBlog = content.type === 'article';
      await Notification.create({
        userId: content.createdBy,
        type: 'approved',
        title: isBlog ? 'Blog approved' : 'Content approved',
        message: `${req.user.name} approved your ${isBlog ? 'blog' : 'content'} "${content.title || 'Untitled'}".`,
        contentId: content._id,
        link: isBlog ? '/blog' : `/studio/${content._id}`,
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

    const feedback = String(req.body?.comment || '').trim();

    await transitionContent({
      content,
      toStatus: 'draft',
      actor: req.user,
      comment: feedback,
    });

    if (content.createdBy.toString() !== req.user._id.toString()) {
      const isBlog = content.type === 'article';
      await Notification.create({
        userId: content.createdBy,
        type: 'rejected',
        title: isBlog ? 'Blog rejected — feedback received' : 'Content rejected — feedback received',
        message: `${req.user.name} (${req.user.role}) rejected your ${isBlog ? 'blog' : 'content'} "${content.title || 'Untitled'}" with feedback: "${feedback}"`,
        contentId: content._id,
        link: isBlog ? '/blog' : `/studio/${content._id}`,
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

router.post('/:id/publish-platform', async (req, res, next) => {
  try {
    if (!['admin', 'manager'].includes(req.user.role)) {
      return res.status(403).json({ error: 'Only admin or manager can publish approved content' });
    }

    const platform = String(req.body?.platform || '').toLowerCase();
    if (!['linkedin', 'devto', 'x', 'instagram', 'facebook', 'ghost'].includes(platform)) {
      return res.status(400).json({ error: 'Unsupported platform' });
    }

    const content = await Content.findById(req.params.id);
    if (!content) return res.status(404).json({ error: 'Content not found' });

    if (!['approved', 'scheduled', 'published', 'failed'].includes(content.status) || content.approvedVersion !== content.version) {
      return res.status(400).json({ error: 'Content must be approved before publishing' });
    }

    let account = await SocialAccount.findOne({ platform, status: 'connected' }).select('+accessTokenEnc +apiKeyEnc');
    if (platform === 'devto' && env.DEVTO_API_KEY && (!account || !account.apiKeyEnc)) {
      const existingAny = account || (await SocialAccount.findOne({ platform: 'devto' }).select('+apiKeyEnc'));
      if (!existingAny || existingAny.status !== 'revoked') {
        account = await SocialAccount.findOneAndUpdate(
          { platform: 'devto' },
          {
            $set: {
              platform: 'devto',
              name: existingAny?.name || 'DEV.to Account',
              status: 'connected',
              apiKeyEnc: encryptToken(env.DEVTO_API_KEY),
            },
          },
          { upsert: true, new: true }
        );
      }
    }
    if (!account) {
      return res.json({
        platform,
        outcome: 'failed',
        error: `${platform === 'devto' ? 'DEV.to' : 'LinkedIn'} account is not connected in Social Accounts.`,
      });
    }
    if (platform === 'linkedin' && env.LINKEDIN_DRY_RUN === 'false' && !account.accessTokenEnc) {
      return res.json({
        platform,
        outcome: 'failed',
        error: 'LinkedIn OAuth access token is missing. Open Social Integrations and click Connect on LinkedIn to authorize.',
      });
    }

    const targetText =
      platform === 'devto'
        ? content.body
        : content.type === 'article'
        ? stripHtmlForSocial(content.title, content.body)
        : content.body;

    let target = await PublishTarget.findOne({
      contentId: content._id,
      platform,
      status: { $ne: 'cancelled' },
    });

    if (!target) {
      target = await PublishTarget.create({
        contentId: content._id,
        accountId: account._id,
        platform,
        text: targetText,
        status: 'scheduled',
        scheduledAt: new Date(),
        timezone: req.user.timezone || 'UTC',
      });
    } else if (target.status === 'published') {
      return res.json({
        platform,
        outcome: 'published',
        externalId: target.externalId,
        alreadyPublished: true,
        content,
      });
    } else {
      target.accountId = account._id;
      target.text = target.text || targetText;
      target.status = 'scheduled';
      target.scheduledAt = target.scheduledAt || new Date();
      await target.save();
    }

    // Ensure processTarget sees an approved/scheduled content status
    const prevStatus = content.status;
    if (!['approved', 'scheduled'].includes(prevStatus)) {
      await Content.findByIdAndUpdate(content._id, { status: 'approved' });
    }

    const result = await processTarget(target);
    const updatedContent = await Content.findById(content._id);

    res.json({
      platform,
      targetId: target._id,
      ...result,
      content: updatedContent,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
