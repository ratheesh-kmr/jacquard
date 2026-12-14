export function filterRestrictedHashtags(hashtags = [], brand = {}) {
  const avoid = new Set(
    [...(brand.hashtagsToAvoid || []), ...(brand.bannedWords || [])]
      .map((s) => String(s).replace(/^#/, '').trim().toLowerCase())
      .filter(Boolean)
  );
  return hashtags
    .map((h) => (String(h).startsWith('#') ? String(h) : `#${h}`))
    .filter((h) => !avoid.has(h.replace(/^#/, '').trim().toLowerCase()));
}

function stripHtml(html = '') {
  return String(html).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

function countSyllables(word) {
  const w = word.toLowerCase().replace(/[^a-z]/g, '');
  if (!w) return 0;
  if (w.length <= 3) return 1;
  const matches = w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '').match(/[aeiouy]{1,2}/g);
  return matches ? Math.max(1, matches.length) : 1;
}

export function computeSeoAndReadability(title = '', html = '', keyword = '') {
  const text = stripHtml(html);
  const words = text ? text.split(/\s+/).filter(Boolean) : [];
  const wordCount = words.length;
  const sentences = Math.max(1, (text.match(/[.!?]+/g) || []).length);
  const syllables = words.reduce((acc, w) => acc + countSyllables(w), 0);

  const rawFk =
    wordCount > 0
      ? 206.835 - 1.015 * (wordCount / sentences) - 84.6 * (syllables / wordCount)
      : 0;
  const readabilityScore = Math.max(0, Math.min(100, Math.round(rawFk)));
  const readabilityLabel =
    readabilityScore >= 60 ? 'Easy' : readabilityScore >= 40 ? 'Standard' : 'Complex';

  const kw = String(keyword || '').trim().toLowerCase();
  const hasHeadings = /<h[23][^>]*>|^\s*##\s+/im.test(html);
  const titleLenOk = title.trim().length >= 30 && title.trim().length <= 70;
  const kwInTitle = kw ? title.toLowerCase().includes(kw) : true;
  const kwInBody = kw ? text.toLowerCase().includes(kw) : true;
  const lengthOk = wordCount >= 300;

  const checks = [
    { id: 'title_length', label: 'Title length (30–70 chars)', passed: titleLenOk },
    { id: 'kw_title', label: 'Keyword in title', passed: kwInTitle },
    { id: 'kw_body', label: 'Keyword in body', passed: kwInBody },
    { id: 'headings', label: 'Subheadings (H2/H3) present', passed: hasHeadings },
    { id: 'word_count', label: 'Article length (300+ words)', passed: lengthOk },
  ];

  const passedCount = checks.filter((c) => c.passed).length;
  const seoScore = Math.round((passedCount / checks.length) * 100);

  return {
    wordCount,
    readabilityScore,
    readabilityLabel,
    seoScore,
    checks,
  };
}
