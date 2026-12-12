import express from 'express';
import { z } from 'zod';
import { csrfProtection, requireAuth, requireRole } from '../middleware/auth.js';
import { getOrCreateBrand } from '../services/brandService.js';

const router = express.Router();

const brandSchema = z.object({
  brandName: z.string().min(1).max(120),
  tone: z.string().max(300).default(''),
  targetAudience: z.string().max(500).default(''),
  keyProducts: z.array(z.string()).default([]),
  hashtagsToUse: z.array(z.string()).default([]),
  hashtagsToAvoid: z.array(z.string()).default([]),
  bannedWords: z.array(z.string()).default([]),
  samplePosts: z.array(z.string()).default([]),
  languages: z.array(z.string()).default(['en']),
});

router.get('/', requireAuth, async (_req, res, next) => {
  try {
    const brand = await getOrCreateBrand();
    res.json({ brand });
  } catch (err) {
    next(err);
  }
});

router.put(
  '/',
  requireAuth,
  requireRole('admin', 'manager'),
  csrfProtection,
  async (req, res, next) => {
    try {
      const data = brandSchema.parse(req.body);
      const brand = await getOrCreateBrand();
      Object.assign(brand, data);
      await brand.save();
      res.json({ brand });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
