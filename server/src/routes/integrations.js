import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { SocialAccount } from '../models/SocialAccount.js';
import { ensureDemoSocialAccounts } from '../seed/seedSocialAccounts.js';
import { getConnector } from '../connectors/registry.js';
import { signOAuthState, verifyOAuthState } from '../connectors/crypto.js';
import { getMockMode, setMockMode } from '../connectors/mockConnector.js';
import { env } from '../config/env.js';

const router = Router();

function getDefaultIntegrationsPath(role) {
  const safeRole = ['admin', 'manager'].includes(role) ? role : 'admin';
  return `/app/${safeRole}/integrations`;
}

// OAuth callbacks arrive via external browser redirect; state HMAC verifies user & platform.
router.get('/:platform/callback', async (req, res, next) => {
  let returnPath = '/app/admin/integrations';
  try {
    const { platform } = req.params;
    const { code, state, error, error_description: errorDescription } = req.query;
    const payload = verifyOAuthState(state);
    if (payload.platform !== platform) {
      return res.status(400).json({ error: 'OAuth state platform mismatch' });
    }
    returnPath = payload.returnPath || getDefaultIntegrationsPath(payload.role);

    if (error) {
      const msg = String(errorDescription || error);
      if (req.headers.accept?.includes('application/json')) {
        return res.status(400).json({ error: msg });
      }
      return res.redirect(`${env.CLIENT_URL}${returnPath}?oauth_error=${encodeURIComponent(msg)}`);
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
    res.redirect(`${env.CLIENT_URL}${returnPath}?connected=${encodeURIComponent(platform)}`);
  } catch (err) {
    if (!req.headers.accept?.includes('application/json')) {
      return res.redirect(
        `${env.CLIENT_URL}${returnPath}?oauth_error=${encodeURIComponent(err.message || 'OAuth callback failed')}`
      );
    }
    next(err);
  }
});

router.use(requireAuth);

router.get('/', requireRole('admin', 'manager'), async (_req, res, next) => {
  try {
    await ensureDemoSocialAccounts();
    const accounts = await SocialAccount.find()
      .select('+accessTokenEnc +apiKeyEnc')
      .sort({ platform: 1, name: 1 })
      .lean();
    const enriched = accounts.map((a) => {
      const hasCredentials = Boolean(a.accessTokenEnc || a.apiKeyEnc);
      const { accessTokenEnc: _at, refreshTokenEnc: _rt, apiKeyEnc: _ak, ...safe } = a;
      return {
        ...safe,
        hasCredentials,
        mockMode: env.NODE_ENV !== 'production' ? getMockMode(a.platform) : undefined,
      };
    });
    res.json({
      accounts: enriched,
      isDev: env.NODE_ENV !== 'production',
      devtoEnvConfigured: Boolean(env.DEVTO_API_KEY),
      devtoDraftMode: env.DEVTO_DRAFT_MODE !== 'false',
    });
  } catch (err) {
    next(err);
  }
});

router.post('/:platform/connect', requireRole('admin', 'manager'), async (req, res, next) => {
  try {
    const { platform } = req.params;
    const connector = getConnector(platform);

    if (platform === 'devto') {
      const providedKey = req.body?.apiKey?.trim();
      const apiKey = providedKey || (req.body?.useEnv !== false ? env.DEVTO_API_KEY : '');
      if (!apiKey) {
        return res.status(400).json({ error: 'DEV.to API key is required (enter a key or set DEVTO_API_KEY in server/.env)' });
      }
      const verified = await connector.verifyApiKey(apiKey);
      const account = await SocialAccount.findOneAndUpdate(
        { platform: 'devto' },
        { $set: verified },
        { upsert: true, new: true }
      );
      return res.json({ account });
    }

    const state = signOAuthState({
      platform,
      userId: req.user._id.toString(),
      role: req.user.role,
      returnPath: getDefaultIntegrationsPath(req.user.role),
    });
    const authUrl = await connector.getAuthUrl(state, {
      redirectUri: req.body?.redirectUri,
    });
    res.json({ authUrl });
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
