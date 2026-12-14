# Jacquard.Ai Audit

> Reference note: `https://ai.studio/apps/5e1533ab-50f6-4856-9b80-fb213e80327b` could not be opened directly from this environment (authenticated AI Studio URL). Stitch project (`9676292880642191356`) is used as the UI source of truth.

| Area | Status | Notes |
|---|---|---|
| Login, users & roles (`admin`, `manager`, `creator`) | Working | Enforced server-side; `authAndBrand.test.js` passes (3/3). |
| Brand profile | Working | CRUD & brand voice/restricted words enforced. |
| LinkedIn OAuth & Dry-Run | Broken | `linkedinConnector.js` throws `AuthExpiredError` when `accessTokenEnc` is missing even in dry-run test. |
| DEV.to (Forem API v1) | Working | `connectors.test.js` DEV.to draft test passes. |
| Routing (`/` landing, `/app/*` protected) | Broken | App routes currently live at `/dashboard`, `/studio`, etc. instead of `/app/*`. |
| Composer (images, limits, previews) | Partial | `PlatformPreviewPanel` needs LinkedIn first, DEV.to second (markdown, cover, tags), then mocks, with live updates. |
| Approvals (`draft -> in_review -> approved -> scheduled -> published \| failed`) | Working | `contentWorkflow.test.js` passes (4/4). |
| Calendar with drag & drop | Working | `publisherAndCalendar.test.js` passes (4/4). |
| Scheduler with retries & reconnect | Working | Per-platform isolation & retries implemented in worker. |
| AI posts, hashtags, blogs, SEO, readability, translation, campaigns | Broken (in test/offline) | `aiService` fails with `fetch failed` when Gemini API is unreachable; needs clean mock fallback in test/offline mode. |
| AI best time | Working | Returns labelled default when < 20 published posts. |
| Analytics & A/B testing & Weekly report | Partial | Analytics & A/B pass; `suggests AI comment replies` fails due to AI `fetch failed`. |
| Social Integrations UI | Partial | Needs LinkedIn first, DEV.to second, then mocks with "Demo" badge. |
| Responsive (1440, 1024, 768, 390px) | Needs check | Verify collapsing mobile menu, scrollable tables/calendar, >= 40px tap targets. |
| Single-command runner | Missing | Need one command / single-server mode for API + worker + client. |
