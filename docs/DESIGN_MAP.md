# Jacquard.Ai — Design Map

Source of truth: `/UI` (`jacquard.ai_design_system.md` and `1._landing_page` through `9._brand_settings`).

## Tailwind Theme Tokens (from `jacquard.ai_design_system.md`)
- **Colors**:
  - `primary`: `#087F5B` (`emerald-dark`), `emerald-accent`: `#16B981`, `emerald-soft`: `#E6F8F1`
  - `background` / `surface`: `#F5F4FA` (`lavender-canvas`)
  - `surface-container-lowest`: `#FFFFFF`, `surface-container-low`: `#F8F7FC`, `surface-container`: `#EFEEF6`, `surface-container-high`: `#E6E4F0`, `surface-container-highest`: `#DDDCE8`
  - `on-surface`: `#171717`, `on-surface-variant`: `#5C5C66`, `outline`: `#777782`, `outline-variant`: `#E2E1EC`
  - `error`: `#DC2626` (`error-container`: `#FEE2E2`), `warning`: `#D97706` (`warning-container`: `#FEF3C7`), `success`: `#087F5B` (`success-container`: `#DCFCE7`), `tertiary`: `#4F46E5`
- **Fonts**: `Manrope` (display/headlines), `Inter` (UI/body/labels), `Source Code Pro` (mono/timestamps/metrics).
- **Surface style**: Minimalist light-mode + frosted glass (`bg-white/75 backdrop-blur-xl border border-[#E2E1EC]`).

## Screen Mapping

| # | Design Folder | Route | Allowed Roles | Key Components | API Data | Build Prompt |
|---|---|---|---|---|---|---|
| 1 | `1._landing_page` | `/` | Public | Hero, Feature cards, CTA | None (static) | Step 4/Later |
| 2 | `2._main_dashboard` | `/dashboard` | admin, manager, creator | AppShell, KPI Cards, Upcoming Queue, Recent Activity | `GET /api/analytics/summary`, `GET /api/posts?limit=5` | Later |
| 3 | `3._ai_content_studio` | `/studio` | admin, manager, creator | Editor, AI Prompt Panel, Platform Preview, Submit for Review | `POST /api/ai/generate`, `POST /api/posts`, `PATCH /api/posts/:id` | Later |
| 4 | `4._content_calendar` | `/calendar` | admin, manager, creator | Month/Week Calendar, Post Chips, Schedule Modal | `GET /api/posts?from=&to=`, `POST /api/posts/:id/schedule` | Later |
| 5 | `5._blog_manager` | `/blog` | admin, manager, creator | Article Table, Status Badges, CMS Sync Status | `GET /api/articles`, `POST /api/articles` | Later |
| 6 | `6._approval_workflow` | `/approvals` | admin, manager (view/act); creator (view own) | Review Queue, Diff/Preview, Approve/Reject Modal | `GET /api/posts?status=in_review`, `POST /api/posts/:id/approve`, `POST /api/posts/:id/reject` | Later |
| 7 | `7._analytics` | `/analytics` | admin, manager, creator | Metric Cards, Engagement Charts, Top Posts Table | `GET /api/analytics/overview` | Later |
| 8 | `8._social_integrations` | `/integrations` | admin, manager | Connector Cards (LinkedIn, X, Blog CMS), Connect/Disconnect | `GET /api/integrations`, `POST /api/integrations/:provider/connect` | Later |
| 9 | `9._brand_settings` | `/brand` | admin, manager (edit); creator (read-only) | Brand Form (name, tone, audience, products, hashtags, banned words, samples, languages) | `GET /api/brand`, `PUT /api/brand` | Step 6 |

## Missing Screens (Not in `/UI`)
The following screens are required by the project but not present in `/UI`:
1. **Login** (`/login`) — Public email/password sign-in form.
2. **Profile & Timezone** (`/profile`) — Authenticated user profile with IANA timezone selector (defaults to browser timezone).
3. **Team / User Management** (`/team`) — Admin-only screen to invite users, change roles, and deactivate accounts.

*(Per ASK rule: we will build these in the same Emerald Glass style unless you prefer otherwise.)*
