import { DateTime } from 'luxon';

const ACCOUNTS = {
  instagram: { _id: 'acc-ig', platform: 'instagram', name: 'Jacquard Studio', handle: '@jacquard.ai', status: 'active' },
  linkedin: { _id: 'acc-li', platform: 'linkedin', name: 'Jacquard.Ai Official', handle: 'company/jacquard-ai', status: 'active' },
  facebook: { _id: 'acc-fb', platform: 'facebook', name: 'Jacquard Community', handle: 'fb.com/jacquardai', status: 'active' },
  x: { _id: 'acc-x', platform: 'x', name: 'Jacquard HQ', handle: '@jacquard_hq', status: 'active' },
  devto: { _id: 'acc-dev', platform: 'devto', name: 'Jacquard Engineering', handle: 'dev.to/jacquard', status: 'active' },
};

const AUTHORS = ['Maya Lin', 'Alex Rivera', 'Priya Nair', 'Jordan Vance'];

/**
 * Distinct editorial & campaign templates for Month 1 (current month)
 * vs Month 2 (next month), so navigating between months shows completely
 * different schedules, themes, copy, platforms, and timings.
 */
const MONTH_ONE_TEMPLATES = [
  {
    platform: 'linkedin',
    type: 'social',
    hour: 9,
    minute: 30,
    campaign: 'Q4 Product Launch',
    title: 'Introducing Multi-Workspace Approval Flows',
    body: 'Teams no longer need to juggle spreadsheets and DMs before hitting publish. With Jacquard role-based workspaces, Creators draft, Managers review, and Admins ship with confidence across every channel.',
    tags: ['#ProductLaunch', '#ContentOps', '#B2BSaaS'],
  },
  {
    platform: 'instagram',
    type: 'social',
    hour: 12,
    minute: 15,
    campaign: 'Behind the Loom',
    title: 'Carousel: 5 Habits of High-Velocity Content Teams',
    body: 'Swipe through how modern brand teams cut review cycles in half without sacrificing editorial voice. Slide 3 breaks down our UTC-to-local scheduling guardrails.',
    tags: ['#CreatorEconomy', '#SocialStrategy', '#DesignSystems'],
  },
  {
    platform: 'x',
    type: 'social',
    hour: 15,
    minute: 0,
    campaign: 'Founder Notes',
    title: 'Thread: Why One Failed Platform Should Never Block Others',
    body: '1/ Ever had an Instagram token expire and stall your entire LinkedIn & blog launch? We isolated every publish target into independent workers so one failure never cascades.',
    tags: ['#BuildInPublic', '#Engineering', '#Reliability'],
  },
  {
    platform: 'devto',
    type: 'article',
    hour: 10,
    minute: 0,
    campaign: 'Engineering Deep Dive',
    title: 'Designing Idempotent Social Publishing Queues with Luxon & UTC',
    body: 'Scheduling across 24 timezones is deceptively hard. In this deep dive, we walk through storing canonical UTC timestamps, handling DST transitions, and preventing duplicate posts during worker retries.',
    tags: ['#architecture', '#nodejs', '#distributed'],
  },
  {
    platform: 'facebook',
    type: 'social',
    hour: 17,
    minute: 45,
    campaign: 'Customer Spotlight',
    title: 'How Atelier North Scaled From 4 to 28 Weekly Posts',
    body: 'Read how Atelier North unified their regional brand managers onto a single editorial calendar and eliminated missed holiday deadlines.',
    tags: ['#CaseStudy', '#AgencyLife', '#Marketing'],
  },
  {
    platform: 'linkedin',
    type: 'article',
    hour: 11,
    minute: 0,
    campaign: 'Editorial Playbook',
    title: 'The 2026 Governance Checklist for Brand Social Accounts',
    body: 'OAuth token hygiene, role separation between drafters and approvers, and audit trails that keep compliance teams happy.',
    tags: ['#Governance', '#SocialMedia', '#Enterprise'],
  },
  {
    platform: 'instagram',
    type: 'social',
    hour: 18,
    minute: 30,
    campaign: 'Year-End Wrap',
    title: 'Reel: 60 Seconds Inside Our Editorial Calendar Redesign',
    body: 'Glassmorphic surfaces, drag-and-drop rescheduling, and instant platform previews. Watch the before-and-after transformation.',
    tags: ['#UIDesign', '#ProductDesign', '#JacquardAI'],
  },
  {
    platform: 'x',
    type: 'social',
    hour: 13,
    minute: 20,
    campaign: 'Quick Tip',
    title: 'Pro Tip: Batch Your Tuesday Threads on Monday Morning',
    body: 'Use the Weekly view to spot afternoon gaps and drag approved drafts straight into peak engagement windows.',
    tags: ['#ContentTips', '#Workflow'],
  },
  {
    platform: 'devto',
    type: 'article',
    hour: 16,
    minute: 0,
    campaign: 'Engineering Deep Dive',
    title: 'Encrypting Third-Party OAuth Tokens at Rest in MongoDB',
    body: 'A practical guide to AES-256-GCM envelope encryption, key rotation, and zero-leakage logging for multi-platform integrations.',
    tags: ['#security', '#mongodb', '#oauth'],
  },
  {
    platform: 'facebook',
    type: 'social',
    hour: 14,
    minute: 10,
    campaign: 'Community Poll',
    title: 'Which Channel Drives Your Highest Organic Engagement?',
    body: 'We analyzed 40,000 scheduled posts from this quarter. Drop your top performer in the comments before we publish the full benchmark report!',
    tags: ['#Analytics', '#Community'],
  },
];

const MONTH_TWO_TEMPLATES = [
  {
    platform: 'linkedin',
    type: 'social',
    hour: 8,
    minute: 45,
    campaign: 'Q1 Roadmap Reveal',
    title: 'Q1 Roadmap: AI Tone Calibration & A/B Headline Testing',
    body: 'Kicking off the new month with a look at what is shipping next: automated A/B variant tracking, brand-voice guardrails, and live analytics sync across all 5 channels.',
    tags: ['#Roadmap', '#AIWorkflow', '#ProductUpdate'],
  },
  {
    platform: 'devto',
    type: 'article',
    hour: 10,
    minute: 30,
    campaign: 'Winter Tech Series',
    title: 'Building Real-Time Content Approval Pipelines in React 18',
    body: 'How we structured optimistic mutations, role guards, and clean state transitions (draft -> in_review -> approved -> scheduled) without race conditions.',
    tags: ['#react', '#frontend', '#typescript'],
  },
  {
    platform: 'instagram',
    type: 'social',
    hour: 13,
    minute: 0,
    campaign: 'Creator Playbook',
    title: 'Infographic: Optimal Posting Cadence for B2B vs D2C',
    body: 'Save this cheat sheet for your Q1 planning sprint. Breaking down frequency, best-performing formats, and cross-posting rules.',
    tags: ['#Q1Planning', '#SocialCalendar', '#CreatorTools'],
  },
  {
    platform: 'x',
    type: 'social',
    hour: 11,
    minute: 15,
    campaign: 'Winter Webinar',
    title: 'Live AMA Tomorrow: Scaling Multi-Brand Editorial Ops',
    body: 'Join Maya & Alex at 11 AM EST as they walk through live calendar triage, handling last-minute crisis pauses, and recovering failed publishes.',
    tags: ['#AMA', '#Webinar', '#ContentStrategy'],
  },
  {
    platform: 'facebook',
    type: 'social',
    hour: 16,
    minute: 30,
    campaign: 'Partner Showcase',
    title: 'Partner Spotlight: Verdant Labs Cuts Publishing Errors by 94%',
    body: 'Switching from manual copy-paste to Jacquard automated queues saved Verdant Labs 14 hours every single week.',
    tags: ['#CustomerStory', '#Productivity', '#Automation'],
  },
  {
    platform: 'linkedin',
    type: 'article',
    hour: 9,
    minute: 0,
    campaign: 'Benchmark Report',
    title: 'State of Multi-Channel Publishing: Q1 Benchmark Report',
    body: 'Original data from 120+ editorial teams on approval turnaround times, optimal scheduling lead time, and cross-platform reach.',
    tags: ['#Benchmark', '#Research', '#MarketingOps'],
  },
  {
    platform: 'x',
    type: 'social',
    hour: 17,
    minute: 0,
    campaign: 'Feature Drop',
    title: 'New: Instant Retry With Exponential Backoff for Rate Limits',
    body: 'Hit a transient 429 from X or Instagram? Our scheduler now surfaces exact error diagnostics and lets managers requeue with one click.',
    tags: ['#Changelog', '#DevEx', '#SaaS'],
  },
  {
    platform: 'instagram',
    type: 'social',
    hour: 19,
    minute: 15,
    campaign: 'Studio Sessions',
    title: 'Story Set: A Day in the Life of a Managing Editor',
    body: 'From morning approval queues to afternoon analytics reviews—see how our team structures a calm, predictable publishing week.',
    tags: ['#Editorial', '#BehindTheScenes', '#WorkLife'],
  },
  {
    platform: 'devto',
    type: 'article',
    hour: 14,
    minute: 45,
    campaign: 'Winter Tech Series',
    title: 'Why We Chose TipTap for Rich Multi-Platform Content Authoring',
    body: 'Lessons learned building a unified editor that outputs clean LinkedIn prose, X threads, and Markdown-ready DEV.to articles from a single draft.',
    tags: ['#tiptap', '#webdev', '#editors'],
  },
  {
    platform: 'facebook',
    type: 'social',
    hour: 12,
    minute: 0,
    campaign: 'Template Drop',
    title: 'Free Download: 30-Day Product Launch Calendar Template',
    body: 'Pre-built cadence for teaser posts, launch-day announcements, technical blog posts, and week-two customer roundups.',
    tags: ['#Templates', '#ProductMarketing', '#Launch'],
  },
];

const SAMPLE_ERRORS = [
  'Instagram Graph API returned 429 (Rate limit exceeded). Requeue after cooldown.',
  'LinkedIn OAuth access token expired. Reconnect account or retry with refreshed token.',
  'DEV.to webhook timeout after 15,000ms while uploading cover metadata.',
];

/**
 * Generates deterministic, full schedules spanning at least 2 full months
 * (plus trailing/leading days of adjacent months so calendar grids are rich).
 */
export function buildMockCalendarTargets(timezone = 'UTC') {
  const now = DateTime.now().setZone(timezone);
  const startMonth = now.startOf('month').minus({ days: 7 });
  const endMonth = now.plus({ months: 1 }).endOf('month').plus({ days: 7 });

  const targets = [];
  let cursor = startMonth;
  let seq = 1;

  while (cursor <= endMonth) {
    const isCurrentOrPrevMonth =
      cursor.year < now.plus({ months: 1 }).year ||
      (cursor.year === now.plus({ months: 1 }).year && cursor.month < now.plus({ months: 1 }).month);

    const templates = isCurrentOrPrevMonth ? MONTH_ONE_TEMPLATES : MONTH_TWO_TEMPLATES;
    const dayOfWeek = cursor.weekday; // 1 = Mon ... 7 = Sun
    const dayOfMonth = cursor.day;

    // Vary density across days so Month, Week, and Day views feel realistic and full:
    // Weekdays: 2-3 posts; Saturdays: 1-2 posts; Sundays: 1 post (or occasional rest day every 3rd Sunday)
    let countForDay = 2;
    if (dayOfWeek === 2 || dayOfWeek === 4) countForDay = 3; // Tue & Thu peak days
    if (dayOfWeek === 6) countForDay = dayOfMonth % 2 === 0 ? 2 : 1;
    if (dayOfWeek === 7) countForDay = dayOfMonth % 3 === 0 ? 0 : 1;

    for (let slot = 0; slot < countForDay; slot += 1) {
      // Pick distinct templates per slot & month offset so Month 1 and Month 2 never repeat the same sequence
      const templateIdx = (dayOfMonth * 3 + slot * 4 + (isCurrentOrPrevMonth ? 0 : 2)) % templates.length;
      const tpl = templates[templateIdx];

      // Stagger hours if multiple slots happen to pick templates with close hours
      const scheduledLocal = cursor.set({
        hour: (tpl.hour + slot * 2) % 22 + (tpl.hour + slot * 2 < 7 ? 7 : 0),
        minute: tpl.minute,
        second: 0,
        millisecond: 0,
      });

      const isPast = scheduledLocal.toMillis() < now.toMillis();
      let status = 'scheduled';
      let lastError = null;

      if (isPast) {
        if (seq % 11 === 0) {
          status = 'failed';
          lastError = SAMPLE_ERRORS[seq % SAMPLE_ERRORS.length];
        } else {
          status = 'published';
        }
      } else {
        if (seq % 9 === 0) {
          status = 'in_review';
        } else if (seq % 7 === 0) {
          status = 'approved';
        } else if (seq % 17 === 0) {
          status = 'failed';
          lastError = SAMPLE_ERRORS[seq % SAMPLE_ERRORS.length];
        } else {
          status = 'scheduled';
        }
      }

      const author = AUTHORS[seq % AUTHORS.length];
      const approver = AUTHORS[(seq + 1) % AUTHORS.length];
      const contentId = `mock-content-${seq}`;

      targets.push({
        _id: `mock-target-${seq}`,
        platform: tpl.platform,
        status,
        scheduledAt: scheduledLocal.toUTC().toISO(),
        timezone,
        lastError,
        campaign: tpl.campaign,
        tags: tpl.tags,
        author,
        approver: status === 'in_review' ? null : approver,
        accountId: ACCOUNTS[tpl.platform],
        contentId: {
          _id: contentId,
          title: tpl.title,
          body: tpl.body,
          type: tpl.type,
          status: status === 'published' ? 'published' : status === 'in_review' ? 'in_review' : 'scheduled',
          version: (seq % 3) + 1,
        },
      });

      seq += 1;
    }

    cursor = cursor.plus({ days: 1 });
  }

  return targets;
}
