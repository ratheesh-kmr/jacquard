# Jacquard.Ai

## AUTONOMY
Run, test, fix and commit yourself. Record choices in docs/DECISIONS.md. Never delete files outside the project, drop a database, git push, deploy, buy anything, print secrets, or change LINKEDIN_DRY_RUN / DEVTO_DRAFT_MODE. Stop only for a missing credential. Be economical: read only needed files.

## PRODUCT
Roles admin, manager, creator, enforced on the server via `shared/permissions.js` and dedicated workspaces (`/app/admin`, `/app/manager`, `/app/creator`). Admin cannot approve own content; creator is restricted to own content and view-only calendar. Nothing publishes without approval. draft -> in_review -> approved -> scheduled -> published | failed. One platform failing never affects others. UTC storage, user time zone display. Encrypted tokens.

## UI
Source of truth: my Stitch project (read it through the Stitch MCP), then design/. Copy layout, spacing, colours, fonts and classes exactly. Also try https://ai.studio/apps/5e1533ab-50f6-4856-9b80-fb213e80327b as a reference; if you cannot open it, tell me and continue. If sources conflict, Stitch wins.
