import { Router } from 'express';
import multer from 'multer';
import { requireAuth } from '../middleware/auth.js';
import { Content } from '../models/Content.js';
import { PublishTarget } from '../models/PublishTarget.js';
import { AuditLog } from '../models/AuditLog.js';
import { SocialAccount } from '../models/SocialAccount.js';
import { resetApprovalOnEdit } from '../services/workflow.js';
import { ALLOWED_IMAGE_TYPES, validatePlatformPost } from '../connectors/limits.js';

const router = Router();
router.use(requireAuth);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_IMAGE_TYPES.includes(file.mimetype)) {
      const err = new Error(`Unsupported image type: ${file.mimetype}`);
      err.status = 400;
      return cb(err);
    }
    cb(null, true);
  },
});

export function validateTargets(targets = [], body = '', media = []) {
  const errors = [];
  for (const t of targets) {
    const text = (t.text !== undefined && t.text !== '') ? t.text : body;
    const res = validatePlatformPost({ platform: t.platform, text, media });
    if (!res.valid) errors.push(...res.errors);
  }
  return errors;
}

router.post('/upload', upload.single('image'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No image file provided' });
  const dataUrl = `data:${req.file.mimetype};base64,${req.file.buffer.toString('base64')}`;
  res.json({
    media: {
      url: dataUrl,
      filename: req.file.originalname,
      mimeType: req.file.mimetype,
      size: req.file.size,
    },
  });
});

router.get('/', async (req, res, next) => {
  try {
    const filter = {};
    if (req.user.role === 'creator') filter.createdBy = req.user._id;
    if (req.query.status) filter.status = req.query.status;
    if (req.query.type) filter.type = req.query.type;
    if (req.query.search) {
      filter.$or = [
        { title: { $regex: req.query.search, $options: 'i' } },
        { body: { $regex: req.query.search, $options: 'i' } },
      ];
    }
    const items = await Content.find(filter)
      .populate('createdBy', 'name email role')
      .sort({ updatedAt: -1 })
      .limit(100);
    res.json({ items });
  } catch (err) {
    next(err);
  }
});

router.get('/recently-approved', async (req, res, next) => {
  try {
    const logs = await AuditLog.find({ entityType: 'content', action: 'approved' })
      .sort({ createdAt: -1 })
      .limit(30)
      .lean();

    const seen = new Set();
    const latestLogs = [];
    for (const log of logs) {
      const idStr = String(log.entityId);
      if (seen.has(idStr)) continue;
      seen.add(idStr);
      latestLogs.push(log);
    }

    const contentIds = latestLogs.map((l) => l.entityId);
    const contentFilter = { _id: { $in: contentIds } };
    if (req.user.role === 'creator') {
      contentFilter.createdBy = req.user._id;
    }

    const docs = await Content.find(contentFilter)
      .populate('createdBy', 'name email role')
      .lean();
    const docMap = new Map(docs.map((d) => [String(d._id), d]));

    const items = latestLogs
      .map((log) => {
        const doc = docMap.get(String(log.entityId));
        if (!doc) return null;
        return {
          _id: doc._id,
          title: doc.title,
          type: doc.type,
          status: doc.status,
          version: doc.version,
          createdBy: doc.createdBy,
          approvedBy: {
            _id: log.actorId,
            name: log.actorName || 'Reviewer',
            role: log.actorRole || '',
          },
          approvedAt: log.createdAt,
          comment: log.comment || '',
        };
      })
      .filter(Boolean)
      .slice(0, 15);

    res.json({ items });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const content = await Content.findById(req.params.id).populate('createdBy', 'name email role');
    if (!content) return res.status(404).json({ error: 'Content not found' });
    if (req.user.role === 'creator' && String(content.createdBy?._id || content.createdBy) !== String(req.user._id)) {
      return res.status(403).json({ error: 'Forbidden' });
    }
    const targets = await PublishTarget.find({ contentId: content._id, status: { $ne: 'cancelled' } })
      .populate('accountId', 'platform name handle');
    const auditLogs = await AuditLog.find({ entityType: 'content', entityId: content._id })
      .sort({ createdAt: -1 });
    res.json({ content, targets, auditLogs });
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const { type = 'post', title = '', body = '', media = [], targets = [] } = req.body;
    const errors = validateTargets(targets, body, media);
    if (errors.length > 0) {
      return res.status(400).json({ error: errors.join('; '), errors });
    }

    const content = await Content.create({
      type,
      title,
      body,
      media,
      status: 'draft',
      version: 1,
      createdBy: req.user._id,
    });

    if (targets.length > 0) {
      const accountIds = targets.map((t) => t.accountId);
      const accounts = await SocialAccount.find({ _id: { $in: accountIds } });
      const accountMap = new Map(accounts.map((a) => [a._id.toString(), a]));

      const targetDocs = targets
        .filter((t) => accountMap.has(String(t.accountId)))
        .map((t) => ({
          contentId: content._id,
          accountId: t.accountId,
          platform: accountMap.get(String(t.accountId)).platform,
          text: t.text || '',
          status: 'pending',
          scheduledAt: t.scheduledAt || null,
          timezone: t.timezone || req.user.timezone || 'UTC',
        }));
      if (targetDocs.length > 0) await PublishTarget.insertMany(targetDocs);
    }

    await AuditLog.create({
      entityType: 'content',
      entityId: content._id,
      action: 'created',
      actorId: req.user._id,
      actorName: req.user.name,
      actorRole: req.user.role,
      toStatus: 'draft',
    });

    res.status(201).json({ content });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', async (req, res, next) => {
  try {
    const content = await Content.findById(req.params.id);
    if (!content) return res.status(404).json({ error: 'Content not found' });
    if (req.user.role === 'creator' && String(content.createdBy) !== String(req.user._id)) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const { title, body, media, type, targets } = req.body;
    const nextBody = body !== undefined ? body : content.body;
    const nextMedia = media !== undefined ? media : content.media;

    if (targets !== undefined) {
      const errors = validateTargets(targets, nextBody, nextMedia);
      if (errors.length > 0) {
        return res.status(400).json({ error: errors.join('; '), errors });
      }
    }

    await resetApprovalOnEdit({ content, actor: req.user });

    if (title !== undefined) content.title = title;
    if (body !== undefined) content.body = body;
    if (media !== undefined) content.media = media;
    if (type !== undefined) content.type = type;
    await content.save();

    if (targets !== undefined) {
      await PublishTarget.deleteMany({ contentId: content._id, status: { $in: ['pending', 'cancelled'] } });
      const accountIds = targets.map((t) => t.accountId);
      const accounts = await SocialAccount.find({ _id: { $in: accountIds } });
      const accountMap = new Map(accounts.map((a) => [a._id.toString(), a]));

      const targetDocs = targets
        .filter((t) => accountMap.has(String(t.accountId)))
        .map((t) => ({
          contentId: content._id,
          accountId: t.accountId,
          platform: accountMap.get(String(t.accountId)).platform,
          text: t.text || '',
          status: 'pending',
          scheduledAt: t.scheduledAt || null,
          timezone: t.timezone || req.user.timezone || 'UTC',
        }));
      if (targetDocs.length > 0) await PublishTarget.insertMany(targetDocs);
    }

    res.json({ content });
  } catch (err) {
    next(err);
  }
});

export default router;
