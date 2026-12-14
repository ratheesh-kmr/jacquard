# Jacquard.Ai — Progress Log

## Step 1: AGENTS.md
- **Files**: `AGENTS.md`
- **Decisions**: Established ESM stack, workflow state machine, publishTarget isolation, AES-256-GCM token encryption, AI cost logging, <200 line file limit, and ASK rule.

## Step 2: Design Read & DESIGN_MAP.md
- **Files**: `docs/DESIGN_MAP.md`
- **Findings**: Design lives in `/UI` (9 `code.html` screens + `jacquard.ai_design_system.md`).
- **Missing screens**: `/login`, `/profile`, `/team` (built in Emerald Glass style).

## Step 3: Scaffold
- **Files**: `package.json`, `server/package.json`, `server/.env.example`, `server/src/config/env.js`, `server/src/middleware/errorHandler.js`, `server/src/app.js`, `server/src/index.js`, `server/src/worker.js`, `client/package.json`, `client/vite.config.js`, `client/tailwind.config.js`, `client/postcss.config.js`, `client/index.html`, `client/src/index.css`.
- **Endpoints**: `GET /api/health` (checks MongoDB connection state).

## Step 4: Shared UI
- **Files**: `client/src/components/ui/{Button,Input,Select,Card,StatusBadge,Modal,Table,Toast,States}.jsx`, `client/src/components/layout/AppLayout.jsx`.

## Step 5: Auth & Roles
- **Files**: `server/src/models/User.js`, `server/src/middleware/auth.js`, `server/src/routes/auth.js`, `server/src/routes/users.js`, `server/src/seed/seedAdmin.js`, `client/src/lib/api.js`, `client/src/context/AuthContext.jsx`, `client/src/pages/{LoginPage,DashboardPage,ProfilePage,TeamPage}.jsx`, `client/src/App.jsx`, `client/src/main.jsx`.
- **Endpoints**: `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, `PATCH /api/auth/profile`, `GET /api/users`, `POST /api/users/invite`, `PATCH /api/users/:id/role`, `PATCH /api/users/:id/active`.
- **Decisions**: JWT in `httpOnly` cookie + double-submit `jacquard_csrf` cookie / `x-csrf-token` header.

## Step 6: Brand Profile & Tests
- **Files**: `server/src/models/BrandProfile.js`, `server/src/services/brandService.js`, `server/src/routes/brand.js`, `server/tests/authAndBrand.test.js`, `client/src/pages/BrandPage.jsx`.
- **Endpoints**: `GET /api/brand`, `PUT /api/brand` (admin & manager only; creator gets 403).
- **TODOs**: Install dependencies, populate `server/.env`, run tests, and proceed to content/workflow/connectors/AI modules.

## Step 7: Content, Workflow, Composer & Notifications (Prompt 2 of 7)
- **Models**: `Content`, `PublishTarget`, `SocialAccount` (with demo account seeder), `AuditLog`, `Notification`.
- **Workflow & Limits**: `server/src/services/workflow.js` (role-based transitions, creator self-approval block, required rejection comment, edit-resets-approval, derived parent status), `server/src/connectors/limits.js` (X via `twitter-text`, LinkedIn, Instagram with required image, Facebook, WordPress).
- **Routes**: `/api/content` (CRUD, upload, submit, approve, reject, schedule), `/api/social-accounts`, `/api/limits`, `/api/notifications`.
- **Client**: `ContentListPage`, `StudioPage` (composer, per-platform overrides, live preview & counters, blocked-submit banner, history timeline), `ApprovalsPage`, `NotificationsBell`.
- **Tests**: `server/tests/contentWorkflow.test.js` + `authAndBrand.test.js` (7/7 passing); `client` production build passing.

## Step 8: Connectors, LinkedIn, DEV.to & Integrations UI (Prompt 3 of 7)
- **WordPress -> DEV.to**: Replaced WordPress with DEV.to across `limits.js`, `PublishTarget`, `SocialAccount`, `seedSocialAccounts.js`, `BlogManagerPage.jsx`, and mocks.
- **Connector Interface & Crypto**: `server/src/connectors/{base,errors,crypto,registry}.js` (AES-256-GCM token encryption, HMAC-SHA256 signed OAuth state, typed errors).
- **Mock Connectors**: `server/src/connectors/mockConnector.js` for `x`, `instagram`, `facebook`, `ghost` with dev-only simulation switch (`success`, `expired`, `rate_limit`, `server_error`).
- **LinkedIn & DEV.to**: `linkedinConnector.js` (`openid profile w_member_social`, `LINKEDIN_DRY_RUN=true`, `'unavailable'` metrics) and `devtoConnector.js` (Forem API v1, `DEVTO_DRAFT_MODE=true`, HTML->Markdown, `/api/articles/me/published` & `/unpublished`, copy reply).
- **Routes & UI**: `server/src/routes/integrations.js`, `client/src/pages/IntegrationsPage.jsx` (cards, statuses, Reconnect, disconnect modal, DEV.to API key modal, dev mock switch).
- **Tests**: `server/tests/connectors.test.js` + existing suites (11/11 passing); `client` production build passing.

## Step 9: Publishing Worker, Calendar & Dashboard Counts (Prompt 4 of 7)
- **Worker & Publisher**: `server/src/worker.js` (30s tick), `server/src/services/publisher.js` (atomic `findOneAndUpdate` claim with lock expiry, stale lock `needs_check` recovery, approval/version/account re-checks, `linkedArticleId` blog dependency wait, rate-limit `retryAfter`, transient backoff 1/5/15/60m, auth error account expiry + reconnect notification, per-target failure isolation).
- **Calendar & Dashboard APIs**: `server/src/routes/calendar.js` (`GET /api/calendar`, `PATCH /api/calendar/targets/:targetId/reschedule` with Luxon UTC/timezone + past-date block, `POST /api/calendar/targets/:targetId/retry`, `GET /api/calendar/dashboard-counts`).
- **UI**: `client/src/pages/CalendarPage.jsx`, `client/src/components/calendar/{CalendarViews,CalendarDetailModal}.jsx` (Month/Week/Day views, drag-and-drop with drop highlight & rollback, platform/type filters, Quick create, status badges, detail modal with per-platform error & Retry), `client/src/pages/DashboardPage.jsx` (real publishing counts).
- **Tests**: `server/tests/publisherAndCalendar.test.js` + existing suites (15/15 passing); `client` production build passing.

## Step 10: AI Content Studio, Blog Manager, Campaign, Best Time & Usage (Prompt 5 of 7)
- **AI Service & Usage**: `server/src/ai/aiService.js` (`@google/genai`, env model, `AI_MOCK`, Zod-validated JSON with 1 retry + 429 backoff, `AIUsage` cost/token logging), `server/src/routes/aiUsage.js`, `client/src/pages/AiUsagePage.jsx`.
- **AI Endpoints**: `server/src/routes/ai.js` & `aiBlogAndCampaign.js` (`generate-social` with `getBrandContext()` & restricted hashtag filtering, `transform`, `translate-draft` creating linked draft, `best-time` with 20+ published post threshold, `blog/outline`, `blog/article`, `blog/seo-check` with Flesch-Kincaid & SEO checks, `campaign` creating 4 UTM drafts on days 0/2/4/7, `image` behind `imageService.js` interface).
- **UI**: `AiPromptPanel.jsx` & `PlatformPreviewPanel.jsx` in `StudioPage.jsx` (Instagram/LinkedIn/Facebook/X previews, character counts, scores, hashtag chips, Undo AI, disabled image button with explanation); `BlogManagerPage.jsx` with `TipTapEditor.jsx`, editable outline, SEO/readability checks & AI suggestions.
- **Tests**: `server/tests/aiAndBlog.test.js` + existing suites (20/20 passing); `client` production build passing.

## Step 11: Metrics Sync, Analytics, Comments, A/B & Weekly Report (Prompt 6 of 7)
- **Metrics Sync**: `MetricSnapshot` model (`api|mock|unavailable`, `isSimulated`, null-is-not-zero) and `server/src/services/metricsSync.js` (age-based sync cadence, rate-limit cooldown, wired into `worker.js`).
- **Analytics & A/B**: `server/src/services/analyticsService.js` & `routes/analytics.js` (reach, impressions, likes, comments, shares, engagement rate only when reach exists, platform comparison, best content, posting-time performance, audience growth, workflow counts, filters, excluding simulated/draft posts); `AbTest` model & `routes/abTests.js` (comparable time slots, `"Not enough data"` for small samples).
- **Comments**: `Comment` model & `routes/comments.js` (untrusted comment delimiters for AI reply suggestions, manager approval before sending, Copy reply fallback).
- **Weekly Report**: `WeeklyReportLog` model & `server/src/services/weeklyReport.js` & `routes/reports.js` (Monday 9 AM manager TZ, Brevo HTTP API + local HTML preview fallback, Send now, duplicate prevention).
- **UI**: Updated `AnalyticsPage.jsx`, `ExtraScreens.jsx` (`CommentsPage`, `AbResultsPage`), removed unused mock files (`analyticsMock.js`, `calendarMock.js`, `dashboardMock.js`, `integrationsMock.js`).
- **Tests**: `server/tests/analyticsAndReports.test.js` + existing suites (24/24 passing); `client` production build passing.
