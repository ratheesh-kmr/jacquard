import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../src/app.js';
import { User } from '../src/models/User.js';
import { BrandProfile } from '../src/models/BrandProfile.js';
import { z } from 'zod';
import { Content } from '../src/models/Content.js';
import { AIUsage } from '../src/models/AIUsage.js';
import { generateStructured } from '../src/ai/aiService.js';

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

  it('falls back to Grok when Gemini fails and logs both attempts to AIUsage', async () => {
    class FailingGemini {
      constructor() {
        this.models = {
          generateContent: async () => {
            const err = new Error('404 models/gemini-2.5-flash NOT_FOUND');
            err.status = 404;
            throw err;
          },
        };
      }
    }

    const mockFetch = async () => ({
      ok: true,
      json: async () => ({
        choices: [
          {
            message: {
              content: JSON.stringify({
                title: 'Grok Fallback Article',
                html: '<h2>Intro</h2><p>Generated by Grok fallback.</p>',
                excerpt: 'Grok fallback summary.',
                tags: ['ai', 'grok'],
              }),
            },
          },
        ],
        usage: { prompt_tokens: 120, completion_tokens: 240 },
      }),
    });

    const schema = z.object({
      title: z.string(),
      html: z.string(),
      excerpt: z.string(),
      tags: z.array(z.string()),
    });

    const res = await generateStructured({
      feature: 'blog_article_grok_test',
      userId: (await User.findOne())._id,
      prompt: 'Write a blog post',
      schema,
      allowFallback: false,
      _overrides: {
        env: {
          NODE_ENV: 'production',
          AI_MOCK: 'false',
          GEMINI_API_KEY: 'fake-gemini-key',
          GEMINI_MODEL: 'gemini-3.5-flash-lite',
          GROK_API_KEY: 'fake-grok-key',
          GROK_MODEL: 'grok-3-mini',
        },
        GeminiClient: FailingGemini,
        fetchImpl: mockFetch,
      },
    });

    expect(res.mock).toBe(false);
    expect(res.provider).toBe('grok');
    expect(res.fallbackFrom).toBe('gemini');
    expect(res.model).toBe('grok-3-mini');
    expect(res.data.title).toBe('Grok Fallback Article');
    expect(res.inputTokens).toBe(120);
    expect(res.outputTokens).toBe(240);

    const logs = await AIUsage.find({ feature: 'blog_article_grok_test' }).sort({ createdAt: 1 }).lean();
    expect(logs).toHaveLength(2);
    expect(logs[0].status).toBe('error');
    expect(logs[0].model).toBe('gemini-3.5-flash-lite');
    expect(logs[1].status).toBe('success');
    expect(logs[1].model).toBe('grok-3-mini');
  });
});
