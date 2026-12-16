import { BaseConnector } from './base.js';
import { AuthExpiredError, PermanentError, RateLimitError, TransientError } from './errors.js';
import { decryptToken, encryptToken } from './crypto.js';
import { env } from '../config/env.js';

const DEVTO_BASE = 'https://dev.to/api';
const DEVTO_ACCEPT = 'application/vnd.forem.api-v1+json';

function mapHttpError(status, message, retryAfterHeader) {
  if (status === 401 || status === 403) return new AuthExpiredError(message || 'DEV.to API key invalid or expired');
  if (status === 429) return new RateLimitError(retryAfterHeader || 60, message || 'DEV.to rate limit exceeded');
  if (status >= 500) return new TransientError(message || `DEV.to server error (${status})`);
  return new PermanentError(message || `DEV.to request failed (${status})`);
}

export function htmlToMarkdown(input = '') {
  if (!input) return '';
  if (!/<[a-z][\s\S]*>/i.test(input)) return input;
  return input
    .replace(/<h1[^>]*>(.*?)<\/h1>/gi, '# $1\n\n')
    .replace(/<h2[^>]*>(.*?)<\/h2>/gi, '## $1\n\n')
    .replace(/<h3[^>]*>(.*?)<\/h3>/gi, '### $1\n\n')
    .replace(/<strong[^>]*>(.*?)<\/strong>/gi, '**$1**')
    .replace(/<b[^>]*>(.*?)<\/b>/gi, '**$1**')
    .replace(/<em[^>]*>(.*?)<\/em>/gi, '*$1*')
    .replace(/<i[^>]*>(.*?)<\/i>/gi, '*$1*')
    .replace(/<code[^>]*>(.*?)<\/code>/gi, '`$1`')
    .replace(/<a[^>]*href=["']([^"']+)["'][^>]*>(.*?)<\/a>/gi, '[$2]($1)')
    .replace(/<li[^>]*>(.*?)<\/li>/gi, '- $1\n')
    .replace(/<p[^>]*>(.*?)<\/p>/gi, '$1\n\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function isPublicUrl(url) {
  if (!url || typeof url !== 'string') return false;
  try {
    const parsed = new URL(url);
    if (!['http:', 'https:'].includes(parsed.protocol)) return false;
    const host = parsed.hostname.toLowerCase();
    return host !== 'localhost' && host !== '127.0.0.1' && !host.startsWith('192.168.') && !host.startsWith('10.');
  } catch {
    return false;
  }
}

export class DevtoConnector extends BaseConnector {
  constructor() {
    super('devto');
  }

  async verifyApiKey(rawKey) {
    const apiKey = String(rawKey || '').trim();
    if (!apiKey) throw new PermanentError('DEV.to API key is required');
    const res = await fetch(`${DEVTO_BASE}/users/me`, {
      headers: { 'api-key': apiKey, Accept: DEVTO_ACCEPT },
    });
    if (!res.ok) {
      throw mapHttpError(res.status, await res.text(), res.headers.get('retry-after'));
    }
    const user = await res.json();
    return {
      apiKeyEnc: encryptToken(apiKey),
      externalAccountId: String(user.id),
      name: user.name || user.username,
      handle: user.username,
      status: 'connected',
    };
  }

  async publish(account, post) {
    const apiKey = String(decryptToken(account.apiKeyEnc) || '').trim();
    if (!apiKey) throw new AuthExpiredError('DEV.to API key missing');

    const title = post.title || 'Untitled Article';
    const bodyMarkdown = htmlToMarkdown(post.body_markdown || post.text || '');
    const tags = Array.isArray(post.tags) ? post.tags.slice(0, 4).map((t) => String(t).replace(/^#/, '').toLowerCase()) : [];
    const draftMode = env.DEVTO_DRAFT_MODE !== 'false';

    const article = {
      title,
      body_markdown: bodyMarkdown,
      published: draftMode ? false : Boolean(post.published),
      description: post.description || '',
      tags,
    };
    if (post.canonicalUrl && isPublicUrl(post.canonicalUrl)) {
      article.canonical_url = post.canonicalUrl;
    }
    if (post.coverImage && isPublicUrl(post.coverImage)) {
      article.main_image = post.coverImage;
    }

    const res = await fetch(`${DEVTO_BASE}/articles`, {
      method: 'POST',
      headers: {
        'api-key': apiKey,
        Accept: DEVTO_ACCEPT,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ article }),
    });

    if (!res.ok) {
      throw mapHttpError(res.status, await res.text(), res.headers.get('retry-after'));
    }

    const created = await res.json();
    const state = await this.confirmArticleState(apiKey, created.id);
    return {
      externalId: String(created.id),
      url: created.url || null,
      state,
      draft: state === 'unpublished',
    };
  }

  async confirmArticleState(apiKey, articleId) {
    const headers = { 'api-key': apiKey, Accept: DEVTO_ACCEPT };
    const [pubRes, unpubRes] = await Promise.all([
      fetch(`${DEVTO_BASE}/articles/me/published?per_page=30`, { headers }),
      fetch(`${DEVTO_BASE}/articles/me/unpublished?per_page=30`, { headers }),
    ]);
    if (pubRes.ok) {
      const pubList = await pubRes.json();
      if (pubList.some((a) => String(a.id) === String(articleId))) return 'published';
    }
    if (unpubRes.ok) {
      const unpubList = await unpubRes.json();
      if (unpubList.some((a) => String(a.id) === String(articleId))) return 'unpublished';
    }
    return 'unknown';
  }

  async fetchMetrics(account, externalId) {
    const apiKey = decryptToken(account.apiKeyEnc);
    if (!apiKey) throw new AuthExpiredError('DEV.to API key missing');
    const res = await fetch(`${DEVTO_BASE}/articles/me/all?per_page=50`, {
      headers: { 'api-key': apiKey, Accept: DEVTO_ACCEPT },
    });
    if (!res.ok) throw mapHttpError(res.status, await res.text(), res.headers.get('retry-after'));
    const list = await res.json();
    const article = list.find((a) => String(a.id) === String(externalId));
    if (!article) {
      return { externalId, reactions: 'unavailable', comments: 'unavailable', views: 'unavailable' };
    }
    return {
      externalId,
      reactions: article.public_reactions_count ?? article.positive_reactions_count ?? 0,
      comments: article.comments_count ?? 0,
      views: article.page_views_count ?? 'unavailable',
    };
  }

  async fetchComments(_account, externalId) {
    const res = await fetch(`${DEVTO_BASE}/comments?a_id=${encodeURIComponent(externalId)}`, {
      headers: { Accept: DEVTO_ACCEPT },
    });
    if (!res.ok) throw mapHttpError(res.status, await res.text(), res.headers.get('retry-after'));
    const comments = await res.json();
    return comments.map((c) => ({
      id: c.id_code,
      author: c.user?.username || c.user?.name || 'devto_user',
      text: c.body_html || '',
      createdAt: c.created_at,
      canReply: false,
      replyMode: 'copy_reply',
    }));
  }

  async reply() {
    throw new PermanentError('DEV.to does not provide a comment reply API; use copy reply instead');
  }
}
