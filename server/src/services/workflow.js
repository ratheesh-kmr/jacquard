import crypto from 'node:crypto';
import { PublishTarget } from '../models/PublishTarget.js';
import { AuditLog } from '../models/AuditLog.js';

export function computeContentHash(content) {
  const payload = JSON.stringify({
    type: content.type || 'post',
    title: content.title || '',
    body: content.body || '',
    slug: content.slug || '',
    media: (content.media || []).map((m) => ({ url: m.url, filename: m.filename, mimeType: m.mimeType, size: m.size })),
  });
  return crypto.createHash('sha256').update(payload).digest('hex');
}

const TRANSITIONS = {
  'draft->in_review': ['admin', 'manager', 'creator'],
  'in_review->approved': ['admin', 'manager'],
  'in_review->draft': ['admin', 'manager'], // rejection (requires comment)
  'approved->scheduled': ['admin', 'manager'],
  'approved->draft': ['admin', 'manager', 'creator'],
  'scheduled->draft': ['admin', 'manager', 'creator'],
  'scheduled->publishing': ['system', 'admin', 'manager'],
  'scheduled->published': ['system', 'admin'],
  'scheduled->partially_published': ['system', 'admin'],
  'scheduled->failed': ['system', 'admin'],
  'publishing->published': ['system', 'admin'],
  'publishing->partially_published': ['system', 'admin'],
  'publishing->failed': ['system', 'admin'],
  'approved->published': ['system', 'admin', 'manager'],
  'approved->partially_published': ['system', 'admin', 'manager'],
  'approved->failed': ['system', 'admin', 'manager'],
  'failed->scheduled': ['system', 'admin', 'manager'],
  'partially_published->scheduled': ['system', 'admin', 'manager'],
};

export function canTransition(fromStatus, toStatus, role) {
  const key = `${fromStatus}->${toStatus}`;
  const allowed = TRANSITIONS[key];
  if (!allowed) return false;
  return allowed.includes(role);
}

export async function transitionContent({ content, toStatus, actor, comment = '' }) {
  const fromStatus = content.status;
  const role = actor.role || 'creator';

  if (!canTransition(fromStatus, toStatus, role)) {
    const err = new Error(`Illegal transition from ${fromStatus} to ${toStatus} for role ${role}`);
    err.status = 400;
    throw err;
  }

  if (toStatus === 'approved' && (role === 'creator' || String(content.createdBy) === String(actor._id))) {
    const err = new Error('Users cannot approve their own content');
    err.status = 403;
    throw err;
  }

  if (fromStatus === 'in_review' && toStatus === 'draft' && !comment.trim()) {
    const err = new Error('Rejection requires a comment');
    err.status = 400;
    throw err;
  }

  content.status = toStatus;
  if (toStatus === 'approved') {
    content.approvedVersion = content.version;
    content.approvedHash = computeContentHash(content);
  }
  await content.save();

  const actionMap = {
    'draft->in_review': 'submitted_for_review',
    'in_review->approved': 'approved',
    'in_review->draft': 'rejected',
    'approved->scheduled': 'scheduled',
  };

  await AuditLog.create({
    entityType: 'content',
    entityId: content._id,
    action: actionMap[`${fromStatus}->${toStatus}`] || `status_${toStatus}`,
    actorId: actor._id,
    actorName: actor.name || '',
    actorRole: role,
    fromStatus,
    toStatus,
    comment: comment.trim(),
  });

  return content;
}

export async function resetApprovalOnEdit({ content, actor }) {
  const prevStatus = content.status;
  if (prevStatus === 'approved' || prevStatus === 'scheduled') {
    content.version += 1;
    content.status = 'draft';
    content.approvedVersion = null;
    content.approvedHash = null;
    await PublishTarget.updateMany(
      { contentId: content._id, status: { $in: ['pending', 'scheduled'] } },
      { $set: { status: 'cancelled' } }
    );
    await AuditLog.create({
      entityType: 'content',
      entityId: content._id,
      action: 'edit_reset_approval',
      actorId: actor._id,
      actorName: actor.name || '',
      actorRole: actor.role || '',
      fromStatus: prevStatus,
      toStatus: 'draft',
      comment: `Edited content (v${content.version}); approval reset`,
    });
  }
  return content;
}

export function deriveContentStatus(targets) {
  const active = targets.filter((t) => t.status !== 'cancelled');
  if (active.length === 0) return null;

  const publishedCount = active.filter((t) => t.status === 'published').length;
  if (publishedCount === active.length) return 'published';

  const anyPublishing = active.some((t) => t.status === 'publishing');
  if (anyPublishing) return 'publishing';

  const anyPending = active.some((t) => ['pending', 'scheduled'].includes(t.status));
  if (anyPending) return 'scheduled';

  if (publishedCount > 0) return 'partially_published';

  const anyFailed = active.some((t) => ['failed', 'needs_check'].includes(t.status));
  if (anyFailed) return 'failed';

  return null;
}
