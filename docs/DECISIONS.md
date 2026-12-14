# Architecture & Refactor Decisions

1. **UI Source of Truth**: Stitch project `9676292880642191356` is the primary UI source of truth; `https://ai.studio/apps/5e1533ab-50f6-4856-9b80-fb213e80327b` could not be opened in this environment.
2. **Routing (`/app/*`)**: Landing page always renders at `/`, `/login` handles sign-in, and all authenticated app routes live under `/app/*` with backward-compatible redirects from old top-level paths if needed.
3. **AI Offline/Test Fallback**: When `NODE_ENV === 'test'` or `GEMINI_API_KEY` is absent, AI services use deterministic mock responses so tests and offline dev never fail with `fetch failed`.
4. **Integration Order**: LinkedIn first, DEV.to second, then mock platforms (Instagram, Facebook, X, Ghost, WordPress/Custom CMS) marked with a "Demo" badge.
