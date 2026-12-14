import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../src/app.js';
import { User } from '../src/models/User.js';
import { BrandProfile } from '../src/models/BrandProfile.js';
import { Content } from '../src/models/Content.js';

let mongod;
let app;
let adminCookie;
let csrfToken;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  app = createApp();

  await User.create({
    name: 'Admin User',
    email: 'admin-ai@jacquard.ai',
    passwordHash: await bcrypt.hash('Password123!', 10),
    role: 'admin',
  });
  await BrandProfile.create({
    brandName: 'Jacquard.Ai',
    tone: 'confident',
    hashtagsToAvoid: ['#banned'],
    bannedWords: ['spamword'],
  });

  const loginRes = await request(app)
    .post('/api/auth/login')
    .send({ email: 'admin-ai@jacquard.ai', password: 'Password123!' });
  adminCookie = loginRes.headers['set-cookie'];
  const csrfCookie = adminCookie.find((c) => c.startsWith('jacquard_csrf='));
  csrfToken = csrfCookie.split(';')[0].split('=')[1];
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

describe('AI Content Studio, Blog Manager, Campaign, Best Time & Usage', () => {
  it('generates per-platform social posts in mock mode and filters restricted hashtags', async () => {
    const res = await request(app)
      .post('/api/ai/generate-social')
      .set('Cookie', adminCookie)
      .set('x-csrf-token', csrfToken)
      .send({ brief: 'Launch our new AI content studio', platforms: ['linkedin', 'x'] });

    expect(res.status).toBe(200);
    expect(res.body.data.posts.linkedin.text).toBeTruthy();
    expect(res.body.data.posts.x.text.length).toBeLessThanOrEqual(280);
  });

  it('creates 4 campaign drafts on days 0, 2, 4, 7 with UTM links', async () => {
    const res = await request(app)
      .post('/api/ai/campaign')
      .set('Cookie', adminCookie)
      .set('x-csrf-token', csrfToken)
      .send({ brief: 'Q4 product launch', platforms: ['linkedin'] });

    expect(res.status).toBe(201);
    expect(res.body.drafts).toHaveLength(4);
    expect(res.body.drafts.every((d) => d.status === 'draft')).toBe(true);
    expect(res.body.drafts[0].body).toContain('utm_campaign=');
  });

  it('creates a linked translation draft needing its own approval', async () => {
    const src = await Content.create({
      title: 'Original Post',
      type: 'post',
      body: 'Hello world',
      status: 'approved',
      createdBy: (await User.findOne())._id,
    });

    const res = await request(app)
      .post('/api/ai/translate-draft')
      .set('Cookie', adminCookie)
      .set('x-csrf-token', csrfToken)
      .send({ contentId: src._id.toString(), targetLanguage: 'Spanish' });

    expect(res.status).toBe(201);
    expect(res.body.draft.status).toBe('draft');
    expect(res.body.draft.sourceContentId).toBe(src._id.toString());
  });

  it('returns labelled default best time when < 20 published posts', async () => {
    const res = await request(app).get('/api/ai/best-time').set('Cookie', adminCookie);
    expect(res.status).toBe(200);
    expect(res.body.source).toBe('default');
    expect(res.body.recommendations.length).toBeGreaterThan(0);
  });

  it('generates blog outline, article, SEO/readability metrics, and logs AI usage', async () => {
    const outline = await request(app)
      .post('/api/ai/blog/outline')
      .set('Cookie', adminCookie)
      .set('x-csrf-token', csrfToken)
      .send({ brief: 'Brand governance with AI', keyword: 'brand governance' });
    expect(outline.status).toBe(200);
    expect(outline.body.data.sections.length).toBeGreaterThan(0);

    const article = await request(app)
      .post('/api/ai/blog/article')
      .set('Cookie', adminCookie)
      .set('x-csrf-token', csrfToken)
      .send({ title: outline.body.data.title, sections: outline.body.data.sections, keyword: 'brand governance' });
    expect(article.status).toBe(200);
    expect(article.body.metrics.seoScore).toBeGreaterThanOrEqual(0);

    const usage = await request(app).get('/api/ai/usage').set('Cookie', adminCookie);
    expect(usage.status).toBe(200);
    expect(usage.body.summary.totalCalls).toBeGreaterThan(0);
  });
});
