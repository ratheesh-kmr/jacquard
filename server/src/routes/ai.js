import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth.js';
import { generateStructured, isAiMockMode } from '../ai/aiService.js';
import { filterRestrictedHashtags } from '../ai/aiHelpers.js';
import { getBrandContext, getOrCreateBrand } from '../services/brandService.js';
import { getImageProviderStatus, generateImage } from '../ai/imageService.js';
import { Content } from '../models/Content.js';
import { PublishTarget } from '../models/PublishTarget.js';

const router = Router();
router.use(requireAuth);

router.get('/status', (_req, res) => {
  const img = getImageProviderStatus();
  res.json({
    mockMode: isAiMockMode(),
    imageAvailable: img.available,
    imageReason: img.reason,
  });
});

const socialSchema = z.object({
  posts: z.record(
    z.string(),
    z.object({
      text: z.string(),
      hashtags: z.array(z.string()).default([]),
    })
  ),
});

router.post('/generate-social', async (req, res, next) => {
  try {
    const { brief, platforms = ['linkedin', 'instagram', 'facebook', 'x'], tone } = req.body;
    if (!brief?.trim()) return res.status(400).json({ error: 'Brief is required' });
    const [brandContext, brand] = await Promise.all([getBrandContext(), getOrCreateBrand()]);
    const prompt = `Brand Context:\n${brandContext}\n\nBrief: ${brief}\nTone override: ${tone || 'brand default'}\nPlatforms: ${platforms.join(', ')}\nReturn JSON: { "posts": { "<platform>": { "text": "...", "hashtags": ["#tag"] } } }`;

    const result = await generateStructured({
      feature: 'generate_social',
      userId: req.user._id,
      prompt,
      schema: socialSchema,
      mockFn: () => {
        const posts = {};
        for (const p of platforms) {
          const cleanBrief = brief.trim().replace(/^\[(INSTAGRAM|LINKEDIN|FACEBOOK|X)\]\s*/i, '');
          posts[p] = {
            text:
              p === 'x'
                ? `${cleanBrief.slice(0, 210)} — built for ${brand.brandName}.`
                : `${cleanBrief}\n\nDesigned for ${brand.targetAudience || 'modern teams'} with a ${brand.tone.toLowerCase()} perspective.`,
            hashtags: ['#JacquardAI', '#BrandVoice', ...(brand.hashtagsToUse || []).slice(0, 2)],
          };
        }
        return { posts };
      },
    });

    for (const p of Object.keys(result.data.posts)) {
      result.data.posts[p].hashtags = filterRestrictedHashtags(result.data.posts[p].hashtags, brand);
    }
    res.json(result);
  } catch (err) {
    next(err);
  }
});

const transformSchema = z.object({
  text: z.string(),
  alternatives: z.array(z.string()).optional(),
});

router.post('/transform', async (req, res, next) => {
  try {
    const { action, text, platform = 'linkedin', targetLanguage = 'Spanish' } = req.body;
    if (!text?.trim()) return res.status(400).json({ error: 'Text is required' });
    const brandContext = await getBrandContext();
    const prompt = `Brand Context:\n${brandContext}\nAction: ${action}\nPlatform: ${platform}\nTarget Language: ${targetLanguage}\nOriginal Text:\n${text}\nReturn JSON: { "text": "...", "alternatives": ["...", "..."] }`;

    const result = await generateStructured({
      feature: action || 'transform',
      userId: req.user._id,
      prompt,
      schema: transformSchema,
      mockFn: () => {
        if (action === 'improve_clarity') {
          return { text: text.trim().replace(/\n{3,}/g, '\n\n') };
        }
        if (action === 'alternatives') {
          const clean = text.trim();
          return {
            text: clean,
            alternatives: [
              `${clean.slice(0, 140)} — Discover how it works.`,
              `Ready to level up? ${clean.slice(0, 140)}`,
              `Why teams choose us: ${clean.slice(0, 140)}`,
            ],
          };
        }
        if (action === 'translate') {
          return { text: text.trim() };
        }
        return { text: text.trim().replace(/^Fresh take\s*\([^)]*\):\s*/i, '') };
      },
    });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

router.post('/translate-draft', async (req, res, next) => {
  try {
    const { contentId, targetLanguage } = req.body;
    if (!contentId || !targetLanguage) {
      return res.status(400).json({ error: 'contentId and targetLanguage are required' });
    }
    const source = await Content.findById(contentId);
    if (!source) return res.status(404).json({ error: 'Source content not found' });

    const result = await generateStructured({
      feature: 'translate',
      userId: req.user._id,
      prompt: `Translate this ${source.type} content into ${targetLanguage}. Title: ${source.title}\nBody:\n${source.body}\nReturn JSON: { "text": "..." }`,
      schema: z.object({ text: z.string() }),
      mockFn: () => ({ text: `[${targetLanguage}] ${source.body}` }),
    });

    const draft = await Content.create({
      title: `[${targetLanguage}] ${source.title}`,
      type: source.type,
      body: result.data.text,
      platforms: source.platforms,
      hashtags: source.hashtags,
      status: 'draft',
      createdBy: req.user._id,
      language: targetLanguage,
      sourceContentId: source._id,
    });

    res.status(201).json({ draft, mock: result.mock });
  } catch (err) {
    next(err);
  }
});

router.get('/best-time', async (_req, res, next) => {
  try {
    const publishedCount = await PublishTarget.countDocuments({ status: 'published' });
    if (publishedCount >= 20) {
      const agg = await PublishTarget.aggregate([
        { $match: { status: 'published', publishedAt: { $ne: null } } },
        { $group: { _id: { $hour: '$publishedAt' }, count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 3 },
      ]);
      return res.json({
        source: 'data',
        label: `Based on ${publishedCount} published posts`,
        recommendations: agg.map((a) => ({
          hourUtc: a._id,
          label: `${String(a._id).padStart(2, '0')}:00 UTC`,
          posts: a.count,
        })),
      });
    }

    res.json({
      source: 'default',
      label: `Industry default (${publishedCount}/20 published posts)`,
      recommendations: [
        { hourUtc: 14, label: 'Tue 09:00 EST (14:00 UTC)', reason: 'Peak B2B & LinkedIn engagement' },
        { hourUtc: 17, label: 'Wed 12:00 EST (17:00 UTC)', reason: 'Midday social scroll' },
        { hourUtc: 15, label: 'Thu 10:00 EST (15:00 UTC)', reason: 'High click-through window' },
      ],
    });
  } catch (err) {
    next(err);
  }
});

router.post('/image', async (_req, res, next) => {
  try {
    await generateImage();
  } catch (err) {
    next(err);
  }
});

export default router;
