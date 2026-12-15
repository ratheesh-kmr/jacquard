# Feature Checklist

## Implemented and Tested (Automated Suite)
- **Authentication & RBAC**: JWT auth, `admin` / `manager` / `creator` roles, `shared/permissions.js` enforcement, dedicated role workspaces.
- **Approval Workflow**: `draft -> in_review -> approved -> scheduled -> published | failed`, creator self-approval prevention, approval reset on edit.
- **Scheduler & Worker**: Atomic target claiming, stale lock recovery, exponential backoff, rate-limit `Retry-After` handling, per-platform status sync.
- **DEV.to Integration**: Forem API v1 `/articles` publishing, HTML-to-Markdown conversion, tag formatting, `DEVTO_DRAFT_MODE` support, state confirmation.
- **LinkedIn Integration**: OAuth state signing, dry-run validation, live REST `/rest/posts` publishing path, unavailable metrics handling.
- **AI & Brand Profile**: Brand context injection, social/blog generation, A/B variants, comment reply suggestions, AI usage tracking.
- **Analytics & Weekly Reports**: Aging sync intervals, simulated/draft exclusion, weekly report preview & duplicate send prevention.

## Blocked (Environment / External)
- **Live Browser UI Verification**: Blocked because Chrome remote debugging (`DevToolsActivePort`) is not enabled on the host machine.
- **Live External Publishing & Email Delivery**: Requires live credentials and explicit permission to publish externally or send emails.
