import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth.js';
import { generateStructured } from '../ai/aiService.js';
import { computeSeoAndReadability } from '../ai/aiHelpers.js';
import { getBrandContext, getOrCreateBrand } from '../services/brandService.js';
import { Content } from '../models/Content.js';

const router = Router();
router.use(requireAuth);

const outlineSchema = z.object({
  title: z.string(),
  sections: z.array(z.object({ heading: z.string(), points: z.array(z.string()) })),
});

router.post('/blog/outline', async (req, res, next) => {
  try {
    const { brief, keyword = '' } = req.body;
    if (!brief?.trim()) return res.status(400).json({ error: 'Brief is required' });
    const brandContext = await getBrandContext();

    const result = await generateStructured({
      feature: 'blog_outline',
      userId: req.user._id,
      prompt: `Brand:\n${brandContext}\nBrief: ${brief}\nTarget Keyword: ${keyword}\nReturn JSON: { "title": "...", "sections": [{ "heading": "...", "points": ["..."] }] }`,
      schema: outlineSchema,
      mockFn: () => ({
        title: `${brief.trim().slice(0, 55)}${keyword ? ` — ${keyword}` : ''}`,
        sections: [
          { heading: 'Why This Matters Now', points: ['Industry context', 'Key challenge'] },
          { heading: `Core Strategy for ${keyword || 'Your Team'}`, points: ['Actionable step 1', 'Actionable step 2'] },
          { heading: 'Measuring Impact & Next Steps', points: ['Metrics to track', 'Getting started'] },
        ],
      }),
    });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

const articleSchema = z.object({
  title: z.string(),
  html: z.string(),
  excerpt: z.string(),
  tags: z.array(z.string()).default([]),
});

router.post('/blog/article', async (req, res, next) => {
  try {
    const { title, sections = [], keyword = '' } = req.body;
    if (!title?.trim()) return res.status(400).json({ error: 'Title is required' });
    const brandContext = await getBrandContext();

    const result = await generateStructured({
      feature: 'blog_article',
      userId: req.user._id,
      prompt: `Brand:\n${brandContext}\nTitle: ${title}\nKeyword: ${keyword}\nOutline:\n${JSON.stringify(sections)}\nReturn JSON: { "title": "...", "html": "<h2>...</h2><p>...</p>", "excerpt": "...", "tags": ["tag1"] }`,
      schema: articleSchema,
      mockFn: () => {
        const bodySections = (sections.length ? sections : [{ heading: 'Overview', points: ['Key takeaway'] }])
          .map(
            (s) =>
              `<h2>${s.heading}</h2><p>${s.points.join('. ')}. ${keyword ? `Focusing on ${keyword} helps teams deliver consistent, measurable results across every channel.` : 'Consistent execution helps teams deliver measurable results.'}</p>`
          )
          .join('');
        const html = `<p>${title} — a practical guide for modern marketing teams.</p>${bodySections}<h2>Conclusion</h2><p>Start small, measure what resonates, and iterate with your brand voice.</p>`;
        return {
          title,
          html,
          excerpt: `A practical guide to ${title.toLowerCase()}.`,
          tags: [keyword || 'strategy', 'marketing'].filter(Boolean),
        };
      },
    });

    const metrics = computeSeoAndReadability(result.data.title, result.data.html, keyword);
    res.json({ ...result, metrics });
  } catch (err) {
    next(err);
  }
});

router.post('/blog/seo-check', async (req, res, next) => {
  try {
    const { title = '', html = '', keyword = '', withSuggestions = false } = req.body;
    const metrics = computeSeoAndReadability(title, html, keyword);
    if (!withSuggestions) return res.json({ metrics, suggestions: [] });

    const result = await generateStructured({
      feature: 'blog_suggestions',
      userId: req.user._id,
      prompt: `Given SEO score ${metrics.seoScore}/100 and readability ${metrics.readabilityScore}/100 for title "${title}" and keyword "${keyword}", return 3 concise improvement suggestions. Return JSON: { "suggestions": ["..."] }`,
      schema: z.object({ suggestions: z.array(z.string()) }),
      mockFn: () => ({
        suggestions: metrics.checks
          .filter((c) => !c.passed)
          .map((c) => `Fix: ${c.label}`)
          .concat(['Add a clear call-to-action at the end of the article.'])
          .slice(0, 3),
      }),
    });

    res.json({ metrics, suggestions: result.data.suggestions, mock: result.mock });
  } catch (err) {
    next(err);
  }
});

const campaignSchema = z.object({
  posts: z.array(
    z.object({
      dayOffset: z.number(),
      angle: z.string(),
      title: z.string(),
      body: z.string(),
      hashtags: z.array(z.string()).default([]),
    })
  ),
});

router.post('/campaign', async (req, res, next) => {
  try {
    const { brief, platforms = ['linkedin', 'x'], baseUrl = 'https://jacquard.ai' } = req.body;
    if (!brief?.trim()) return res.status(400).json({ error: 'Brief is required' });
    const [brandContext, brand] = await Promise.all([getBrandContext(), getOrCreateBrand()]);
    const slug = brief.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 24) || 'campaign';

    const result = await generateStructured({
      feature: 'social_campaign',
      userId: req.user._id,
      prompt: `Brand:\n${brandContext}\nCreate a 4-post social campaign for days 0, 2, 4, 7 with distinct angles (Announcement, Deep Dive, Social Proof, Call to Action).\nBrief: ${brief}\nReturn JSON: { "posts": [{ "dayOffset": 0, "angle": "...", "title": "...", "body": "...", "hashtags": ["#tag"] }] }`,
      schema: campaignSchema,
      mockFn: () => {
        const days = [
          { dayOffset: 0, angle: 'Announcement' },
          { dayOffset: 2, angle: 'Deep Dive' },
          { dayOffset: 4, angle: 'Social Proof' },
          { dayOffset: 7, angle: 'Call to Action' },
        ];
        return {
          posts: days.map((d) => ({
            dayOffset: d.dayOffset,
            angle: d.angle,
            title: `Day ${d.dayOffset} (${d.angle}): ${brief.slice(0, 40)}`,
            body: `[${d.angle}] ${brief.trim()} — ${brand.brandName}`,
            hashtags: ['#JacquardAI', `#${d.angle.replace(/\s+/g, '')}`],
          })),
        };
      },
    });

    const created = [];
    for (const p of result.data.posts) {
      const utm = `${baseUrl}?utm_source=${platforms[0] || 'social'}&utm_medium=social&utm_campaign=${slug}&utm_content=day${p.dayOffset}`;
      const doc = await Content.create({
        title: p.title,
        type: 'post',
        body: `${p.body}\n\n${utm}`,
        platforms,
        hashtags: p.hashtags,
        status: 'draft',
        createdBy: req.user._id,
      });
      created.push({ ...doc.toObject(), dayOffset: p.dayOffset, angle: p.angle, utm });
    }

    res.status(201).json({ drafts: created, mock: result.mock });
  } catch (err) {
    next(err);
  }
});

export default router;
