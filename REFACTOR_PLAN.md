# Jacquard.Ai — Refactoring & Verification Plan

## 1. Baseline Audit Summary
- **Backend (`server/`)**: Express + Mongoose + Vitest. 28/29 tests pass; 1 test in `tests/connectors.test.js` fails because `LINKEDIN_DRY_RUN=false` in `.env` overrides the dry-run test assumption.
- **Frontend (`client/`)**: React 18 + Vite + Tailwind CSS + React Query + TipTap. `npm run build` succeeds.
- **Shared (`shared/`)**: `permissions.js` centralizes role permissions (`admin`, `manager`, `creator`) and workspace routing (`/app/admin`, `/app/manager`, `/app/creator`).

## 2. Prioritized Implementation Tasks
1. **Phase 2 — Startup, Dependencies & Tests**:
   - Fix `tests/connectors.test.js` to explicitly set/restore `env.LINKEDIN_DRY_RUN = 'true'` for the dry-run test so all 29+ tests pass without modifying `.env`.
   - Verify `.env.example` is up to date without secrets.
   - Create Windows batch launcher (`start-dev.bat`) using Windows Terminal split panes where available.
2. **Phase 3 — DEV.to & LinkedIn Integrations**:
   - Audit `devtoConnector.js`, `linkedinConnector.js`, `publisher.js`, and `BlogManagerPage.jsx` for end-to-end correctness (payloads, draft vs published, error handling, retry, external URL display).
3. **Phase 4 — Auth, RBAC, Approval & Scheduling**:
   - Verify role enforcement across all routes and UI workspaces.
   - Verify approval workflow state transitions and scheduler worker locking/retries.
4. **Phase 5 — Frontend-Backend Integration & UI Consistency**:
   - Audit all pages (`DashboardPage`, `StudioPage`, `BlogManagerPage`, `CalendarPage`, `ApprovalsPage`, `AnalyticsPage`, `IntegrationsPage`, `BrandPage`, `TeamPage`, `ProfilePage`, `ExtraScreens`) for broken buttons, loading/error states, and Emerald Glass design consistency.
5. **Phase 6 — AI, Analytics & Reporting**:
   - Verify AI generation, brand context injection, analytics sync, and weekly report endpoints.
6. **Phase 7 — Browser Verification & Final Deliverables**:
   - Start backend + frontend, verify live UI in browser, check console/network errors, and generate `CHANGELOG.md`, `TEST_REPORT.md`, `FEATURE_CHECKLIST.md`, and update `README.md`.
