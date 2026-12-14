export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

export const PLATFORM_LIMITS = {
  x: { label: 'X (Twitter)', maxChars: 280, maxMedia: 4, maxMediaSizeMB: 5, maxHashtags: 10, requiresMedia: false },
  linkedin: { label: 'LinkedIn', maxChars: 3000, maxMedia: 9, maxMediaSizeMB: 10, maxHashtags: 30, requiresMedia: false },
  instagram: { label: 'Instagram', maxChars: 2200, maxMedia: 10, maxMediaSizeMB: 8, maxHashtags: 30, requiresMedia: true },
  facebook: { label: 'Facebook', maxChars: 63206, maxMedia: 10, maxMediaSizeMB: 10, maxHashtags: 30, requiresMedia: false },
  devto: { label: 'DEV.to', maxChars: 100000, maxMedia: 50, maxMediaSizeMB: 20, maxHashtags: 4, requiresMedia: false },
  ghost: { label: 'Ghost', maxChars: 100000, maxMedia: 50, maxMediaSizeMB: 20, maxHashtags: 50, requiresMedia: false },
};

export function countHashtags(text = '') {
  const matches = text.match(/#[a-zA-Z0-9_]+/g);
  return matches ? matches.length : 0;
}

export function validatePlatformPost({ platform, text = '', media = [] }) {
  const limits = PLATFORM_LIMITS[platform];
  if (!limits) return { valid: false, errors: [`Unknown platform: ${platform}`], charCount: 0, maxChars: 0, hashtags: 0 };

  const errors = [];
  const charCount = text.length;
  const hashtags = countHashtags(text);

  if (charCount > limits.maxChars) {
    errors.push(`${limits.label}: exceeds ${limits.maxChars} chars (${charCount}/${limits.maxChars})`);
  }
  if (!text.trim() && media.length === 0) {
    errors.push(`${limits.label}: post cannot be empty`);
  }
  if (limits.requiresMedia && media.length === 0) {
    errors.push(`${limits.label}: requires at least 1 image`);
  }
  if (media.length > limits.maxMedia) {
    errors.push(`${limits.label}: max ${limits.maxMedia} images`);
  }
  if (hashtags > limits.maxHashtags) {
    errors.push(`${limits.label}: max ${limits.maxHashtags} hashtags (${hashtags}/${limits.maxHashtags})`);
  }

  return {
    valid: errors.length === 0,
    errors,
    charCount,
    maxChars: limits.maxChars,
    hashtags,
    maxHashtags: limits.maxHashtags,
  };
}
