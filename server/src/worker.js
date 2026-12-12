import mongoose from 'mongoose';
import { env } from './config/env.js';

async function startWorker() {
  await mongoose.connect(env.MONGO_URI);
  console.log('[worker] Connected to MongoDB. Publishing worker ready.');
  // Future: poll scheduled publishTargets and verify approvedVersion === version before publishing.
}

startWorker().catch((err) => {
  console.error('[worker] Startup failed:', err.message);
  process.exit(1);
});
