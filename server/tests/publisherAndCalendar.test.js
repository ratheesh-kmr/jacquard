import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { DateTime } from 'luxon';
import { User } from '../src/models/User.js';
import { Content } from '../src/models/Content.js';
import { PublishTarget } from '../src/models/PublishTarget.js';
import { SocialAccount } from '../src/models/SocialAccount.js';
import { claimNextTarget, runWorkerTick } from '../src/services/publisher.js';
import * as registry from '../src/connectors/registry.js';

let mongod;
let user;
let xAccount;
let liAccount;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  user = await User.create({
    name: 'Test Manager',
    email: 'manager@test.local',
    passwordHash: 'hash',
    role: 'manager',
    timezone: 'America/New_York',
  });
  xAccount = await SocialAccount.create({
    platform: 'x',
    name: 'X Test',
    handle: '@test',
    status: 'connected',
  });
  liAccount = await SocialAccount.create({
    platform: 'linkedin',
    name: 'LI Test',
    handle: 'test-co',
    status: 'connected',
  });
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

describe('Publishing Worker & Calendar DST', () => {
  it('prevents double publish when two workers claim concurrently', async () => {
    const content = await Content.create({
      type: 'post',
      title: 'Concurrent Post',
      body: 'Hello world',
      status: 'scheduled',
      version: 1,
      approvedVersion: 1,
      createdBy: user._id,
    });
    await PublishTarget.create({
      contentId: content._id,
      accountId: xAccount._id,
      platform: 'x',
      text: 'Hello world',
      status: 'scheduled',
      scheduledAt: new Date(Date.now() - 1000),
    });

    const [c1, c2] = await Promise.all([
      claimNextTarget({ workerId: 'worker-a' }),
      claimNextTarget({ workerId: 'worker-b' }),
    ]);

    const claimed = [c1, c2].filter(Boolean);
    expect(claimed).toHaveLength(1);
    expect(claimed[0].status).toBe('publishing');
  });

  it('never publishes unapproved content', async () => {
    const content = await Content.create({
      type: 'post',
      title: 'Draft Post',
      body: 'Unapproved',
      status: 'draft',
      version: 2,
      approvedVersion: 1,
      createdBy: user._id,
    });
    const target = await PublishTarget.create({
      contentId: content._id,
      accountId: xAccount._id,
      platform: 'x',
      text: 'Unapproved',
      status: 'scheduled',
      scheduledAt: new Date(Date.now() - 1000),
    });

    const res = await runWorkerTick({ workerId: 'worker-test' });
    expect(res.outcome).toBe('cancelled');
    const updated = await PublishTarget.findById(target._id);
    expect(updated.status).toBe('cancelled');
  });

  it('isolates failures so one platform failing does not stop others', async () => {
    const content = await Content.create({
      type: 'post',
      title: 'Multi-platform Post',
      body: 'Cross post',
      status: 'scheduled',
      version: 1,
      approvedVersion: 1,
      createdBy: user._id,
    });
    const tFail = await PublishTarget.create({
      contentId: content._id,
      accountId: xAccount._id,
      platform: 'x',
      text: 'Cross post',
      status: 'scheduled',
      scheduledAt: new Date(Date.now() - 2000),
    });
    const tOk = await PublishTarget.create({
      contentId: content._id,
      accountId: liAccount._id,
      platform: 'linkedin',
      text: 'Cross post',
      status: 'scheduled',
      scheduledAt: new Date(Date.now() - 1000),
    });

    const spy = vi.spyOn(registry, 'getConnector').mockImplementation((platform) => {
      if (platform === 'x') {
        return {
          publish: async () => {
            const err = new Error('Token expired');
            err.code = 'AUTH_ERROR';
            throw err;
          },
        };
      }
      return {
        publish: async () => ({ externalId: 'li_123' }),
      };
    });

    await runWorkerTick({ workerId: 'worker-1' });
    await runWorkerTick({ workerId: 'worker-1' });
    spy.mockRestore();

    const updatedFail = await PublishTarget.findById(tFail._id);
    const updatedOk = await PublishTarget.findById(tOk._id);
    expect(updatedFail.status).toBe('failed');
    expect(updatedOk.status).toBe('published');
    expect(updatedOk.externalId).toBe('li_123');
  });

  it('handles DST transitions accurately with Luxon UTC <-> user timezone', () => {
    // 2026-03-08 is US Spring Forward (2:00 AM -> 3:00 AM in America/New_York)
    const beforeDst = DateTime.fromISO('2026-03-08T01:30:00', { zone: 'America/New_York' });
    const afterDst = DateTime.fromISO('2026-03-08T03:30:00', { zone: 'America/New_York' });

    expect(beforeDst.offset).toBe(-300); // EST (-5h)
    expect(afterDst.offset).toBe(-240);  // EDT (-4h)
    // 1:30 AM EST to 3:30 AM EDT is only 1 real hour apart
    expect(afterDst.toUTC().diff(beforeDst.toUTC(), 'hours').hours).toBe(1);
  });
});
