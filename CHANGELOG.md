# Changelog

## [1.0.1] - 2026-12-16
### Fixed
- **Backend Startup (`server/src/services/workflow.js`)**: Added and exported `computeContentHash(content)` required by `server/src/seed/seedMockData.js`.
- **Connector Tests (`server/tests/connectors.test.js`)**: Scoped `env.LINKEDIN_DRY_RUN = 'true'` inside the LinkedIn dry-run unit test (restoring the original value in `finally`) so tests pass regardless of `.env` settings.
- **Analytics Test Timeout (`server/tests/analyticsAndReports.test.js`)**: Increased `beforeAll` hook timeout to `30000ms` to accommodate parallel `mongodb-memory-server` startup.

### Added
- `REFACTOR_PLAN.md`: Codebase audit summary and prioritized execution plan.
- `start-dev.bat`: Windows batch launcher using Windows Terminal split panes (`wt`) for API, worker, and Vite client, with fallback to separate `cmd` windows.
- `TEST_REPORT.md` and `FEATURE_CHECKLIST.md`: Verification results and feature implementation status.
