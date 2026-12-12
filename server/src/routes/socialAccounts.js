import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { ensureDemoSocialAccounts } from '../seed/seedSocialAccounts.js';
import { PLATFORM_LIMITS, ALLOWED_IMAGE_TYPES } from '../connectors/limits.js';

const router = Router();
router.use(requireAuth);

router.get('/social-accounts', async (_req, res, next) => {
  try {
    const accounts = await ensureDemoSocialAccounts();
    res.json({ accounts });
  } catch (err) {
    next(err);
  }
});

router.get('/limits', (_req, res) => {
  res.json({ limits: PLATFORM_LIMITS, allowedImageTypes: ALLOWED_IMAGE_TYPES });
});

export default router;
