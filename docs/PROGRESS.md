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
