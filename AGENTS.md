# Jacquard.Ai

## Stack
JavaScript (ESM). client: React + Vite + Tailwind + React Router + TanStack Query.
server: Express + Mongoose + Zod. Publishing worker is a separate process.
Tests: Vitest + Supertest + mongodb-memory-server.

## Product rules
- Nothing publishes without approval. The worker re-checks that
  approvedVersion === version before publishing.
- Status changes only through services/workflow.js:
  draft -> in_review -> approved -> scheduled -> published | failed.
- Editing approved or scheduled content bumps version, returns it to draft and
  cancels pending publish targets.
- Each platform is a separate publishTarget. One failure never affects others.
- All platforms and CMSs use one connector interface.
- Store dates in UTC plus the user's IANA time zone.
- Encrypt OAuth tokens (AES-256-GCM). Never log or return them.
- All AI calls go through server/src/ai/aiService.js and are logged with cost.
- Enforce roles on the server.
- Follow /design and docs/DESIGN_MAP.md. Do not redesign.
- Copy markup and Tailwind classes exactly. Do not redesign, simplify, restyle or swap in another component library.
- Use Tailwind v3. Copy the tailwind.config theme and `<style>` CSS from the HTML, with the `forms` and `container-queries` plugins. Do not use the CDN script.
- Fonts: Manrope, Inter, Source Code Pro, Material Symbols Outlined.
- Navigation is the floating top pill bar, not a sidebar.
- Later modules connect data to these pages without changing their look.
- Keep files under 200 lines.

## Run commands yourself
- Install packages, run tests, lint, builds, seed scripts and dev servers without
  asking. Check the output and fix errors, then run again.
- Run servers in the background, verify them, and stop them when finished.
- If the same error survives 3 attempts, stop and explain it.
- Before installing a package, check the name is correct and widely used.
- After each step passes its tests: update docs/PROGRESS.md and git commit.
  Confirm .env is in .gitignore before the first commit.

## AUTONOMY
- Work to completion without asking permission. Run, test, fix and commit
  yourself. Choose sensible defaults and record them in docs/DECISIONS.md.
- Never: delete files outside this project, drop a database, git push, rewrite
  history, buy anything, or turn off the dry-run/draft switches.
- Stop only for a missing credential. Ask for all of them once, and continue
  unblocked work. I type secrets into server/.env; never print them.

## UI
- design/ is the source of truth. Copy its layout and Tailwind classes exactly.
  Where screens differ, follow that screen's own code.html.
- Every data view has loading, empty, error and success states in the same style.
- Check at 1440, 768 and 390px: no overlap or sideways scrolling.

