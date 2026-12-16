# Jacquard AI

### AI-Powered Social Media & Content Automation Platform

**Live App:** [https://jacquard-ruby.vercel.app/](https://jacquard-ruby.vercel.app/)  
**API Server:** [https://jacquard-ai.onrender.com](https://jacquard-ai.onrender.com)

Jacquard AI is an intelligent, centralized marketing automation platform designed to streamline content creation, social media management, blog publishing, approval workflows, and performance analytics.

Built using the MERN stack, Jacquard AI enables marketing teams to manage their entire content lifecycle from a single workspace. By combining artificial intelligence with automated publishing and collaborative workflows, the platform aims to reduce manual effort and improve marketing productivity.

---

## Project Overview

Managing multiple social media platforms, creating engaging content, maintaining brand consistency, and tracking campaign performance can be time-consuming.

Jacquard AI addresses these challenges by providing a unified platform where marketing teams can:

- Connect and manage multiple social media accounts.
- Generate marketing content using artificial intelligence.
- Create, edit, and manage blog articles.
- Maintain consistent brand identity across platforms.
- Collaborate through structured approval workflows.
- Schedule and automatically publish content.
- Monitor engagement and campaign performance.

## Core Features

### 1. AI-Powered Content Generation

- Generate social media captions and blog articles.
- Generate platform-specific content variations.
- Suggest relevant hashtags and keywords.
- Rewrite, summarize, and improve existing content.
- Generate content based on brand tone and target audience.
- Provide SEO and readability recommendations.
- Save AI-generated content as drafts for human review.

### 2. Social Media Integration

Connect and manage social media accounts through a unified dashboard.

Supported integration targets:

| Platform | Integration |
|---|---|
| LinkedIn | OAuth 2.0 and real publishing |
| Instagram | Connector architecture |
| Facebook | Connector architecture |
| Twitter / X | Connector architecture |
| WordPress | CMS publishing integration |
| Ghost | Extensible CMS connector |

Additional platforms can use mock connectors during development until real API access is configured.

### 3. Brand Profile Management

Create and maintain brand-specific configurations:

- Brand name and description.
- Tone of voice.
- Target audience.
- Products and services.
- Preferred and restricted hashtags.
- Content guidelines.
- Marketing objectives.

AI-generated content uses these configurations to maintain brand consistency.

### 4. Intelligent Content Composer

- Rich content composition interface.
- Text and media attachments.
- Platform-specific content previews.
- Character limit validation.
- Hashtag suggestions.
- Draft management.
- Multi-platform content customization.

### 5. Content Approval Workflow

Jacquard AI provides a structured approval system that ensures content is reviewed before publishing.

**Content lifecycle:**

```mermaid
flowchart LR
    A[Draft] --> B[In Review]
    B --> C[Approved]
    B --> D[Changes Requested]
    D --> A
    C --> E[Scheduled]
    E --> F[Published]
    E --> G[Failed]
    G --> H[Retry]
    H --> E
```

Marketing managers can review, approve, reject, and provide feedback on submitted content.

### 6. Automated Scheduling and Publishing

- Schedule posts for specific dates and times.
- Visual content calendar.
- Background publishing worker.
- Multi-platform publishing.
- Independent publishing status for each platform.
- Automatic retry handling for eligible failures.
- Publishing logs and failure notifications.
- UTC-based scheduling with timezone-aware display.

### 7. Blog and CMS Management

- Create and edit blog articles.
- Generate AI-assisted blog content.
- Generate SEO titles and meta descriptions.
- Manage article drafts.
- Review and approve articles.
- Schedule blog publishing.
- Connect external CMS platforms.

### 8. Analytics and Performance Tracking

- Content performance dashboard.
- Engagement metrics.
- Platform-wise performance comparison.
- Publishing success and failure statistics.
- Campaign performance tracking.
- Content activity reports.
- Historical metric snapshots.

Available metrics depend on the permissions and capabilities of each connected platform.

### 9. Campaign Management

- Create and organize marketing campaigns.
- Associate posts and articles with campaigns.
- Track campaign progress.
- Monitor campaign performance.
- Manage campaign timelines and objectives.

### 10. Notifications and Audit Logs

- Content approval notifications.
- Publishing success and failure alerts.
- Social account reconnection alerts.
- User activity tracking.
- Workflow history.
- AI usage monitoring.

## User Roles and Permissions

| Feature | Admin | Marketing Manager | Content Creator |
|---|---|---|---|
| Manage users | Yes | No | No |
| Manage brand profiles | Yes | Yes | No |
| Manage social accounts | Yes | Yes | No |
| Generate AI content | Yes | Yes | Yes |
| Create and edit drafts | Yes | Yes | Yes |
| Submit content for review | Yes | Yes | Yes |
| Approve or reject content | Yes | Yes | No |
| Schedule approved content | Yes | Yes | No |
| Manage campaigns | Yes | Yes | Limited |
| View analytics | Yes | Yes | Limited |
| View system audit logs | Yes | No | No |

All permissions are enforced through backend role-based access control.

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React.js, Vite |
| UI and Styling | Tailwind CSS |
| Routing | React Router |
| Server State Management | TanStack Query |
| Content Calendar | FullCalendar |
| Backend | Node.js, Express.js |
| Database | MongoDB Atlas |
| ODM | Mongoose |
| Authentication | JWT, HTTP-only Cookies |
| Authorization | Role-Based Access Control |
| AI Integration | Google Gemini API |
| Social Authentication | OAuth 2.0, OpenID Connect |
| Background Processing | Node.js Publishing Worker |
| Input Validation | Zod |
| File Uploads | Multer |
| Date and Time Management | Luxon |
| Email Notifications | Nodemailer |
| Version Control | Git, GitHub |

## System Architecture

Jacquard AI follows a modular architecture with separate frontend, backend, AI services, platform connectors, and background publishing components.

```mermaid
flowchart TD
    U[Admin / Manager / Creator] --> FE[React Frontend]
    FE --> API[Express REST API]

    API --> AUTH[Authentication and RBAC]
    API --> CS[Content Management]
    API --> WF[Approval Workflow]
    API --> AI[AI Content Service]
    API --> AN[Analytics Service]
    API --> CM[Connector Manager]

    AI --> GEM[Google Gemini API]

    AUTH --> DB[(MongoDB Atlas)]
    CS --> DB
    WF --> DB
    AN --> DB
    CM --> DB

    DB --> WK[Background Publishing Worker]
    WK --> PC[Platform Connectors]
    PC --> LI[LinkedIn API]
    PC --> SP[Other Social Platforms]
    PC --> CMS[Blog CMS]

    WK --> DB
```

## Application Modules

| Module | Responsibility |
|---|---|
| Authentication | Registration, login and session management |
| User Management | User roles and permissions |
| Brand Management | Brand identity and content guidelines |
| Account Integration | OAuth and connected platform management |
| AI Engine | Content generation and optimization |
| Content Management | Social posts and blog articles |
| Workflow Engine | Review, approval and status transitions |
| Scheduling Engine | Content scheduling and calendar management |
| Publishing Worker | Automated publishing and retry processing |
| Campaign Management | Marketing campaign organization |
| Analytics | Performance tracking and reporting |
| Notifications | Alerts and activity tracking |

## Project Structure

The planned modular project structure is:

```text
jacquard-ai/
├── client/
│   ├── public/
│   ├── src/
│   │   ├── api/
│   │   ├── assets/
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── pages/
│   │   ├── layouts/
│   │   ├── App.jsx
│   │   └── main.jsx
│   └── package.json
│
├── server/
│   ├── src/
│   │   ├── config/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── services/
│   │   ├── connectors/
│   │   ├── ai/
│   │   ├── worker/
│   │   └── utils/
│   ├── tests/
│   ├── .env.example
│   └── package.json
│
├── docs/
│   └── PROGRESS.md
├── AGENTS.md
├── .gitignore
└── README.md
```

## Database Design

| Collection | Purpose |
|---|---|
| users | User accounts and roles |
| brandProfiles | Brand identity and guidelines |
| socialAccounts | Connected accounts and encrypted tokens |
| contents | Social media posts and blog articles |
| publishTargets | Platform-specific publishing jobs and status |
| campaigns | Marketing campaign information |
| metricSnapshots | Historical performance metrics |
| comments | Approval feedback and collaboration |
| aiUsage | AI generation usage records |
| auditLogs | User activities and workflow history |

## Installation and Setup

### Prerequisites

- Node.js
- npm
- Git
- MongoDB Atlas account
- Google Gemini API key
- LinkedIn Developer account
- CMS credentials for real blog publishing

### 1. Clone the Repository

```bash
git clone <repository-url>
cd jacquard-ai
```

### 2. Install Backend Dependencies

```bash
cd server
npm install
```

### 3. Install Frontend Dependencies

```bash
cd ../client
npm install
```

### 4. Configure Environment Variables

Create a `.env` file inside the `server` directory using the project's `.env.example` file.

```env
# Server Configuration
PORT=5000
CLIENT_URL=http://localhost:5173
NODE_ENV=development

# MongoDB
MONGO_URI=your_mongodb_connection_string

# Authentication
JWT_SECRET=your_secure_jwt_secret
TOKEN_ENC_KEY=your_token_encryption_key

# LinkedIn Integration
LINKEDIN_CLIENT_ID=your_linkedin_client_id
LINKEDIN_CLIENT_SECRET=your_linkedin_client_secret
LINKEDIN_REDIRECT_URI=http://localhost:5000/api/connect/linkedin/callback

# AI Integration
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=your_supported_gemini_model
AI_MOCK=true

# Email Configuration
SMTP_USER=your_email
SMTP_PASS=your_email_app_password
```

Use the exact environment variable names and encryption key format required by the backend implementation.

Set `AI_MOCK=false` when the real AI provider is configured and ready.

Never commit the `.env` file or expose API credentials in the frontend.

### 5. Start the Backend

```bash
cd server
npm run dev
```

### 6. Start the Frontend

Open another terminal:

```bash
cd client
npm run dev
```

### 7. Start the Publishing Worker

Run the publishing worker using the command defined in the server's `package.json`.

The worker is responsible for processing scheduled publishing jobs independently of the main API server.

### 8. Access the Application

| Service | URL |
|---|---|
| Frontend | http://localhost:5173 |
| Backend | http://localhost:5000 |
| LinkedIn Callback | http://localhost:5000/api/connect/linkedin/callback |

## LinkedIn Integration Setup

1. Create a LinkedIn Company Page.
2. Create an application in the LinkedIn Developer Portal.
3. Associate and verify the company page.
4. Request access to **Share on LinkedIn**.
5. Request access to **Sign In with LinkedIn using OpenID Connect**.
6. Configure the authorized redirect URL.
7. Add the Client ID and Client Secret to the backend environment variables.

Required OAuth scopes:

```text
openid profile email w_member_social
```

Developer Portal: https://www.linkedin.com/developers/apps

The configured permissions support publishing on behalf of authorized LinkedIn members. Organization-level publishing requires additional permissions.

## Security Features

- JWT-based authentication.
- HTTP-only authentication cookies.
- Password hashing.
- Role-based access control.
- Encrypted social media access tokens.
- OAuth state verification.
- Backend input validation.
- Protected API endpoints.
- Centralized workflow transition validation.
- Environment-based secret management.
- Audit logging.
- Mandatory approval before publishing.

## Key Technical Highlights

### Modular Connector Architecture

Social media and CMS integrations follow a common connector interface, allowing new platforms to be added without modifying the core publishing workflow.

### Independent Publishing Worker

Scheduled publishing operations are handled by a separate background worker, reducing the workload on the main application server.

### Atomic Job Processing

MongoDB-based atomic job claiming prevents multiple workers from simultaneously processing the same publishing job.

### Platform-Level Fault Isolation

A publishing failure on one social media platform does not prevent successful publishing to other connected platforms.

### Brand-Aware AI Generation

AI prompts incorporate brand tone, target audience, marketing objectives, and content restrictions to generate context-aware marketing content.

### Human-in-the-Loop AI

AI-generated content remains in draft status until it passes the appropriate review and approval workflow.

### Centralized Workflow Engine

Content status transitions are validated centrally to prevent unauthorized publishing and invalid workflow states.

## Business Benefits

| Benefit | Business Impact |
|---|---|
| AI content generation | Reduces content creation time |
| Automated publishing | Reduces repetitive manual work |
| Centralized management | Eliminates switching between multiple platforms |
| Brand-aware generation | Maintains consistent brand communication |
| Approval workflows | Improves content quality and accountability |
| Performance analytics | Supports data-driven marketing decisions |
| Campaign management | Improves marketing organization |
| Extensible integrations | Supports future business growth |

## Future Enhancements

- AI-powered image and video generation.
- Intelligent recommendations for optimal posting times.
- Competitor performance analysis.
- Social media sentiment analysis.
- AI-powered marketing strategy recommendations.
- Automated content repurposing.
- Social listening and trend detection.
- Multi-language content generation.
- AI-powered content performance prediction.
- Advanced team collaboration and workspace management.
- Automated marketing performance reports.

## Project Status

Jacquard AI is currently under active development. The project follows a modular implementation roadmap, with integrations and features being implemented and tested incrementally.

## Author

**Ratheesh Kumar**

Full Stack Developer

GitHub: [ratheesh-kmr](https://github.com/ratheesh-kmr)

---

**Jacquard AI — Create smarter. Publish seamlessly. Grow strategically.**