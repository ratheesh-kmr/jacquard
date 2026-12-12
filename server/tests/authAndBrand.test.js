import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import bcrypt from 'bcryptjs';

process.env.MONGO_URI = 'mongodb://localhost:27017/test';
process.env.JWT_SECRET = 'test-secret-at-least-16-chars';
process.env.NODE_ENV = 'test';

const { createApp } = await import('../src/app.js');
const { User } = await import('../src/models/User.js');
const { getBrandContext } = await import('../src/services/brandService.js');

let mongo;
let app;

async function loginAs(email, password) {
  const agent = request.agent(app);
  const res = await agent.post('/api/auth/login').send({ email, password });
  expect(res.status).toBe(200);
  const csrfCookie = res.headers['set-cookie']
    .find((c) => c.startsWith('jacquard_csrf='))
    .split(';')[0]
    .split('=')[1];
  return { agent, csrf: csrfCookie };
}

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  app = createApp();

  const passwordHash = await bcrypt.hash('Password123!', 10);
  await User.create([
    { name: 'Admin', email: 'admin@test.ai', passwordHash, role: 'admin', timezone: 'UTC' },
    { name: 'Manager', email: 'manager@test.ai', passwordHash, role: 'manager', timezone: 'UTC' },
    { name: 'Creator', email: 'creator@test.ai', passwordHash, role: 'creator', timezone: 'UTC' },
  ]);
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

describe('Jacquard.Ai API — Health, Auth, Roles, Brand', () => {
  it('GET /api/health reports db connected', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.db).toBe('connected');
  });

  it('creator gets 403 on admin APIs and brand update', async () => {
    const { agent, csrf } = await loginAs('creator@test.ai', 'Password123!');

    const usersRes = await agent.get('/api/users');
    expect(usersRes.status).toBe(403);

    const inviteRes = await agent
      .post('/api/users/invite')
      .set('x-csrf-token', csrf)
      .send({ name: 'X', email: 'x@test.ai', password: 'Password123!', role: 'creator' });
    expect(inviteRes.status).toBe(403);

    const brandRes = await agent
      .put('/api/brand')
      .set('x-csrf-token', csrf)
      .send({ brandName: 'Hack', tone: 'loud' });
    expect(brandRes.status).toBe(403);
  });

  it('manager can update brand profile and getBrandContext returns compact text', async () => {
    const { agent, csrf } = await loginAs('manager@test.ai', 'Password123!');
    const res = await agent
      .put('/api/brand')
      .set('x-csrf-token', csrf)
      .send({
        brandName: 'Jacquard.Ai',
        tone: 'Crisp, modern',
        targetAudience: 'Marketing teams',
        keyProducts: ['Studio', 'Calendar'],
        hashtagsToUse: ['#JacquardAI'],
        hashtagsToAvoid: ['#spam'],
        bannedWords: ['synergy'],
        samplePosts: ['Automate your brand voice.'],
        languages: ['en'],
      });

    expect(res.status).toBe(200);
    expect(res.body.brand.brandName).toBe('Jacquard.Ai');

    const ctx = await getBrandContext();
    expect(ctx).toContain('Brand: Jacquard.Ai');
    expect(ctx).toContain('Banned words: synergy');
  });
});
