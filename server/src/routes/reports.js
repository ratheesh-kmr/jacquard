import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { WeeklyReportLog } from '../models/WeeklyReportLog.js';
import { buildWeeklyReportData, sendWeeklyReport } from '../services/weeklyReport.js';

const router = Router();

router.get('/weekly', requireAuth, async (_req, res, next) => {
  try {
    const [data, logs] = await Promise.all([
      buildWeeklyReportData(),
      WeeklyReportLog.find().sort({ sentAt: -1 }).limit(10).lean(),
    ]);
    res.json({ data, logs });
  } catch (err) {
    next(err);
  }
});

router.post('/weekly/send-now', requireAuth, requireRole('admin', 'manager'), async (_req, res, next) => {
  try {
    const result = await sendWeeklyReport({ force: true });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

export default router;
