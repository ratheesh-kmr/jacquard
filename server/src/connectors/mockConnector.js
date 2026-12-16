import { BaseConnector } from './base.js';
import { AuthExpiredError, PermanentError, RateLimitError, TransientError } from './errors.js';
import { encryptToken } from './crypto.js';
import { env } from '../config/env.js';

const mockModes = new Map();

export function setMockMode(platform, mode) {
  if (env.NODE_ENV === 'production') {
    throw new PermanentError('Mock simulation switch is disabled in production');
  }
  const allowed = ['success', 'expired', 'rate_limit', 'server_error'];
  if (!allowed.includes(mode)) {
    throw new PermanentError(`Invalid mock mode: ${mode}`);
  }
  mockModes.set(platform, mode);
}

export function getMockMode(platform) {
  if (env.NODE_ENV === 'production') return 'success';
  return mockModes.get(platform) || 'success';
}

function maybeThrowSimulatedError(platform, account) {
  if (env.NODE_ENV === 'production') return;
  const mode = account?.metadata?.mockMode || getMockMode(platform);
  if (mode === 'expired') {
    throw new AuthExpiredError(`${platform} mock token expired`);
  }
  if (mode === 'rate_limit') {
    throw new RateLimitError(45, `${platform} mock rate limit exceeded`);
  }
  if (mode === 'server_error') {
    throw new TransientError(`${platform} mock upstream 503 error`);
  }
}

export class MockConnector extends BaseConnector {
  async getAuthUrl(state, opts = {}) {
    if (opts.redirectUri) {
      return `${opts.redirectUri}?mock_oauth=${this.platform}&state=${encodeURIComponent(state)}`;
    }
    return `/api/integrations/${this.platform}/callback?code=mock_code_${Date.now()}&state=${encodeURIComponent(state)}`;
  }

  async handleCallback({ code = 'mock_code' } = {}) {
    return {
      accessTokenEnc: encryptToken(`mock_${this.platform}_token_${code}`),
      refreshTokenEnc: encryptToken(`mock_${this.platform}_refresh_${code}`),
      expiresAt: new Date(Date.now() + 30 * 24 * 3600 * 1000),
      scopes: ['read', 'write'],
      externalAccountId: `mock_${this.platform}_acct`,
      handle: `@jacquard_${this.platform}`,
      name: `Jacquard ${this.limits()?.label || this.platform}`,
      status: 'connected',
    };
  }

  async publish(account, post) {
    maybeThrowSimulatedError(this.platform, account);
    const check = this.validate(post);
    if (!check.valid) {
      throw new PermanentError(check.errors.join('; '));
    }
    const id = `mock_${this.platform}_${Date.now()}`;
    return {
      externalId: id,
      url: `https://mock.${this.platform}.local/posts/${id}`,
      simulated: true,
    };
  }

  async fetchMetrics(account, externalId) {
    maybeThrowSimulatedError(this.platform, account);
    return {
      externalId,
      impressions: 1240,
      likes: 84,
      comments: 12,
      shares: 9,
      simulated: true,
    };
  }

  async fetchComments(account, externalId) {
    maybeThrowSimulatedError(this.platform, account);
    return [
      {
        id: `c_${externalId}_1`,
        author: 'alex_dev',
        text: 'Great breakdown of the architecture!',
        createdAt: new Date().toISOString(),
        canReply: true,
      },
    ];
  }

  async reply(account, externalId, commentId, text) {
    maybeThrowSimulatedError(this.platform, account);
    if (!text?.trim()) throw new PermanentError('Reply text is required');
    return {
      id: `r_${externalId}_${commentId}_${Date.now()}`,
      text,
      simulated: true,
    };
  }
}
