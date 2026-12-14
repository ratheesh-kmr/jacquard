import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { AIUsage } from '../models/AIUsage.js';
import { isAiMockMode } from '../ai/aiService.js';

const router = Router();

router.get('/', requireAuth, requireRole('admin'), async (req, res, next) => {
  try {
    const limit = Math.min(Number(req.query.limit) || 50, 200);
    const [logs, summaryAgg] = await Promise.all([
      AIUsage.find()
        .sort({ createdAt: -1 })
        .limit(limit)
        .populate('userId', 'name email role')
        .lean(),
      AIUsage.aggregate([
        {
          $group: {
            _id: null,
            totalCalls: { $sum: 1 },
            totalInputTokens: { $sum: '$inputTokens' },
            totalOutputTokens: { $sum: '$outputTokens' },
            totalCostUsd: { $sum: '$costUsd' },
            errorCount: {
              $sum: { $cond: [{ $eq: ['$status', 'error'] }, 1, 0] },
            },
          },
        },
      ]),
    ]);

    const summary = summaryAgg[0] || {
      totalCalls: 0,
      totalInputTokens: 0,
      totalOutputTokens: 0,
      totalCostUsd: 0,
      errorCount: 0,
    };

    res.json({
      mockMode: isAiMockMode(),
      summary,
      logs,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
