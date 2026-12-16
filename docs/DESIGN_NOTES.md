# Jacquard.Ai Architecture & Design Notes

## 1. System Architecture

Jacquard.Ai is structured as a JavaScript monorepo with three runtime components and one shared permissions module:

1. **Client (`client/`)**: React 18 + Vite + Tailwind CSS + TanStack React Query + TipTap rich-text editor. Routes are organized into `/`, `/login`, and role-scoped workspaces under `/app/admin`, `/app/manager`, and `/app/creator`.
2. **API Server (`server/src/app.js`)**: Express + Mongoose (MongoDB) + Zod validation + Helmet/CORS/rate-limiting (`300` req / 15 min). Handles authentication, workflow transitions, AI orchestration, and connector OAuth/API integrations.
3. **Background Worker (`server/src/worker.js`)**: A decoupled Node.js process that ticks every `30s`:
   - Drains due `PublishTarget`s sequentially using atomic lease locks.
   - Every 10 ticks (~5 minutes), runs `runMetricsSyncTick()` and checks `isMonday9AmInTimezone()` to dispatch the weekly report (`WeeklyReportLog`).
4. **Shared RBAC (`shared/permissions.js`)**: Single source of truth for `admin`, `manager`, and `creator` capabilities, imported by both client UI guards and server route/workflow checks.

---

## 2. Database Design (MongoDB / Mongoose)

The core design separates **editorial state** from **per-platform delivery state**:

- **`Content`**: Master draft (`type`: `post | article`, `title`, `body`, `media`, `status`, `version`, `approvedVersion`, `createdBy`, `linkedArticleId`, `sourceContentId`, `language`).
- **`PublishTarget`**: One document per platform target (`contentId`, `accountId`, `platform`, `text`, `status`, `scheduledAt` in UTC, `timezone`, `attempts`, `nextAttemptAt`, `lockedUntil`, `lockedBy`, `sentAt`, `externalId`, `lastError`).
- **`SocialAccount`**: Connected platform credentials with encrypted tokens and connection status (`active | expired`).
- **`AuditLog`**: Immutable trail of workflow transitions (`submitted_for_review`, `approved`, `rejected`, `scheduled`, `edit_reset_approval`).
- **`BrandProfile`**: Workspace-level tone, audience, key products, required/avoided hashtags, banned words, and sample posts injected into AI prompts.
- **`AIUsage`**: Logs `userId`, `feature`, `model`, `inputTokens`, `outputTokens`, `costUsd`, and `status` (`live | mock | error`) without ever blocking the user request if logging fails.
- **`Notification`, `MetricSnapshot`, `AbTest`, `Comment`, `WeeklyReportLog`**: Supporting operational and analytics collections.

---

## 3. Approval State Machine & Edge-Case Protections

### Content Lifecycle
`draft -> in_review -> approved -> scheduled -> published | failed`

Enforced server-side in `server/src/services/workflow.js`:
- **Pre-submission validation**: `POST /api/content/:id/submit` runs `validateTargets()` to catch platform character-limit or media violations before entering review.
- **Mandatory rejection reason**: `in_review -> draft` throws `400` if `comment` is empty.
- **Version-locked approval**: Approving sets `content.approvedVersion = content.version`. The publisher refuses to publish any target if `approvedVersion !== version`.
- **Edit-after-approval reset (`resetApprovalOnEdit`)**: Editing an `approved` or `scheduled` post increments `version`, resets `status` to `draft`, clears `approvedVersion`, cancels pending/scheduled `PublishTarget`s, and records an `edit_reset_approval` `AuditLog` entry.

### Fault-Isolated Publishing (`server/src/services/publisher.js`)
- **Atomic claiming**: `claimNextTarget()` uses `findOneAndUpdate` to atomically set `status: 'publishing'`, `lockedUntil` (+60s), and `lockedBy`.
- **Stale lock recovery (`recoverStaleLocks`)**:
  - If `lockedUntil < now` and `sentAt === null`, the target is safely returned to `scheduled`.
  - If `lockedUntil < now` and `sentAt !== null`, the target moves to `needs_check` so an operator can verify on the platform instead of double-posting.
- **Error classification (`handlePublishError`)**:
  - `RATE_LIMIT` (`429`): Reschedules only that target using `retryAfter`.
  - `TRANSIENT`: Exponential backoff at `[1, 5, 15, 60]` minutes before marking `failed`.
  - `AUTH_ERROR` (`401`): Marks the target `failed`, sets `SocialAccount.status = 'expired'`, and creates an `account_reconnect` `Notification` for the creator.
- **Independent outcomes**: `syncContentStatus()` marks `Content` as `published` only when all non-cancelled targets are `published`, or `failed` only when no active targets remain and at least one failed.

---

## 4. Security Design

- **Token Encryption (`server/src/connectors/crypto.js`)**: OAuth tokens are encrypted at rest using **AES-256-GCM** with random 12-byte IVs and authentication tags (`iv.tag.ciphertext` in `base64url`).
- **OAuth CSRF Protection**: OAuth `state` payloads include an `exp` timestamp and are **HMAC-SHA256 signed** and verified with `crypto.timingSafeEqual`.
- **Session & CSRF**: `httpOnly` JWT cookie (`jacquard_token`) paired with a double-submit CSRF cookie/header (`jacquard_csrf` / `x-csrf-token`).

---

## 5. AI Pipeline & Reliability

In `server/src/ai/aiService.js`:
- **Structured JSON + Zod**: Every AI endpoint (`generate-social`, `transform`, `translate-draft`, `blog/outline`, `blog/article`, `blog/seo-check`, `campaign`) defines a strict Zod schema and strips markdown code fences before parsing.
- **Retry strategy**: Retries up to 2 times on `429`/`RESOURCE_EXHAUSTED` with exponential backoff (`500ms`, `1000ms`), and retries once on JSON/schema parse failure.
- **Deterministic Mock Mode**: When `NODE_ENV === 'test'`, `AI_MOCK === 'true'`, or both `GEMINI_API_KEY` and `GROK_API_KEY` are absent, `generateStructured()` runs `mockFn()` and logs `status: 'mock'` with `costUsd: 0`.

---

## 6. Key Trade-offs

| Decision | Benefit | Trade-off |
| :--- | :--- | :--- |
| **Separate `Content` and `PublishTarget` collections** | Atomic per-platform locking, independent retries, and clean failure isolation. | Requires extra queries/joins compared to embedding targets in `Content`. |
| **MongoDB 30s polling worker + lease locks** | Zero extra infrastructure (no Redis/BullMQ needed) while preventing duplicate execution. | Up to 30s scheduling jitter; mitigated by `lockedUntil` + `sentAt` stale-lock recovery. |
| **Deterministic AI mock fallback** | 100% reliable Vitest suite and offline/demo environments without API keys. | Mock outputs are template-based rather than live LLM creativity when keys are unset. |
| **UTC storage + client timezone display** | Eliminates server/DST ambiguity across distributed teams and scheduled jobs. | Requires explicit timezone conversion on all calendar/report boundaries. |
