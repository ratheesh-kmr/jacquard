import mongoose from 'mongoose';
import { env } from './config/env.js';
import { createApp } from './app.js';
import { seedAdmin } from './seed/seedAdmin.js';
import { seedMockData } from './seed/seedMockData.js';

async function start() {
  await mongoose.connect(env.MONGO_URI);
  console.log('[api] Connected to MongoDB');
  await seedAdmin();
  await seedMockData();

  const app = createApp();
  app.listen(env.PORT, () => {
    console.log(`[api] Jacquard.Ai listening on http://localhost:${env.PORT}`);
    console.log(`[api] Brevo: ${env.BREVO_API_KEY ? 'configured' : 'missing'}`);
    console.log(`[api] DEV.to: ${env.DEVTO_API_KEY ? 'configured' : 'missing'} (draftMode=${env.DEVTO_DRAFT_MODE})`);
    console.log(
      `[api] LinkedIn: ${env.LINKEDIN_CLIENT_ID && env.LINKEDIN_CLIENT_SECRET ? 'configured' : 'missing'} (dryRun=${env.LINKEDIN_DRY_RUN})`
    );
    console.log(
      `[api] AI (Gemini): ${env.GEMINI_API_KEY ? 'configured' : 'missing'} (model=${env.GEMINI_MODEL || 'gemini-2.5-flash'}, mock=${env.AI_MOCK})`
    );
  });
}

start().catch((err) => {
  console.error('[api] Startup failed:', err.message);
  process.exit(1);
});
