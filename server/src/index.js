import mongoose from 'mongoose';
import { env } from './config/env.js';
import { createApp } from './app.js';
import { seedAdmin } from './seed/seedAdmin.js';

async function start() {
  await mongoose.connect(env.MONGO_URI);
  console.log('[api] Connected to MongoDB');
  await seedAdmin();

async function start() {
  await mongoose.connect(env.MONGO_URI);
  console.log('[api] Connected to MongoDB');

  const app = createApp();
  app.listen(env.PORT, () => {
    console.log(`[api] Jacquard.Ai listening on http://localhost:${env.PORT}`);
  });
}

start().catch((err) => {
  console.error('[api] Startup failed:', err.message);
  process.exit(1);
});
