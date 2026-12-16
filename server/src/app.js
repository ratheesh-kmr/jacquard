import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import mongoose from 'mongoose';
import { env } from './config/env.js';
import { errorHandler } from './middleware/errorHandler.js';
import authRoutes from './routes/auth.js';
import usersRoutes from './routes/users.js';
import brandRoutes from './routes/brand.js';
import contentRoutes from './routes/content.js';
import contentWorkflowRoutes from './routes/contentWorkflow.js';
import socialAccountsRoutes from './routes/socialAccounts.js';
import notificationsRoutes from './routes/notifications.js';
import integrationsRoutes from './routes/integrations.js';
import calendarRoutes from './routes/calendar.js';
import aiRoutes from './routes/ai.js';
import aiBlogAndCampaignRoutes from './routes/aiBlogAndCampaign.js';
import aiUsageRoutes from './routes/aiUsage.js';
import analyticsRoutes from './routes/analytics.js';
import abTestsRoutes from './routes/abTests.js';
import commentsRoutes from './routes/comments.js';
import reportsRoutes from './routes/reports.js';

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);

  const allowedOrigins = env.CLIENT_URL.split(',')
    .map((u) => u.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  app.use(helmet());
  app.use(
    cors({
      origin: allowedOrigins.length <= 1 ? allowedOrigins[0] || true : allowedOrigins,
      credentials: true,
    })
  );
  app.use(express.json({ limit: '10mb' }));
  app.use(cookieParser());
  app.use(
    '/api',
    rateLimit({
      windowMs: 15 * 60 * 1000,
      max: 300,
      standardHeaders: true,
      legacyHeaders: false,
    })
  );

  app.get('/api/health', (_req, res) => {
    const dbState = mongoose.connection.readyState;
    const dbConnected = dbState === 1;
    res.status(dbConnected ? 200 : 503).json({
      ok: dbConnected,
      service: 'jacquard-api',
      db: dbConnected ? 'connected' : 'disconnected',
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/users', usersRoutes);
  app.use('/api/brand', brandRoutes);
  app.use('/api/content', contentRoutes);
  app.use('/api/content', contentWorkflowRoutes);
  app.use('/api/integrations', integrationsRoutes);
  app.use('/api/connect', integrationsRoutes);
  app.use('/api', socialAccountsRoutes);
  app.use('/api/notifications', notificationsRoutes);
  app.use('/api/calendar', calendarRoutes);
  app.use('/api/ai', aiRoutes);
  app.use('/api/ai', aiBlogAndCampaignRoutes);
  app.use('/api/ai/usage', aiUsageRoutes);
  app.use('/api/analytics', analyticsRoutes);
  app.use('/api/ab-tests', abTestsRoutes);
  app.use('/api/comments', commentsRoutes);
  app.use('/api/reports', reportsRoutes);

  app.use(errorHandler);
  return app;
}
