import { describe, it, expect, beforeAll, afterAll, afterEach, vi } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../src/app.js';
import { User } from '../src/models/User.js';
import { env } from '../src/config/env.js';

let mongod;
let app;
let adminCookie;
let adminCsrf;
let managerCookie;
let managerCsrf;
let creatorCookie;
let creatorCsrf;

const originalFetch = globalThis.fetch;

async function loginAs(email, password) {
  const res = await request(app).post('/api/auth/login').send({ email, password });
  const cookies = res.headers['set-cookie'];
  const csrf = cookies.find((c) => c.startsWith('jacquard_csrf=')).split(';')[0].split('=')[1];
  return { cookies, csrf };
}

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  app = createApp();

  await User.create([
    {
      name: 'Smoke Admin',
      email: 'smoke-admin@jacquard.ai',
      passwordHash: await bcrypt.hash('Password123!', 10),
      role: 'admin',
    },
    {
      name: 'Smoke Manager',
      email: 'smoke-manager@jacquard.ai',
      passwordHash: await bcrypt.hash('Password123!', 10),
      role: 'manager',
    },
    {
      name: 'Smoke Creator',
      email: 'smoke-creator@jacquard.ai',
      passwordHash: await bcrypt.hash('Password123!', 10),
      role: 'creator',
    },
  ]);

  ({ cookies: adminCookie, csrf: adminCsrf } = await loginAs('smoke-admin@jacquard.ai', 'Password123!'));
  ({ cookies: managerCookie, csrf: managerCsrf } = await loginAs('smoke-manager@jacquard.ai', 'Password123!'));
  ({ cookies: creatorCookie, csrf: creatorCsrf } = await loginAs('smoke-creator@jacquard.ai', 'Password123!'));
});

afterEach(() => {
  globalThis.fetch = originalFetch;
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

describe('Full Smoke Test: Social Accounts -> Blog Draft -> Approve -> LinkedIn & DEV.to Publish', () => {
  it('connects DEV.to, Demo OAuth, LinkedIn OAuth, publishes approved blog to both, and disconnects cleanly', async () => {
    // 1. List integrations & verify secrets are never leaked
    const listRes = await request(app).get('/api/integrations').set('Cookie', adminCookie);
    expect(listRes.status).toBe(200);
    expect(listRes.body.accounts.length).toBeGreaterThanOrEqual(5);
    for (const acc of listRes.body.accounts) {
      expect(acc.accessTokenEnc).toBeUndefined();
      expect(acc.apiKeyEnc).toBeUndefined();
      expect(typeof acc.hasCredentials).toBe('boolean');
    }

    // 2. Connect DEV.to with API key
    globalThis.fetch = vi.fn(async (url) => {
      if (String(url).includes('dev.to/api/users/me')) {
        return new Response(JSON.stringify({ id: 42, name: 'Jacquard Dev', username: 'jacquard_dev' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (String(url).includes('dev.to/api/articles')) {
        return new Response(
          JSON.stringify({ id: 9001, url: 'https://dev.to/jacquard_dev/smoke-test-post' }),
          { status: 201, headers: { 'Content-Type': 'application/json' } }
        );
      }
      throw new Error(`Unexpected fetch URL: ${url}`);
    });

    const devtoConnect = await request(app)
      .post('/api/integrations/devto/connect')
      .set('Cookie', adminCookie)
      .set('x-csrf-token', adminCsrf)
      .send({ apiKey: 'devto_test_key_12345' });
    expect(devtoConnect.status).toBe(200);
    expect(devtoConnect.body.account.status).toBe('connected');
    expect(devtoConnect.body.account.handle).toBe('jacquard_dev');

    // 2b. Verify Sync .env Key (useEnv: true) uses env.DEVTO_API_KEY when no apiKey is passed
    const prevDevtoEnv = env.DEVTO_API_KEY;
    env.DEVTO_API_KEY = 'devto_env_key_98765';
    try {
      const devtoEnvConnect = await request(app)
        .post('/api/integrations/devto/connect')
        .set('Cookie', adminCookie)
        .set('x-csrf-token', adminCsrf)
        .send({ useEnv: true });
      expect(devtoEnvConnect.status).toBe(200);
      expect(devtoEnvConnect.body.account.status).toBe('connected');
    } finally {
      env.DEVTO_API_KEY = prevDevtoEnv;
    }

    // 3. Connect Demo OAuth platform (instagram) through /connect -> /callback
    const igConnect = await request(app)
      .post('/api/integrations/instagram/connect')
      .set('Cookie', adminCookie)
      .set('x-csrf-token', adminCsrf)
      .send({});
    expect(igConnect.status).toBe(200);
    expect(igConnect.body.authUrl).toContain('/api/integrations/instagram/callback');

    const igCallback = await request(app).get(igConnect.body.authUrl);
    expect(igCallback.status).toBe(302);
    expect(igCallback.headers.location).toContain('/app/admin/integrations?connected=instagram');

    // 4. Connect LinkedIn OAuth as manager -> verifies role-aware redirect
    const prevLiId = env.LINKEDIN_CLIENT_ID;
    const prevLiSecret = env.LINKEDIN_CLIENT_SECRET;
    const prevLiRedirect = env.LINKEDIN_REDIRECT_URI;
    env.LINKEDIN_CLIENT_ID = 'test-li-client';
    env.LINKEDIN_CLIENT_SECRET = 'test-li-secret';
    env.LINKEDIN_REDIRECT_URI = 'http://localhost:5000/api/integrations/linkedin/callback';

    try {
      globalThis.fetch = vi.fn(async (url) => {
        if (String(url).includes('linkedin.com/oauth/v2/accessToken')) {
          return new Response(JSON.stringify({ access_token: 'li_access_123', expires_in: 3600 }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          });
        }
        if (String(url).includes('api.linkedin.com/v2/userinfo')) {
          return new Response(JSON.stringify({ sub: 'abc123', name: 'Jacquard LinkedIn', email: 'li@jacquard.ai' }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          });
        }
        if (String(url).includes('api.linkedin.com/rest/posts')) {
          return new Response('', {
            status: 201,
            headers: { 'x-restli-id': 'urn:li:share:smoke_test_999' },
          });
        }
        if (String(url).includes('dev.to/api/articles/me/')) {
          return new Response(JSON.stringify([{ id: 9002, published: false }]), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          });
        }
        if (String(url).includes('dev.to/api/articles')) {
          return new Response(
            JSON.stringify({ id: 9002, url: 'https://dev.to/jacquard_dev/smoke-test-blog' }),
            { status: 201, headers: { 'Content-Type': 'application/json' } }
          );
        }
        throw new Error(`Unexpected fetch URL: ${url}`);
      });

      const liConnect = await request(app)
        .post('/api/integrations/linkedin/connect')
        .set('Cookie', managerCookie)
        .set('x-csrf-token', managerCsrf)
        .send({});
      expect(liConnect.status).toBe(200);
      expect(liConnect.body.authUrl).toContain('linkedin.com/oauth/v2/authorization');

      const parsedAuth = new URL(liConnect.body.authUrl);
      const state = parsedAuth.searchParams.get('state');
      const liCallback = await request(app).get(
        `/api/connect/linkedin/callback?code=li_auth_code&state=${encodeURIComponent(state)}`
      );
      expect(liCallback.status).toBe(302);
      expect(liCallback.headers.location).toContain('/app/manager/integrations?connected=linkedin');

      // Verify credentials are now marked present
      const afterConnect = await request(app).get('/api/integrations').set('Cookie', adminCookie);
      const liAcc = afterConnect.body.accounts.find((a) => a.platform === 'linkedin');
      const devAcc = afterConnect.body.accounts.find((a) => a.platform === 'devto');
      expect(liAcc.hasCredentials).toBe(true);
      expect(devAcc.hasCredentials).toBe(true);

      // 5. Creator drafts blog -> submits -> Admin approves -> publishes to both LinkedIn & DEV.to
      const draftRes = await request(app)
        .post('/api/content')
        .set('Cookie', creatorCookie)
        .set('x-csrf-token', creatorCsrf)
        .send({
          type: 'article',
          title: 'Smoke Test Editorial',
          body: '<h2>Overview</h2><p>Full end-to-end publishing verification.</p>',
        });
      expect(draftRes.status).toBe(201);
      const contentId = draftRes.body.content._id;

      const submitRes = await request(app)
        .post(`/api/content/${contentId}/submit`)
        .set('Cookie', creatorCookie)
        .set('x-csrf-token', creatorCsrf)
        .send({});
      expect(submitRes.status).toBe(200);
      expect(submitRes.body.content.status).toBe('in_review');

      const approveRes = await request(app)
        .post(`/api/content/${contentId}/approve`)
        .set('Cookie', adminCookie)
        .set('x-csrf-token', adminCsrf)
        .send({});
      expect(approveRes.status).toBe(200);
      expect(approveRes.body.content.status).toBe('approved');

      const recentRes = await request(app).get('/api/content/recently-approved').set('Cookie', adminCookie);
      expect(recentRes.status).toBe(200);
      const recentItem = recentRes.body.items.find((i) => i._id === contentId);
      expect(recentItem).toBeTruthy();
      expect(recentItem.approvedBy.name).toBe('Smoke Admin');
      expect(recentItem.approvedBy.role).toBe('admin');

      const pubLi = await request(app)
        .post(`/api/content/${contentId}/publish-platform`)
        .set('Cookie', adminCookie)
        .set('x-csrf-token', adminCsrf)
        .send({ platform: 'linkedin' });
      expect(pubLi.status).toBe(200);
      expect(pubLi.body.outcome).toBe('published');

      const pubDevto = await request(app)
        .post(`/api/content/${contentId}/publish-platform`)
        .set('Cookie', adminCookie)
        .set('x-csrf-token', adminCsrf)
        .send({ platform: 'devto' });
      expect(pubDevto.status).toBe(200);
      expect(pubDevto.body.outcome).toBe('published');
      expect(pubDevto.body.url).toBe('https://dev.to/jacquard_dev/smoke-test-blog');
      expect(pubDevto.body.content.status).toBe('published');

      // 6. Admin disconnects LinkedIn -> status becomes revoked & hasCredentials becomes false
      const discRes = await request(app)
        .post(`/api/integrations/${liAcc._id}/disconnect`)
        .set('Cookie', adminCookie)
        .set('x-csrf-token', adminCsrf)
        .send({});
      expect(discRes.status).toBe(200);
      expect(discRes.body.account.status).toBe('revoked');

      const afterDisc = await request(app).get('/api/integrations').set('Cookie', adminCookie);
      const liAfter = afterDisc.body.accounts.find((a) => a.platform === 'linkedin');
      expect(liAfter.hasCredentials).toBe(false);
    } finally {
      env.LINKEDIN_CLIENT_ID = prevLiId;
      env.LINKEDIN_CLIENT_SECRET = prevLiSecret;
      env.LINKEDIN_REDIRECT_URI = prevLiRedirect;
    }
  });
});
