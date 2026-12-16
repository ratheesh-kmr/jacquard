import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import bcrypt from 'bcryptjs';
import { createApp } from '../src/app.js';
import { User } from '../src/models/User.js';
import { Content } from '../src/models/Content.js';
import { seedRoleUsers } from '../src/seed/seedRoles.js';

let mongod;
let app;

async function loginAs(email, password = 'Password123!') {
  const res = await request(app).post('/api/auth/login').send({ email, password });
  expect(res.status).toBe(200);
  const cookies = res.headers['set-cookie'] || [];
  const csrfCookie = cookies.find((c) => c.startsWith('jacquard_csrf='));
  const csrf = csrfCookie ? csrfCookie.split(';')[0].split('=')[1] : '';
  return { cookies, csrf, user: res.body.user };
}

describe('Role Workspaces, Permissions & Ownership', () => {
  let adminAuth, managerAuth, creator1Auth, creator2Auth;
  let creator1ContentId, adminContentId;

  beforeAll(async () => {
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri());
    app = createApp();

    await seedRoleUsers();
    const passwordHash = await bcrypt.hash('Password123!', 10);
    await User.create({
      name: 'Creator Two',
      email: 'creator2@jacquard.ai',
      passwordHash,
      role: 'creator',
      active: true,
    });

    adminAuth = await loginAs('admin@jacquard.ai');
    managerAuth = await loginAs('manager@jacquard.ai');
    creator1Auth = await loginAs('creator@jacquard.ai');
    creator2Auth = await loginAs('creator2@jacquard.ai');
  });

  afterAll(async () => {
    await mongoose.disconnect();
    await mongod.stop();
  });

  it('returns 401 when logged out on protected APIs', async () => {
    const res = await request(app).get('/api/content');
    expect(res.status).toBe(401);
    const res2 = await request(app).get('/api/ai/usage');
    expect(res2.status).toBe(401);
  });

  it('enforces creator record ownership on content', async () => {
    const createRes = await request(app)
      .post('/api/content')
      .set('Cookie', creator1Auth.cookies)
      .set('x-csrf-token', creator1Auth.csrf)
      .send({ type: 'post', title: 'C1 Post', body: 'Hello from creator 1' });
    expect(createRes.status).toBe(201);
    creator1ContentId = createRes.body.content._id;

    // Creator 2 cannot read or edit Creator 1's content
    const readRes = await request(app)
      .get(`/api/content/${creator1ContentId}`)
      .set('Cookie', creator2Auth.cookies);
    expect(readRes.status).toBe(403);

    const patchRes = await request(app)
      .patch(`/api/content/${creator1ContentId}`)
      .set('Cookie', creator2Auth.cookies)
      .set('x-csrf-token', creator2Auth.csrf)
      .send({ body: 'Hacked' });
    expect(patchRes.status).toBe(403);

    // Creator 2 list does not include Creator 1's content
    const listRes = await request(app)
      .get('/api/content')
      .set('Cookie', creator2Auth.cookies);
    expect(listRes.status).toBe(200);
    expect(listRes.body.items.some((i) => i._id === creator1ContentId)).toBe(false);
  });

  it('allows admin and manager to approve their own posts/blogs while blocking creators', async () => {
    const createRes = await request(app)
      .post('/api/content')
      .set('Cookie', adminAuth.cookies)
      .set('x-csrf-token', adminAuth.csrf)
      .send({ type: 'post', title: 'Admin Post', body: 'Admin body' });
    expect(createRes.status).toBe(201);
    adminContentId = createRes.body.content._id;

    await Content.findByIdAndUpdate(adminContentId, { status: 'in_review' });

    const approveSelf = await request(app)
      .post(`/api/content/${adminContentId}/approve`)
      .set('Cookie', adminAuth.cookies)
      .set('x-csrf-token', adminAuth.csrf)
      .send({});
    expect(approveSelf.status).toBe(200);
    expect(approveSelf.body.content.status).toBe('approved');

    // Manager can approve their own blog article
    const mgrBlogRes = await request(app)
      .post('/api/content')
      .set('Cookie', managerAuth.cookies)
      .set('x-csrf-token', managerAuth.csrf)
      .send({ type: 'article', title: 'Manager Blog', body: '<p>Manager blog body</p>' });
    expect(mgrBlogRes.status).toBe(201);
    const mgrBlogId = mgrBlogRes.body.content._id;
    await Content.findByIdAndUpdate(mgrBlogId, { status: 'in_review' });

    const approveMgrSelf = await request(app)
      .post(`/api/content/${mgrBlogId}/approve`)
      .set('Cookie', managerAuth.cookies)
      .set('x-csrf-token', managerAuth.csrf)
      .send({});
    expect(approveMgrSelf.status).toBe(200);
    expect(approveMgrSelf.body.content.status).toBe('approved');

    // Creator cannot approve content (even their own)
    const creatorBlogRes = await request(app)
      .post('/api/content')
      .set('Cookie', creator1Auth.cookies)
      .set('x-csrf-token', creator1Auth.csrf)
      .send({ type: 'article', title: 'Creator Blog', body: '<p>Creator blog body</p>' });
    expect(creatorBlogRes.status).toBe(201);
    const creatorBlogId = creatorBlogRes.body.content._id;
    await Content.findByIdAndUpdate(creatorBlogId, { status: 'in_review' });

    const creatorApprove = await request(app)
      .post(`/api/content/${creatorBlogId}/approve`)
      .set('Cookie', creator1Auth.cookies)
      .set('x-csrf-token', creator1Auth.csrf)
      .send({});
    expect(creatorApprove.status).toBe(400);
  });

  it('enforces role boundaries on integrations, ai-usage, team, and calendar', async () => {
    // AI Usage: admin only
    expect((await request(app).get('/api/ai/usage').set('Cookie', adminAuth.cookies)).status).toBe(200);
    expect((await request(app).get('/api/ai/usage').set('Cookie', managerAuth.cookies)).status).toBe(403);
    expect((await request(app).get('/api/ai/usage').set('Cookie', creator1Auth.cookies)).status).toBe(403);

    // Team: admin only
    expect((await request(app).get('/api/users').set('Cookie', adminAuth.cookies)).status).toBe(200);
    expect((await request(app).get('/api/users').set('Cookie', managerAuth.cookies)).status).toBe(403);
    expect((await request(app).get('/api/users').set('Cookie', creator1Auth.cookies)).status).toBe(403);

    // Integrations: admin & manager view; creator 403; manager cannot disconnect
    expect((await request(app).get('/api/integrations').set('Cookie', managerAuth.cookies)).status).toBe(200);
    expect((await request(app).get('/api/integrations').set('Cookie', creator1Auth.cookies)).status).toBe(403);
    const discRes = await request(app)
      .post('/api/integrations/000000000000000000000000/disconnect')
      .set('Cookie', managerAuth.cookies)
      .set('x-csrf-token', managerAuth.csrf);
    expect(discRes.status).toBe(403);

    // Calendar reschedule: creator 403
    const reschedRes = await request(app)
      .patch('/api/calendar/targets/000000000000000000000000/reschedule')
      .set('Cookie', creator1Auth.cookies)
      .set('x-csrf-token', creator1Auth.csrf)
      .send({ scheduledAt: new Date(Date.now() + 86400000).toISOString() });
    expect(reschedRes.status).toBe(403);
  });

  it('takes effect on next request when user is deactivated', async () => {
    await User.findByIdAndUpdate(creator2Auth.user.id, { active: false });
    const res = await request(app).get('/api/content').set('Cookie', creator2Auth.cookies);
    expect(res.status).toBe(401);
  });
});
