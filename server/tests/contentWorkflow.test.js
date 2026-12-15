import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../src/app.js';
import { User } from '../src/models/User.js';
import { PublishTarget } from '../src/models/PublishTarget.js';
import { Notification } from '../src/models/Notification.js';
import { deriveContentStatus } from '../src/services/workflow.js';

let mongo;
let app;

function extractCookies(res) {
  const raw = res.headers['set-cookie'] || [];
  const jar = {};
  for (const c of raw) {
    const [pair] = c.split(';');
    const idx = pair.indexOf('=');
    if (idx > 0) jar[pair.slice(0, idx)] = pair.slice(idx + 1);
  }
  return jar;
}

function cookieHeader(jar) {
  return Object.entries(jar).map(([k, v]) => `${k}=${v}`).join('; ');
}

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  app = createApp();
}, 600000);

afterAll(async () => {
  await mongoose.disconnect();
  if (mongo) await mongo.stop();
});

describe('Content, Workflow & Platform Limits', () => {
  let creatorJar;
  let managerJar;
  let accounts;

  it('sets up creator, manager, and demo social accounts', async () => {
    const passwordHash = await bcrypt.hash('Pass1234!', 10);
    await User.create({ name: 'Creator', email: 'creator2@test.com', passwordHash, role: 'creator' });
    await User.create({ name: 'Manager', email: 'manager2@test.com', passwordHash, role: 'manager' });

    const cRes = await request(app).post('/api/auth/login').send({ email: 'creator2@test.com', password: 'Pass1234!' });
    creatorJar = extractCookies(cRes);

    const mRes = await request(app).post('/api/auth/login').send({ email: 'manager2@test.com', password: 'Pass1234!' });
    managerJar = extractCookies(mRes);

    const accRes = await request(app).get('/api/social-accounts').set('Cookie', cookieHeader(creatorJar));
    expect(accRes.status).toBe(200);
    accounts = accRes.body.accounts;
    expect(accounts.length).toBeGreaterThanOrEqual(5);
  });

  it('rejects over-limit X post and Instagram post without image', async () => {
    const xAcc = accounts.find((a) => a.platform === 'x');
    const igAcc = accounts.find((a) => a.platform === 'instagram');

    const overX = await request(app)
      .post('/api/content')
      .set('Cookie', cookieHeader(creatorJar))
      .set('x-csrf-token', creatorJar.jacquard_csrf)
      .send({
        type: 'post',
        body: 'a'.repeat(285),
        targets: [{ accountId: xAcc._id, platform: 'x' }],
      });
    expect(overX.status).toBe(400);
    expect(overX.body.error).toMatch(/280/);

    const noImgIg = await request(app)
      .post('/api/content')
      .set('Cookie', cookieHeader(creatorJar))
      .set('x-csrf-token', creatorJar.jacquard_csrf)
      .send({
        type: 'post',
        body: 'Hello Instagram',
        targets: [{ accountId: igAcc._id, platform: 'instagram' }],
      });
    expect(noImgIg.status).toBe(400);
    expect(noImgIg.body.error).toMatch(/image/i);
  });

  it('rejects illegal transitions and creator self-approval, and resets approval on edit', async () => {
    const xAcc = accounts.find((a) => a.platform === 'x');
    const createRes = await request(app)
      .post('/api/content')
      .set('Cookie', cookieHeader(creatorJar))
      .set('x-csrf-token', creatorJar.jacquard_csrf)
      .send({
        type: 'post',
        title: 'Launch Post',
        body: 'Launching Jacquard.Ai!',
        targets: [{ accountId: xAcc._id, platform: 'x' }],
      });
    expect(createRes.status).toBe(201);
    const id = createRes.body.content._id;

    // Illegal: draft -> approved
    const illegalApprove = await request(app)
      .post(`/api/content/${id}/approve`)
      .set('Cookie', cookieHeader(managerJar))
      .set('x-csrf-token', managerJar.jacquard_csrf)
      .send({});
    expect(illegalApprove.status).toBe(400);

    // Submit: draft -> in_review
    const subRes = await request(app)
      .post(`/api/content/${id}/submit`)
      .set('Cookie', cookieHeader(creatorJar))
      .set('x-csrf-token', creatorJar.jacquard_csrf)
      .send({});
    expect(subRes.status).toBe(200);
    expect(subRes.body.content.status).toBe('in_review');

    // Creator cannot approve
    const creatorApprove = await request(app)
      .post(`/api/content/${id}/approve`)
      .set('Cookie', cookieHeader(creatorJar))
      .set('x-csrf-token', creatorJar.jacquard_csrf)
      .send({});
    expect(creatorApprove.status).toBe(400);

    // Reject without comment fails
    const badReject = await request(app)
      .post(`/api/content/${id}/reject`)
      .set('Cookie', cookieHeader(managerJar))
      .set('x-csrf-token', managerJar.jacquard_csrf)
      .send({ comment: '   ' });
    expect(badReject.status).toBe(400);

    // Manager approves
    const appRes = await request(app)
      .post(`/api/content/${id}/approve`)
      .set('Cookie', cookieHeader(managerJar))
      .set('x-csrf-token', managerJar.jacquard_csrf)
      .send({});
    expect(appRes.status).toBe(200);
    expect(appRes.body.content.status).toBe('approved');
    expect(appRes.body.content.approvedVersion).toBe(1);

    // Editing approved content resets to draft and bumps version
    const editRes = await request(app)
      .patch(`/api/content/${id}`)
      .set('Cookie', cookieHeader(creatorJar))
      .set('x-csrf-token', creatorJar.jacquard_csrf)
      .send({ body: 'Updated launch copy!' });
    expect(editRes.status).toBe(200);
    expect(editRes.body.content.status).toBe('draft');
    expect(editRes.body.content.version).toBe(2);
    expect(editRes.body.content.approvedVersion).toBeNull();

    const targets = await PublishTarget.find({ contentId: id });
    expect(targets.every((t) => t.status === 'cancelled')).toBe(true);

    const notifs = await Notification.find({});
    expect(notifs.length).toBeGreaterThanOrEqual(2);
  });

  it('derives parent status from publish targets', () => {
    expect(deriveContentStatus([{ status: 'published' }, { status: 'published' }])).toBe('published');
    expect(deriveContentStatus([{ status: 'published' }, { status: 'failed' }])).toBe('partially_published');
    expect(deriveContentStatus([{ status: 'scheduled' }, { status: 'failed' }])).toBe('scheduled');
  });
});
