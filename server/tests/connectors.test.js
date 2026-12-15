import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { encryptToken, decryptToken, signOAuthState, verifyOAuthState } from '../src/connectors/crypto.js';
import { AuthExpiredError, RateLimitError, TransientError, PermanentError } from '../src/connectors/errors.js';
import { getConnector } from '../src/connectors/registry.js';
import { setMockMode } from '../src/connectors/mockConnector.js';
import { htmlToMarkdown } from '../src/connectors/devtoConnector.js';
import { env } from '../src/config/env.js';

describe('Connectors, Crypto, Mocks, LinkedIn & DEV.to', () => {
  beforeEach(() => {
    setMockMode('x', 'success');
    setMockMode('instagram', 'success');
    setMockMode('facebook', 'success');
    setMockMode('ghost', 'success');
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('encrypts/decrypts tokens and signs/verifies OAuth state', () => {
    const enc = encryptToken('secret-token-123');
    expect(enc).not.toContain('secret-token-123');
    expect(decryptToken(enc)).toBe('secret-token-123');

    const state = signOAuthState({ platform: 'linkedin', userId: 'u1' });
    const verified = verifyOAuthState(state);
    expect(verified.platform).toBe('linkedin');
    expect(() => verifyOAuthState(`${state}tampered`)).toThrow();
  });

  it('runs mock connectors and dev simulation modes (expired, rate_limit, server_error)', async () => {
    const x = getConnector('x');
    expect(x.limits().maxChars).toBe(280);

    const ok = await x.publish({}, { text: 'Hello world #jacquard' });
    expect(ok.simulated).toBe(true);
    expect(ok.externalId).toMatch(/^mock_x_/);

    setMockMode('x', 'expired');
    await expect(x.publish({}, { text: 'Hello' })).rejects.toThrow(AuthExpiredError);

    setMockMode('x', 'rate_limit');
    await expect(x.publish({}, { text: 'Hello' })).rejects.toThrow(RateLimitError);

    setMockMode('x', 'server_error');
    await expect(x.publish({}, { text: 'Hello' })).rejects.toThrow(TransientError);
  });

  it('validates LinkedIn dry-run publishing and unavailable metrics', async () => {
    const prevDryRun = env.LINKEDIN_DRY_RUN;
    env.LINKEDIN_DRY_RUN = 'true';
    try {
      const li = getConnector('linkedin');
      const url = await li.getAuthUrl('state123');
      expect(url).toContain('openid+profile+w_member_social');

      const res = await li.publish({ handle: 'jacquard-ai' }, { text: 'LinkedIn update' });
      expect(res.simulated).toBe(true);
      expect(res.externalId).toMatch(/^urn:li:share:simulated_/);

      const metrics = await li.fetchMetrics({}, res.externalId);
      expect(metrics.impressions).toBe('unavailable');
    } finally {
      env.LINKEDIN_DRY_RUN = prevDryRun;
    }
  });

  it('converts HTML to markdown and publishes DEV.to draft via Forem API v1', async () => {
    expect(htmlToMarkdown('<h1>Title</h1><p>Hello <strong>world</strong></p>')).toBe('# Title\n\nHello **world**');

    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
      if (String(url).endsWith('/users/me')) {
        return new Response(JSON.stringify({ id: 42, name: 'Jacquard', username: 'jacquard_ai' }), { status: 200 });
      }
      if (String(url).endsWith('/articles')) {
        return new Response(JSON.stringify({ id: 999, url: 'https://dev.to/jacquard_ai/draft-999' }), { status: 201 });
      }
      if (String(url).includes('/articles/me/published')) {
        return new Response(JSON.stringify([]), { status: 200 });
      }
      if (String(url).includes('/articles/me/unpublished')) {
        return new Response(JSON.stringify([{ id: 999 }]), { status: 200 });
      }
      if (String(url).includes('/comments')) {
        return new Response(JSON.stringify([{ id_code: 'c1', body_html: '<p>Nice</p>', user: { username: 'reader' } }]), { status: 200 });
      }
      return new Response('{}', { status: 404 });
    });

    const devto = getConnector('devto');
    const verified = await devto.verifyApiKey('devto_test_key');
    expect(verified.handle).toBe('jacquard_ai');
    expect(verified.apiKeyEnc).toBeTruthy();

    const pub = await devto.publish(verified, {
      title: 'Test Draft',
      text: '<p>Body content</p>',
      tags: ['ai', 'javascript'],
    });
    expect(pub.externalId).toBe('999');
    expect(pub.state).toBe('unpublished');
    expect(pub.draft).toBe(true);

    const comments = await devto.fetchComments(verified, '999');
    expect(comments[0].canReply).toBe(false);
    expect(comments[0].replyMode).toBe('copy_reply');
    await expect(devto.reply()).rejects.toThrow(PermanentError);
    expect(fetchMock).toHaveBeenCalled();
  });
});
