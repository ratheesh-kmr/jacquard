import twitter from 'twitter-text';

export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

export const PLATFORM_LIMITS = {
  x: {
    label: 'X (Twitter)',
    maxChars: 280,
    maxMedia: 4,
    maxMediaSizeMB: 5,
    maxHashtags: 10,
    requiresMedia: false,
    useTwitterText: true,
  },
  linkedin: {
    label: 'LinkedIn',
    maxChars: 3000,
    maxMedia: 9,
    maxMediaSizeMB: 10,
    maxHashtags: 30,
    requiresMedia: false,
  },
  instagram: {
    label: 'Instagram',
    maxChars: 2200,
    maxMedia: 10,
    maxMediaSizeMB: 8,
    maxHashtags: 30,
    requiresMedia: true,
  },
  facebook: {
    label: 'Facebook',
    maxChars: 63206,
    maxMedia: 10,
    maxMediaSizeMB: 10,
    maxHashtags: 30,
    requiresMedia: false,
  },
  devto: {
    label: 'DEV.to',
    maxChars: 100000,
    maxMedia: 50,
    maxMediaSizeMB: 20,
    maxHashtags: 4,
    requiresMedia: false,
  },
  ghost: {
    label: 'Ghost',
    maxChars: 100000,
    maxMedia: 50,
    maxMediaSizeMB: 20,
    maxHashtags: 50,
    requiresMedia: false,
  },
};

export function countHashtags(text = '') {
  const matches = text.match(/#[a-zA-Z0-9_]+/g);
  return matches ? matches.length : 0;
}

export function getCharCount(platform, text = '') {
  if (platform === 'x') {
    const parsed = twitter.parseTweet(text);
    return parsed.weightedLength;
  }
  return text.length;
}

export function validatePlatformPost({ platform, text = '', media = [] }) {
  const limits = PLATFORM_LIMITS[platform];
  if (!limits) {
    return { valid: false, errors: [`Unknown platform: ${platform}`], charCount: 0, maxChars: 0, hashtags: 0 };
  }

  const errors = [];
  const charCount = getCharCount(platform, text);
  const hashtags = countHashtags(text);

  if (charCount > limits.maxChars) {
    errors.push(`${limits.label}: text exceeds ${limits.maxChars} characters (${charCount}/${limits.maxChars})`);
  }
  if (!text.trim() && media.length === 0) {
    errors.push(`${limits.label}: post cannot be empty`);
  }
  if (limits.requiresMedia && media.length === 0) {
    errors.push(`${limits.label}: requires at least 1 image`);
  }
  if (media.length > limits.maxMedia) {
    errors.push(`${limits.label}: maximum ${limits.maxMedia} media items allowed`);
  }
  if (hashtags > limits.maxHashtags) {
    errors.push(`${limits.label}: too many hashtags (${hashtags}/${limits.maxHashtags})`);
  }

  const maxBytes = limits.maxMediaSizeMB * 1024 * 1024;
  for (const item of media) {
    if (item.mimeType && !ALLOWED_IMAGE_TYPES.includes(item.mimeType)) {
      errors.push(`${limits.label}: unsupported image type ${item.mimeType}`);
    }
    if (item.size && item.size > maxBytes) {
      errors.push(`${limits.label}: image exceeds ${limits.maxMediaSizeMB}MB limit`);
    }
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
