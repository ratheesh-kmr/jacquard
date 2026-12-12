import { BrandProfile } from '../models/BrandProfile.js';

export async function getOrCreateBrand() {
  let brand = await BrandProfile.findOne();
  if (!brand) {
    brand = await BrandProfile.create({});
  }
  return brand;
}

export async function getBrandContext() {
  const b = await getOrCreateBrand();
  const lines = [
    `Brand: ${b.brandName}`,
    `Tone: ${b.tone}`,
    b.targetAudience ? `Audience: ${b.targetAudience}` : null,
    b.keyProducts.length ? `Products: ${b.keyProducts.join(', ')}` : null,
    b.hashtagsToUse.length ? `Use hashtags: ${b.hashtagsToUse.join(' ')}` : null,
    b.hashtagsToAvoid.length ? `Avoid hashtags: ${b.hashtagsToAvoid.join(' ')}` : null,
    b.bannedWords.length ? `Banned words: ${b.bannedWords.join(', ')}` : null,
    b.languages.length ? `Languages: ${b.languages.join(', ')}` : null,
    b.samplePosts.length ? `Samples:\n- ${b.samplePosts.join('\n- ')}` : null,
  ];
  return lines.filter(Boolean).join('\n');
}
