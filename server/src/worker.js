import mongoose from 'mongoose';
import { env } from './config/env.js';
import { runWorkerTick } from './services/publisher.js';
import { runMetricsSyncTick } from './services/metricsSync.js';
import { isMonday9AmInTimezone, sendWeeklyReport } from './services/weeklyReport.js';
import { User } from './models/User.js';

const TICK_MS = 30_000;

async function startWorker() {
  await mongoose.connect(env.MONGO_URI);
  const workerId = `worker-${process.pid}`;
  console.log(`[worker] Connected to MongoDB (${workerId}). Ticking every 30s.`);

  let tickCount = 0;
  const tick = async () => {
    try {
      while (await runWorkerTick({ workerId })) {
        // Drain due targets one at a time
      }
      tickCount += 1;
      if (tickCount % 10 === 1) {
        await runMetricsSyncTick();
        const manager = await User.findOne({ role: { $in: ['manager', 'admin'] }, isActive: true }).lean();
        if (isMonday9AmInTimezone(manager?.timezone || 'UTC')) {
          await sendWeeklyReport({ force: false });
        }
      }
    } catch (err) {
      console.error('[worker] Tick error:', err.message);
    }
  };

  await tick();
  const timer = setInterval(tick, TICK_MS);

  const shutdown = async () => {
    clearInterval(timer);
    await mongoose.disconnect();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

startWorker().catch((err) => {
  console.error('[worker] Startup failed:', err.message);
  process.exit(1);
});
