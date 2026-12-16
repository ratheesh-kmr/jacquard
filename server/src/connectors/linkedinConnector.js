import { DateTime } from 'luxon';
import { BaseConnector } from './base.js';
import { AuthExpiredError, PermanentError, RateLimitError, TransientError } from './errors.js';
import { decryptToken, encryptToken } from './crypto.js';
import { env } from '../config/env.js';

const LINKEDIN_SCOPES = ['openid', 'profile', 'w_member_social'];
function getActiveLinkedInVersion() {
  return process.env.LINKEDIN_API_VERSION || DateTime.utc().minus({ months: 2 }).toFormat('yyyyMM');
}

function mapHttpError(status, message, retryAfterHeader) {
  if (status === 401 || status === 403) {
    return new AuthExpiredError(message || 'LinkedIn token expired or revoked');
  }
  if (status === 429) {
    return new RateLimitError(retryAfterHeader || 60, message || 'LinkedIn rate limit exceeded');
  }
  if (status >= 500) {
    return new TransientError(message || `LinkedIn server error (${status})`);
  }
  return new PermanentError(message || `LinkedIn request failed (${status})`);
}

export class LinkedInConnector extends BaseConnector {
  constructor() {
    super('linkedin');
  }

  async getAuthUrl(state, opts = {}) {
    if (!env.LINKEDIN_CLIENT_ID || !env.LINKEDIN_REDIRECT_URI) {
      throw new PermanentError('LinkedIn OAuth credentials are not configured');
    }
    const params = new URLSearchParams({
      response_type: 'code',
      client_id: env.LINKEDIN_CLIENT_ID,
      redirect_uri: opts.redirectUri || env.LINKEDIN_REDIRECT_URI,
      state,
      scope: LINKEDIN_SCOPES.join(' '),
    });
    return `https://www.linkedin.com/oauth/v2/authorization?${params.toString()}`;
  }

  async handleCallback({ code, redirectUri }) {
    if (!code) throw new PermanentError('Missing LinkedIn authorization code');
    const body = new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      client_id: env.LINKEDIN_CLIENT_ID,
      client_secret: env.LINKEDIN_CLIENT_SECRET,
      redirect_uri: redirectUri || env.LINKEDIN_REDIRECT_URI,
    });

    const tokenRes = await fetch('https://www.linkedin.com/oauth/v2/accessToken', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
    });

    if (!tokenRes.ok) {
      const errText = await tokenRes.text();
      throw mapHttpError(tokenRes.status, `LinkedIn token exchange failed: ${errText}`);
    }

    const tokenData = await tokenRes.json();
    if (!tokenData?.access_token) {
      throw new AuthExpiredError('LinkedIn token exchange returned no access_token');
    }
    const userRes = await fetch('https://api.linkedin.com/v2/userinfo', {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });

    if (!userRes.ok) {
      const errText = await userRes.text();
      throw mapHttpError(userRes.status, `LinkedIn userinfo failed: ${errText}`);
    }

    const profile = await userRes.json();
    const personUrn = `urn:li:person:${profile.sub}`;

    return {
      accessTokenEnc: encryptToken(tokenData.access_token),
      refreshTokenEnc: tokenData.refresh_token ? encryptToken(tokenData.refresh_token) : null,
      expiresAt: tokenData.expires_in ? new Date(Date.now() + tokenData.expires_in * 1000) : null,
      scopes: LINKEDIN_SCOPES,
      externalAccountId: personUrn,
      name: profile.name || 'LinkedIn Member',
      handle: profile.email || profile.sub,
      metadata: { personUrn },
      status: 'connected',
    };
  }

  async publish(account, post) {
    const check = this.validate(post);
    if (!check.valid) {
      throw new PermanentError(check.errors.join('; '));
    }

    const isDryRun = env.LINKEDIN_DRY_RUN !== 'false';
    if (isDryRun) {
      const simulatedUrn = `urn:li:share:simulated_${Date.now()}`;
      console.info(`[LinkedIn DRY RUN] Validated post for ${account?.handle || 'member'} -> ${simulatedUrn}`);
      return {
        externalId: simulatedUrn,
        url: null,
        simulated: true,
        label: 'simulated (LINKEDIN_DRY_RUN=true)',
      };
    }

    const accessToken = decryptToken(account.accessTokenEnc);
    if (!accessToken) throw new AuthExpiredError('LinkedIn access token missing');
    const author = account.externalAccountId || account.metadata?.personUrn;
    if (!author) throw new PermanentError('LinkedIn person URN missing on account');

    const payload = {
      author,
      commentary: post.text,
      visibility: 'PUBLIC',
      distribution: {
        feedDistribution: 'MAIN_FEED',
        targetEntities: [],
        thirdPartyDistributionChannels: [],
      },
      lifecycleState: 'PUBLISHED',
      isReshareDisabledByAuthor: false,
    };

    const res = await fetch('https://api.linkedin.com/rest/posts', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
        'X-Restli-Protocol-Version': '2.0.0',
        'LinkedIn-Version': getActiveLinkedInVersion(),
      },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const errText = await res.text();
      throw mapHttpError(res.status, errText, res.headers.get('retry-after'));
    }

    const postUrn = res.headers.get('x-restli-id') || `urn:li:share:${Date.now()}`;
    return { externalId: postUrn, url: `https://www.linkedin.com/feed/update/${postUrn}`, simulated: false };
  }

  async fetchMetrics(_account, externalId) {
    return {
      externalId,
      impressions: 'unavailable',
      likes: 'unavailable',
      comments: 'unavailable',
      shares: 'unavailable',
    };
  }

  async fetchComments(_account, _externalId) {
    return [];
  }

  async reply(_account, _externalId, _commentId, _text) {
    throw new PermanentError('LinkedIn comment reply requires Community Management API permissions');
  }
}
