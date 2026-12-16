# Jacquard AI

### AI-Powered Social Media & Content Automation Platform

**Live App:** [https://jacquard-ruby.vercel.app/](https://jacquard-ruby.vercel.app/)  
**API Server:** [https://jacquard-ai.onrender.com](https://jacquard-ai.onrender.com)

Jacquard AI is a centralized, governance-first marketing automation platform built with the MERN stack. It brings together brand-aware AI content generation, rich-text blog authoring, structured multi-role approval workflows, UTC-based scheduling, and fault-isolated publishing to **LinkedIn**, **DEV.to**, and demo social/CMS connectors.

---

## Project Overview

Managing multiple platforms, keeping brand voice consistent, and ensuring nothing goes live without human review is error-prone. Jacquard AI solves this in a single workspace where teams can:

- Connect and manage **LinkedIn** (OAuth 2.0 + OpenID Connect), **DEV.to** (Forem API key), and Demo-mode social/CMS channels.
- Generate brand-aligned social posts, multi-day UTM-tagged campaigns, translations, and SEO blog articles with **Google Gemini** or **Grok** (with deterministic mock fallback for offline/test runs).
- Author long-form articles in a **TipTap** rich-text editor with live SEO & readability scoring.
- Enforce role-scoped workspaces (`/app/admin`, `/app/manager`, `/app/creator`) and mandatory human approval before any post or article can publish.
- Schedule and publish via an independent background worker with per-platform failure isolation and automatic retries.
- Track engagement metrics, A/B tests, AI token/cost usage, and automated weekly reports.

---

## Core Features

### 1. AI-Powered Content Generation & Optimization
- **Multi-Platform Social Studio**: Generates platform-tailored captions and hashtags from a single brief while filtering out restricted hashtags from the Brand Profile.
- **AI Transform & Translation**: Improves clarity, generates hook alternatives, or translates existing content into a linked draft (`sourceContentId`).
- **4-Post Campaign Generator**: Expands one brief into a 4-day campaign (Announcement, Deep Dive, Social Proof, Call to Action) with auto-generated UTM links.
- **Blog Outline, Article & SEO Check**: Generates structured outlines, 900–1400 word semantic HTML articles, and live SEO/readability checks with AI suggestions.
- **Best Time to Post**: Recommends optimal UTC posting windows from historical `PublishTarget` data (once 20+ posts are published) or industry defaults.
- **Human-in-the-Loop**: All AI outputs are saved as `draft` and must pass human review before publishing.

### 2. Social & Blog Integrations

| Platform | Integration Type | Capabilities |
| :--- | :--- | :--- |
| **LinkedIn** | OAuth 2.0 + OpenID Connect | Real publishing (`w_member_social`), dry-run mode (`LINKEDIN_DRY_RUN`), AES-256-GCM encrypted tokens |
| **DEV.to** | Forem API (`https://dev.to/api`) | Real article publishing via API key, HTML-to-Markdown conversion, draft/live mode (`DEVTO_DRAFT_MODE`), metrics sync |
| **Instagram, Facebook, X, Ghost** | Demo Connectors | Marked with a **Demo** badge for development, testing, and workflow previews |

### 3. Brand Profile Management
- Centralized `BrandProfile` storing brand name, tone of voice, target audience, key products, preferred/avoided hashtags, banned words, sample posts, and languages.
- Automatically injected into AI prompts to keep every generated post and article on-brand.

### 4. Content Approval Workflow
Nothing publishes without approval. Every transition is validated server-side (`server/src/services/workflow.js`) and recorded in `AuditLog`:

```mermaid
flowchart LR
    A[Draft] --> B[In Review]
    B --> C[Approved]
    B -->|Comment Required| D[Rejected -> Draft]
    C --> E[Scheduled]
    E --> F[Published]
    E --> G[Failed / Needs Check]
    G -->|Retry| E
```

- **Pre-submit validation**: Checks platform character and media limits before entering review.
- **Mandatory rejection comments**: Rejecting a submission requires actionable feedback.
- **Edit-after-approval protection**: Editing an `approved` or `scheduled` item automatically increments `version`, resets status to `draft`, clears `approvedVersion`, and cancels pending `PublishTarget`s.

### 5. Automated Scheduling & Fault-Isolated Publishing
- Decoupled background worker (`server/src/worker.js`) ticking every 30 seconds.
- Atomic MongoDB lease locking (`lockedUntil`, `lockedBy`) and stale-lock recovery (`needs_check` if `sentAt` was already recorded).
- **Platform-level isolation**: A `429` rate limit, `401` expired token, or transient failure on one platform never blocks publishing to other connected platforms.
- Stores all schedules in **UTC** and renders in the user's configured timezone.

---

## User Roles and Permissions

Enforced on both client and server via `shared/permissions.js`:

| Feature | Admin (`/app/admin`) | Manager (`/app/manager`) | Creator (`/app/creator`) |
| :--- | :---: | :---: | :---: |
| Manage team & roles | Yes | No | No |
| View AI usage & cost dashboard | Yes | No | No |
| Connect / disconnect integrations | Yes | Connect only | No |
| Edit brand profile | Yes | Yes | No |
| Approve / reject / schedule content | Yes | Yes | No |
| Create & edit drafts | Yes | Yes | Own content only |
| Submit content for review | Yes | Yes | Own content only |
| Calendar | Full access | Full access | View-only |

---

## Technology Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React 18, Vite, Tailwind CSS, React Router, TanStack React Query, TipTap |
| **Backend** | Node.js, Express.js, Zod, Helmet, CORS, `express-rate-limit`, Multer, Luxon |
| **Database** | MongoDB Atlas + Mongoose |
| **Auth & Security** | JWT (`httpOnly` cookies + Bearer fallback), Double-Submit CSRF, AES-256-GCM token encryption, HMAC-SHA256 OAuth state |
| **AI Providers** | Google Gemini (`@google/genai`), Grok (`x.ai`), deterministic mock fallback |
| **Testing** | Vitest, Supertest, `mongodb-memory-server` |
| **Deployment** | Vercel (Client) + Render (API Server & Worker) |

---

## System Architecture

```mermaid
flowchart TD
    U[Admin / Manager / Creator] --> FE[React + Vite Frontend on Vercel]
    FE --> API[Express REST API on Render]

    API --> AUTH[Auth, CSRF & Shared RBAC]
    API --> WF[Approval Workflow Engine]
    API --> AI[AI Service - Gemini / Grok / Mock]
    API --> CM[Connector Manager]

    AUTH --> DB[(MongoDB Atlas)]
    WF --> DB
    AI --> DB
    CM --> DB

    DB --> WK[Background Worker - 30s Tick]
    WK --> PC[Platform Connectors]
    PC --> LI[LinkedIn API]
    PC --> DEV[DEV.to Forem API]
    PC --> MOCK[Demo Social / CMS Connectors]
    WK --> DB
```

---

## Project Structure

```text
jacquard/
├── client/                     # React + Vite frontend (deployed on Vercel)
│   ├── src/
│   │   ├── components/         # Layout, Studio, Blog TipTap, Calendar, UI primitives
│   │   ├── context/            # AuthContext
│   │   ├── lib/                # apiFetch / VITE_API_URL client, platform limits
│   │   └── pages/              # Role workspaces, Studio, Blog, Approvals, Analytics, etc.
│   ├── vercel.json             # SPA rewrite for React Router
│   └── package.json
├── server/                     # Express API & background worker (deployed on Render)
│   ├── src/
│   │   ├── ai/                 # aiService, aiHelpers, imageService
│   │   ├── config/             # Zod-validated env loader
│   │   ├── connectors/         # LinkedIn, DEV.to, Mock, AES-256-GCM crypto
│   │   ├── middleware/         # JWT/Bearer auth, RBAC, CSRF, error handler
│   │   ├── models/             # Mongoose schemas
│   │   ├── routes/             # REST endpoints
│   │   ├── services/           # workflow, publisher, metricsSync, weeklyReport, brandService
│   │   ├── app.js              # Express app factory
│   │   ├── index.js            # HTTP server entrypoint
│   │   └── worker.js           # Scheduled publishing & metrics worker
│   └── tests/                  # Vitest + Supertest integration suite
├── shared/
│   └── permissions.js          # Shared RBAC matrix
├── docs/
│   ├── API.md                  # REST API reference
│   ├── DESIGN_NOTES.md         # Architecture, DB design & trade-offs
│   └── DECISIONS.md            # Key project decisions
└── README.md
```

---

## Local Installation & Setup

### Prerequisites
- Node.js 18+ and npm
- MongoDB Atlas (or local MongoDB)
- Optional: Google Gemini API key, LinkedIn Developer App, DEV.to API key

### 1. Install Dependencies
```bash
cd server && npm install
cd ../client && npm install
```

### 2. Configure Environment Variables

**`server/.env`**:
```env
PORT=5000
CLIENT_URL=http://localhost:5173
NODE_ENV=development
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_secure_jwt_secret_min_16_chars
TOKEN_ENC_KEY=your_token_encryption_key

# LinkedIn Integration
LINKEDIN_CLIENT_ID=your_linkedin_client_id
LINKEDIN_CLIENT_SECRET=your_linkedin_client_secret
LINKEDIN_REDIRECT_URI=http://localhost:5000/api/connect/linkedin/callback
LINKEDIN_DRY_RUN=true

# DEV.to Integration
DEVTO_API_KEY=your_devto_api_key
DEVTO_DRAFT_MODE=true

# AI Integration
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-3.5-flash-lite
AI_MOCK=true
```

**`client/.env`** (for pointing to a remote backend; omit or leave empty in local dev to use Vite's `/api` proxy):
```env
VITE_API_URL=https://jacquard-ai.onrender.com
```

### 3. Run Locally
```bash
# Terminal 1 — API server
cd server && npm run dev

# Terminal 2 — Background publishing worker
cd server && npm run worker

# Terminal 3 — Frontend
cd client && npm run dev
```

### 4. Run Tests
```bash
cd server && npm test
```

---

## Platform Integration Setup

### LinkedIn Integration
1. Create an app in the [LinkedIn Developer Portal](https://www.linkedin.com/developers/apps) and verify your Company Page.
2. Request **Share on LinkedIn** and **Sign In with LinkedIn using OpenID Connect**.
3. Add `LINKEDIN_REDIRECT_URI` (e.g., `http://localhost:5000/api/connect/linkedin/callback` or `https://jacquard-ai.onrender.com/api/connect/linkedin/callback`).
4. Required scopes: `openid profile email w_member_social`.
5. Keep `LINKEDIN_DRY_RUN=true` to validate posts without publishing live.

### DEV.to Integration
1. Go to **DEV.to → Settings → Extensions → DEV Community API Keys** and generate an API key.
2. Connect DEV.to from the **Integrations** page in Jacquard AI (or set `DEVTO_API_KEY` in `server/.env`).
3. Articles authored in the TipTap **Blog Manager** are automatically converted from HTML to Markdown (`htmlToMarkdown`) and published via the Forem API (`https://dev.to/api`).
4. Keep `DEVTO_DRAFT_MODE=true` to publish as DEV.to drafts (`published: false`) for safe testing before switching to live publishing.

---

## Documentation
- [API Documentation](docs/API.md)
- [Architecture & Design Notes](docs/DESIGN_NOTES.md)
- [Architecture Decisions](docs/DECISIONS.md)

## Author

**Ratheesh Kumar** — Full Stack Developer  
GitHub: [ratheesh-kmr](https://github.com/ratheesh-kmr)
