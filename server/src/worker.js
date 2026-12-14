import mongoose from 'mongoose';
import { env } from './config/env.js';
import { runWorkerTick } from './services/publisher.js';

const TICK_MS = 30_000;

async function startWorker() {
  await mongoose.connect(env.MONGO_URI);
  const workerId = `worker-${process.pid}`;
  console.log(`[worker] Connected to MongoDB (${workerId}). Ticking every 30s.`);

  const tick = async () => {
    try {
      while (await runWorkerTick({ workerId })) {
        // Drain due targets one at a time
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
