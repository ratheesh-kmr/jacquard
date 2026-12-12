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
- Keep files under 200 lines.

## Run commands yourself
- Install packages, run tests, lint, builds, seed scripts and dev servers without
  asking. Check the output and fix errors, then run again.
- Run servers in the background, verify them, and stop them when finished.
- If the same error survives 3 attempts, stop and explain it.
- Before installing a package, check the name is correct and widely used.
- After each step passes its tests: update docs/PROGRESS.md and git commit.
  Confirm .env is in .gitignore before the first commit.

## Always ask first
- Deleting files or folders, dropping or clearing database data.
- git push, reset --hard, clean, or rewriting history.
- Global installs, admin/sudo commands, changes outside this project.
- Deploying, paid services, or publishing a real post.

