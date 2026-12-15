import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { SocialAccount } from '../models/SocialAccount.js';
import { ensureDemoSocialAccounts } from '../seed/seedSocialAccounts.js';
import { getConnector } from '../connectors/registry.js';
import { signOAuthState, verifyOAuthState } from '../connectors/crypto.js';
import { getMockMode, setMockMode } from '../connectors/mockConnector.js';
import { env } from '../config/env.js';

const router = Router();

router.use(requireAuth);

router.get('/', requireRole('admin', 'manager'), async (_req, res, next) => {
  try {
    await ensureDemoSocialAccounts();
    const accounts = await SocialAccount.find().sort({ platform: 1, name: 1 }).lean();
    const enriched = accounts.map((a) => ({
      ...a,
      mockMode: env.NODE_ENV !== 'production' ? getMockMode(a.platform) : undefined,
    }));
    res.json({ accounts: enriched, isDev: env.NODE_ENV !== 'production' });
  } catch (err) {
    next(err);
  }
});

router.post('/:platform/connect', requireRole('admin', 'manager'), async (req, res, next) => {
  try {
    const { platform } = req.params;
    const connector = getConnector(platform);

    if (platform === 'devto') {
      const { apiKey } = req.body || {};
      const verified = await connector.verifyApiKey(apiKey);
      const account = await SocialAccount.findOneAndUpdate(
        { platform: 'devto' },
        { $set: verified },
        { upsert: true, new: true }
      );
      return res.json({ account });
    }

    const state = signOAuthState({ platform, userId: req.user._id.toString() });
    const authUrl = await connector.getAuthUrl(state, {
      redirectUri: req.body?.redirectUri,
    });
    res.json({ authUrl });
  } catch (err) {
    next(err);
  }
});

router.get('/:platform/callback', async (req, res, next) => {
  try {
    const { platform } = req.params;
    const { code, state } = req.query;
    const payload = verifyOAuthState(state);
    if (payload.platform !== platform) {
      return res.status(400).json({ error: 'OAuth state platform mismatch' });
    }
    const connector = getConnector(platform);
    const result = await connector.handleCallback({ code });
    const account = await SocialAccount.findOneAndUpdate(
      { platform },
      { $set: result },
      { upsert: true, new: true }
    );
    if (req.headers.accept?.includes('application/json')) {
      return res.json({ account });
    }
    res.redirect(`${env.CLIENT_URL}/integrations?connected=${platform}`);
  } catch (err) {
    next(err);
  }
});

router.post('/:id/disconnect', requireRole('admin'), async (req, res, next) => {
  try {
    const account = await SocialAccount.findByIdAndUpdate(
      req.params.id,
      {
        $set: {
          status: 'revoked',
          accessTokenEnc: null,
          refreshTokenEnc: null,
          apiKeyEnc: null,
        },
      },
      { new: true }
    );
    if (!account) return res.status(404).json({ error: 'Account not found' });
    res.json({ account });
  } catch (err) {
    next(err);
  }
});

router.post('/:platform/mock-mode', requireRole('admin'), (req, res, next) => {
  try {
    const { platform } = req.params;
    const { mode } = req.body || {};
    setMockMode(platform, mode);
    res.json({ platform, mode: getMockMode(platform) });
  } catch (err) {
    next(err);
  }
});

export default router;
