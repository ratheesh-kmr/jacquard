# Jacquard.Ai API Documentation

Base URL: `/api` (JSON request/response bodies unless noted; `10mb` JSON limit).

## Authentication, CSRF & Rate Limiting

- **Session Auth (`requireAuth`)**: JWT stored in `httpOnly` cookie `jacquard_token`. Returns `401 UNAUTHORIZED` if missing, invalid, or user is inactive.
- **Role-Based Access (`requireRole`)**: Enforces `admin`, `manager`, and `creator` roles on the server (aligned with `shared/permissions.js`). Returns `403 FORBIDDEN` when unauthorized.
- **CSRF Protection (`csrfProtection`)**: Double-submit cookie pattern on state-changing routes that enable it — requires `x-csrf-token` request header to match the `jacquard_csrf` cookie (`403 CSRF_INVALID`).
- **Rate Limiting**: Global `/api` limit of `300` requests per `15` minutes per IP (`standardHeaders: true`).
- **Standard Error Shape**:
  ```json
  { "error": "Human-readable message", "code": "ERROR_CODE" }
  ```

---

## 1. Health

| Method | Path | Auth / Role | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Returns service & MongoDB connection status (`200` when connected, `503` when disconnected). |

---

## 2. Auth (`/api/auth`)

| Method | Path | Auth / Role | CSRF | Description |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/login` | Public | No | Authenticates with `{ email, password }`; sets `jacquard_token` and `jacquard_csrf` cookies. |
| `POST` | `/api/auth/logout` | `requireAuth` | Yes | Clears auth & CSRF cookies. |
| `GET` | `/api/auth/me` | `requireAuth` | No | Returns the authenticated user (`toSafeJSON()`). |
| `PATCH` | `/api/auth/profile` | `requireAuth` | Yes | Updates current user's profile (e.g., `name`, `timezone`). |

---

## 3. Users & Team (`/api/users`)

All endpoints require `requireAuth` + `requireRole('admin')`.

| Method | Path | CSRF | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/users` | No | Lists all team members sorted by `createdAt` descending. |
| `POST` | `/api/users/invite` | Yes | Creates a user `{ name, email, password (min 8), role, timezone }`. Returns `409 EMAIL_EXISTS` on duplicate email. |
| `PATCH` | `/api/users/:id/role` | Yes | Updates a user's role (`admin`, `manager`, `creator`). |
| `PATCH` | `/api/users/:id/active` | Yes | Activates or deactivates a user `{ active: boolean }`. |

---

## 4. Brand Profile (`/api/brand`)

| Method | Path | Auth / Role | CSRF | Description |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/brand` | `requireAuth` | No | Returns the workspace `BrandProfile` (auto-creates default if missing). |
| `PUT` | `/api/brand` | `admin`, `manager` | Yes | Updates `brandName`, `tone`, `targetAudience`, `keyProducts`, `hashtagsToUse`, `hashtagsToAvoid`, `bannedWords`, `samplePosts`, `languages`. |

---

## 5. Content CRUD (`/api/content`)

All endpoints require `requireAuth`. Creators are scoped to their own content (`createdBy === req.user._id`).

| Method | Path | Description |
| :--- | :--- | :--- |
| `POST` | `/api/content/upload` | Uploads a single image (`multipart/form-data`, field `image`). |
| `GET` | `/api/content` | Lists content items (supports filtering by status/type; creators see only own items). |
| `GET` | `/api/content/recently-approved` | Lists recently approved content items ready for scheduling/publishing. |
| `GET` | `/api/content/:id` | Fetches a single content item and its `PublishTarget`s. |
| `POST` | `/api/content` | Creates a `draft` content item (`post` or `article`) and associated `PublishTarget`s. |
| `PATCH` | `/api/content/:id` | Edits content. **Guardrail:** editing `approved` or `scheduled` content triggers `resetApprovalOnEdit` (increments `version`, resets status to `draft`, clears `approvedVersion`, cancels pending targets, logs `AuditLog`). |

---

## 6. Content Workflow & Publishing (`/api/content`)

All endpoints require `requireAuth`.

| Method | Path | Role | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/content/:id/submit` | Any authenticated | Validates all non-cancelled targets via `validateTargets` (character/media limits), transitions `draft -> in_review`, and notifies active `admin`/`manager` reviewers. |
| `POST` | `/api/content/:id/approve` | `admin`, `manager` | Transitions `in_review -> approved`, locks `approvedVersion = version`, records `AuditLog`, and notifies `createdBy`. |
| `POST` | `/api/content/:id/reject` | `admin`, `manager` | Transitions `in_review -> draft`. **Requires** non-empty `comment` (`400` otherwise). |
| `POST` | `/api/content/:id/schedule` | `admin`, `manager` | Transitions `approved -> scheduled` and updates pending `PublishTarget`s with `scheduledAt` (stored UTC) and `timezone`. |
| `POST` | `/api/content/:id/publish-platform` | `admin`, `manager` | Immediately publishes a single platform target (`linkedin`, `devto`, `x`, `instagram`, `facebook`, `ghost`) for approved/scheduled content where `approvedVersion === version`. |

---

## 7. Social Integrations & Limits (`/api/integrations`, `/api/connect`, `/api`)

Note: `/api/connect` is mounted as an alias for `/api/integrations`.

| Method | Path | Auth / Role | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/integrations/:platform/callback` | Public (HMAC-signed `state`) | OAuth callback handler; verifies HMAC-SHA256 `state`, exchanges code, encrypts tokens with AES-256-GCM, and saves `SocialAccount`. |
| `GET` | `/api/integrations` | `admin`, `manager` | Lists connected accounts and connector capabilities. |
| `POST` | `/api/integrations/:platform/connect` | `admin`, `manager` | Starts OAuth flow or connects API-key/mock platform (`devto`, mock connectors). |
| `POST` | `/api/integrations/:id/disconnect` | `admin` | Disconnects/removes a connected `SocialAccount`. |
| `POST` | `/api/integrations/:platform/mock-mode` | `admin` | Toggles mock mode for a platform connector. |
| `GET` | `/api/social-accounts` | `requireAuth` | Lists active `SocialAccount`s (sanitized, no raw tokens). |
| `GET` | `/api/limits` | `requireAuth` | Returns per-platform character and media validation limits. |

---

## 8. Calendar (`/api/calendar`)

All endpoints require `requireAuth`.

| Method | Path | Role | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/calendar` | Any authenticated | Returns scheduled/published `PublishTarget`s for calendar views (creators view-only). |
| `PATCH` | `/api/calendar/targets/:targetId/reschedule` | `admin`, `manager` | Reschedules a `PublishTarget` to a new `scheduledAt` timestamp. |
| `POST` | `/api/calendar/targets/:targetId/retry` | `admin`, `manager` | Re-queues a `failed` or `needs_check` target for publishing. |
| `GET` | `/api/calendar/dashboard-counts` | Any authenticated | Returns summary counts for dashboard cards. |

---

## 9. AI Endpoints (`/api/ai`)

All endpoints require `requireAuth`. Calls use structured JSON output validated by Zod, with automatic deterministic fallback when `NODE_ENV === 'test'`, `AI_MOCK === 'true'`, or API keys are absent.

| Method | Path | Description |
| :--- | :--- | :--- |
| `GET` | `/api/ai/status` | Returns `{ mockMode, imageAvailable, imageReason }`. |
| `POST` | `/api/ai/generate-social` | Generates brand-aligned posts & hashtags per platform from `{ brief, platforms, tone }`, filtering `hashtagsToAvoid`. |
| `POST` | `/api/ai/transform` | Transforms text (`improve_clarity`, `alternatives`, `translate`, etc.) using brand context. |
| `POST` | `/api/ai/translate-draft` | Translates an existing `Content` item into `targetLanguage` and creates a new `draft` linked via `sourceContentId`. |
| `GET` | `/api/ai/best-time` | Returns top 3 UTC publish windows (from `PublishTarget` history when `>= 20` published posts exist, otherwise industry defaults). |
| `POST` | `/api/ai/image` | Image generation endpoint (delegates to `imageService.js`). |
| `POST` | `/api/ai/blog/outline` | Generates a 4–6 section blog outline from `{ brief, title, keyword }`. |
| `POST` | `/api/ai/blog/article` | Generates a 900–1400 word semantic HTML article + excerpt + tags + SEO/readability metrics. |
| `POST` | `/api/ai/blog/seo-check` | Computes SEO & readability metrics; optionally returns 3 AI improvement suggestions (`withSuggestions: true`). |
| `POST` | `/api/ai/campaign` | Generates a 4-post campaign (Days 0, 2, 4, 7) with UTM-tagged links and saves them as `draft`s. |
| `GET` | `/api/ai/usage` | (`admin` only) Returns aggregated AI token usage, mock vs. live calls, and estimated USD cost from `AIUsage`. |

---

## 10. Analytics, A/B Tests, Comments, Reports & Notifications

| Method | Path | Auth / Role | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/analytics/overview` | `requireAuth` | Returns engagement metrics from `MetricSnapshot`. |
| `POST` | `/api/analytics/sync` | `admin`, `manager` | Triggers an on-demand metrics sync tick. |
| `GET` | `/api/ab-tests` | `requireAuth` | Lists A/B tests. |
| `POST` | `/api/ab-tests` | `admin`, `manager`, `creator` | Creates a new A/B test. |
| `GET` | `/api/comments` | `requireAuth` | Lists incoming social comments. |
| `POST` | `/api/comments/fetch` | `requireAuth` | Fetches latest comments from connected platforms. |
| `POST` | `/api/comments/:id/suggest-reply` | `requireAuth` | Uses AI to draft a brand-aligned reply. |
| `POST` | `/api/comments/:id/approve` | `admin`, `manager` | Approves (and posts) a comment reply. |
| `POST` | `/api/comments/:id/reject` | `admin`, `manager` | Rejects a suggested comment reply. |
| `GET` | `/api/reports/weekly` | `requireAuth` | Returns weekly report logs (`WeeklyReportLog`). |
| `POST` | `/api/reports/weekly/send-now` | `admin`, `manager` | Manually triggers the weekly report job. |
| `GET` | `/api/notifications` | `requireAuth` | Lists notifications for the current user. |
| `PATCH` | `/api/notifications/:id/read` | `requireAuth` | Marks a single notification as read. |
| `POST` | `/api/notifications/read-all` | `requireAuth` | Marks all notifications for the user as read. |
