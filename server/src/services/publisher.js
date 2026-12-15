import { Content } from '../models/Content.js';
import { PublishTarget } from '../models/PublishTarget.js';
import { SocialAccount } from '../models/SocialAccount.js';
import { Notification } from '../models/Notification.js';
import { User } from '../models/User.js';
import { getConnector } from '../connectors/registry.js';
import { computeContentHash, deriveContentStatus } from './workflow.js';

const BACKOFF_MINUTES = [1, 5, 15, 60];

export async function recoverStaleLocks(now = new Date()) {
  await PublishTarget.updateMany(
    { status: 'publishing', lockedUntil: { $lt: now }, sentAt: { $ne: null } },
    {
      $set: {
        status: 'needs_check',
        lastError: 'Stale lock after sending; verify on platform before retrying.',
        lockedUntil: null,
        lockedBy: null,
      },
    }
  );
  await PublishTarget.updateMany(
    { status: 'publishing', lockedUntil: { $lt: now }, sentAt: null },
    { $set: { status: 'scheduled', lockedUntil: null, lockedBy: null } }
  );
}

export async function claimNextTarget({ now = new Date(), workerId = 'worker-1', lockMs = 60_000 } = {}) {
  await recoverStaleLocks(now);
  return PublishTarget.findOneAndUpdate(
    {
      status: 'scheduled',
      $or: [
        { nextAttemptAt: null, scheduledAt: { $lte: now } },
        { nextAttemptAt: { $lte: now } },
      ],
    },
    {
      $set: {
        status: 'publishing',
        lockedUntil: new Date(now.getTime() + lockMs),
        lockedBy: workerId,
      },
    },
    { sort: { scheduledAt: 1 }, new: true }
  );
}

export async function syncContentStatus(contentId) {
  const targets = await PublishTarget.find({ contentId, status: { $ne: 'cancelled' } });
  if (!targets.length) return;
  const nextStatus = deriveContentStatus(targets);
  if (nextStatus) {
    await Content.findByIdAndUpdate(contentId, { status: nextStatus });
  }
}

async function handlePublishError(target, account, content, err, now) {
  const code = err?.code || '';
  if (code === 'RATE_LIMIT' || err?.name === 'RateLimitError') {
    const waitSec = Number(err.retryAfter) || 60;
    target.status = 'scheduled';
    target.nextAttemptAt = new Date(now.getTime() + waitSec * 1000);
    target.lastError = err.message || 'Rate limited';
  } else if (code === 'TRANSIENT' || err?.isTransient) {
    target.attempts += 1;
    if (target.attempts <= BACKOFF_MINUTES.length) {
      const delayMs = BACKOFF_MINUTES[target.attempts - 1] * 60_000;
      target.status = 'scheduled';
      target.nextAttemptAt = new Date(now.getTime() + delayMs);
      target.lastError = err.message || 'Transient error';
    } else {
      target.status = 'failed';
      target.lastError = err.message || 'Max retries exceeded';
    }
  } else if (code === 'AUTH_ERROR' || err?.status === 401) {
    target.status = 'failed';
    target.lastError = err.message || 'Authentication error';
    await SocialAccount.findByIdAndUpdate(account._id, { status: 'expired' });
    const recipients = await User.find({ role: { $in: ['admin', 'manager'] }, active: true }).select('_id');
    const recipientIds = new Set(recipients.map((u) => String(u._id)));
    if (content?.createdBy) recipientIds.add(String(content.createdBy));
    if (recipientIds.size > 0) {
      await Notification.insertMany(
        [...recipientIds].map((userId) => ({
          userId,
          type: 'account_reconnect',
          title: `Reconnect ${account.platform}`,
          message: `${account.name} (${account.platform}) token expired. Please reconnect in Social Accounts.`,
          link: '/integrations',
        }))
      );
    }
  } else if (code === 'CONTENT_REJECTED' || err?.status === 400 || err?.status === 422) {
    target.status = 'failed';
    target.lastError = err?.message || 'Content rejected by platform';
  } else {
    target.status = 'needs_check';
    target.lastError = err?.message || 'Unknown outcome after sending; verify on platform.';
  }
  target.lockedUntil = null;
  target.lockedBy = null;
  await target.save();
  await syncContentStatus(target.contentId);
}

export async function processTarget(target, { now = new Date() } = {}) {
  const content = await Content.findById(target.contentId);
  const validStatus = content && ['approved', 'scheduled', 'publishing'].includes(content.status);
  const validVersion = content && content.approvedVersion != null && content.approvedVersion === content.version;
  const validHash = !content?.approvedHash || content.approvedHash === computeContentHash(content);

  if (!validStatus || !validVersion || !validHash) {
    target.status = 'failed';
    target.lastError = 'Not approved / modified';
    target.lockedUntil = null;
    target.lockedBy = null;
    await target.save();
    await syncContentStatus(target.contentId);
    return { outcome: 'failed', reason: 'Not approved / modified' };
  }

  if (content.linkedArticleId) {
    const article = await Content.findById(content.linkedArticleId);
    if (!article || article.status !== 'published') {
      target.status = 'scheduled';
      target.nextAttemptAt = new Date(now.getTime() + 60_000);
      target.lockedUntil = null;
      target.lockedBy = null;
      await target.save();
      return { outcome: 'waiting_for_article' };
    }
  }

  const account = await SocialAccount.findById(target.accountId).select('+accessTokenEnc +refreshTokenEnc +apiKeyEnc');
  if (!account || account.status !== 'connected') {
    target.status = 'failed';
    target.lastError = 'Social account is not connected.';
    target.lockedUntil = null;
    target.lockedBy = null;
    await target.save();
    await syncContentStatus(target.contentId);
    return { outcome: 'failed' };
  }

  const connector = getConnector(target.platform);
  target.sentAt = now;
  await target.save();

  try {
    const idempotencyKey = target.idempotencyKey || String(target._id);
    if (!target.idempotencyKey) {
      target.idempotencyKey = idempotencyKey;
    }
    const result = await connector.publish({
      account,
      content,
      text: target.text || content.body,
      media: content.media || [],
      idempotencyKey,
    });
    target.status = 'published';
    target.externalId = result?.externalId || `ext_${Date.now()}`;
    target.externalUrl = result?.url || result?.externalUrl || null;
    target.lastError = null;
    target.lockedUntil = null;
    target.lockedBy = null;
    await target.save();
    await syncContentStatus(target.contentId);
    return { outcome: 'published', externalId: target.externalId };
  } catch (err) {
    await handlePublishError(target, account, content, err, now);
    return { outcome: target.status, error: err?.message };
  }
}

export async function runWorkerTick({ now = new Date(), workerId = 'worker-1' } = {}) {
  const target = await claimNextTarget({ now, workerId });
  if (!target) return null;
  return processTarget(target, { now });
}
