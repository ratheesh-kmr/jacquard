import { BrandProfile } from '../models/BrandProfile.js';
import { Content } from '../models/Content.js';
import { PublishTarget } from '../models/PublishTarget.js';
import { AuditLog } from '../models/AuditLog.js';
import { Notification } from '../models/Notification.js';
import { MetricSnapshot } from '../models/MetricSnapshot.js';
import { AIUsage } from '../models/AIUsage.js';
import { Comment } from '../models/Comment.js';
import { AbTest } from '../models/AbTest.js';
import { computeContentHash } from '../services/workflow.js';
import { seedRoleUsers } from './seedRoles.js';
import { ensureDemoSocialAccounts } from './seedSocialAccounts.js';

export async function seedMockData() {
  const users = await seedRoleUsers();
  const admin = users.find((u) => u.role === 'admin') || users[0];
  const manager = users.find((u) => u.role === 'manager') || users[0];
  const creator = users.find((u) => u.role === 'creator') || users[0];

  const accounts = await ensureDemoSocialAccounts();
  const byPlatform = Object.fromEntries(accounts.map((a) => [a.platform, a]));

  if ((await BrandProfile.countDocuments()) === 0) {
    await BrandProfile.create({
      name: 'Jacquard.Ai',
      tone: 'Insightful, clear, builder-focused, and human',
      audience: 'Content teams, developer advocates, and growth marketers',
      products: ['Jacquard Studio', 'Campaign Repackager', 'Approval & Publishing Engine'],
      preferredHashtags: ['#ContentOps', '#AIWorkflows', '#CreatorEconomy', '#BuildInPublic'],
      avoidHashtags: ['#spam', '#clickbait', '#follow4follow'],
    });
  }

  if ((await Content.countDocuments()) === 0) {
    const now = new Date();
    const inTwoHours = new Date(now.getTime() + 2 * 60 * 60 * 1000);
    const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);

    const blog = new Content({
      type: 'article',
      title: 'How Editorial Teams Ship 3x Faster Without Losing Brand Voice',
      slug: 'editorial-teams-ship-faster-brand-voice',
      body: 'Modern content teams juggle multiple channels, strict brand guidelines, and tight launch windows. By combining AI-assisted drafting with structured human review, teams eliminate bottlenecks while keeping every post on-brand.',
      status: 'published',
      version: 2,
      approvedVersion: 2,
      createdBy: creator._id,
    });
    blog.approvedHash = computeContentHash(blog);
    await blog.save();

    const blog2 = new Content({
      type: 'article',
      title: '2026 Sustainability & AI Content Operations Report',
      slug: '2026-sustainability-ai-content-ops-report',
      body: 'A comprehensive look at how distributed marketing teams localize campaigns into ES, DE, and FR while maintaining a 96% brand-tone match.',
      status: 'in_review',
      version: 1,
      createdBy: creator._id,
    });
    await blog2.save();

    const blog3 = new Content({
      type: 'article',
      title: 'Designing Zero-Leak Approval Guardrails for Social',
      slug: 'designing-zero-leak-approval-guardrails',
      body: 'How cryptographic content hashing at approval time guarantees that no unreviewed edit ever reaches production.',
      status: 'draft',
      version: 1,
      createdBy: creator._id,
    });
    await blog3.save();

    const publishedPost = new Content({
      type: 'post',
      title: 'Launch Teaser: Editorial Workflows',
      body: 'Shipping across X, LinkedIn, and Instagram shouldn’t mean copy-pasting at midnight. See how structured approvals + isolated publishing keep every channel moving. #ContentOps #AIWorkflows',
      status: 'published',
      version: 1,
      approvedVersion: 1,
      createdBy: creator._id,
      linkedArticleId: blog._id,
    });
    publishedPost.approvedHash = computeContentHash(publishedPost);
    await publishedPost.save();

    const partialPost = new Content({
      type: 'post',
      title: 'Stat Highlight: 3x Faster Shipping',
      body: 'Teams using gated approvals and automated repackaging ship 3x faster with zero unapproved edits. #CreatorEconomy',
      status: 'partially_published',
      version: 1,
      approvedVersion: 1,
      createdBy: creator._id,
      linkedArticleId: blog._id,
    });
    partialPost.approvedHash = computeContentHash(partialPost);
    await partialPost.save();

    const scheduledPost = new Content({
      type: 'post',
      title: 'Deep Dive Thread: Approval Hashing',
      body: 'Why we hash content at approval time: any edit after sign-off automatically resets status to Draft for re-review. #BuildInPublic',
      status: 'scheduled',
      version: 1,
      approvedVersion: 1,
      createdBy: creator._id,
      linkedArticleId: blog._id,
    });
    scheduledPost.approvedHash = computeContentHash(scheduledPost);
    await scheduledPost.save();

    const inReviewPost = await Content.create({
      type: 'post',
      title: 'Customer Spotlight: Studio Workflow',
      body: 'Drafting in brand tone, checking readability, and scheduling in local timezones—all in one place. #ContentOps',
      status: 'in_review',
      version: 1,
      createdBy: creator._id,
    });

    const draftPost = await Content.create({
      type: 'post',
      title: 'Q1 Roadmap Preview',
      body: 'Sneak peek at our upcoming analytics and comment-reply suggestions. #AIWorkflows',
      status: 'draft',
      version: 1,
      createdBy: creator._id,
    });

    const failedPost = new Content({
      type: 'post',
      title: 'Instagram Carousel: Workflow Diagram',
      body: 'Swipe through our 5-stage content state machine from Draft to Published. #ContentOps',
      status: 'failed',
      version: 1,
      approvedVersion: 1,
      createdBy: creator._id,
    });
    failedPost.approvedHash = computeContentHash(failedPost);
    await failedPost.save();

    const targets = [];
    if (byPlatform.devto) {
      targets.push({
        contentId: blog._id,
        accountId: byPlatform.devto._id,
        platform: 'devto',
        text: blog.body,
        status: 'published',
        scheduledAt: yesterday,
        sentAt: yesterday,
        externalId: 'devto_mock_1001',
      });
    }
    if (byPlatform.x && byPlatform.linkedin) {
      targets.push(
        {
          contentId: publishedPost._id,
          accountId: byPlatform.x._id,
          platform: 'x',
          text: publishedPost.body,
          status: 'published',
          scheduledAt: yesterday,
          sentAt: yesterday,
          externalId: 'x_mock_2001',
        },
        {
          contentId: publishedPost._id,
          accountId: byPlatform.linkedin._id,
          platform: 'linkedin',
          text: publishedPost.body,
          status: 'published',
          scheduledAt: yesterday,
          sentAt: yesterday,
          externalId: 'li_mock_2002',
        },
        {
          contentId: partialPost._id,
          accountId: byPlatform.x._id,
          platform: 'x',
          text: partialPost.body,
          status: 'published',
          scheduledAt: yesterday,
          sentAt: yesterday,
          externalId: 'x_mock_3001',
        }
      );
    }
    if (byPlatform.instagram) {
      targets.push(
        {
          contentId: partialPost._id,
          accountId: byPlatform.instagram._id,
          platform: 'instagram',
          text: partialPost.body,
          status: 'failed',
          scheduledAt: yesterday,
          lastError: 'Instagram requires at least 1 media item',
        },
        {
          contentId: failedPost._id,
          accountId: byPlatform.instagram._id,
          platform: 'instagram',
          text: failedPost.body,
          status: 'failed',
          scheduledAt: yesterday,
          lastError: 'Token expired; reconnect required',
        }
      );
    }
    if (byPlatform.linkedin) {
      targets.push({
        contentId: scheduledPost._id,
        accountId: byPlatform.linkedin._id,
        platform: 'linkedin',
        text: scheduledPost.body,
        status: 'scheduled',
        scheduledAt: inTwoHours,
        timezone: 'America/New_York',
      });
    }
    if (byPlatform.x) {
      targets.push(
        {
          contentId: inReviewPost._id,
          accountId: byPlatform.x._id,
          platform: 'x',
          text: inReviewPost.body,
          status: 'pending',
          scheduledAt: tomorrow,
        },
        {
          contentId: draftPost._id,
          accountId: byPlatform.x._id,
          platform: 'x',
          text: draftPost.body,
          status: 'pending',
        }
      );
    }
    if (targets.length > 0) {
      await PublishTarget.insertMany(targets);
    }

    if ((await AuditLog.countDocuments()) === 0) {
      await AuditLog.insertMany([
        {
          entityType: 'content',
          entityId: blog._id,
          action: 'approved',
          actorId: manager._id,
          actorName: manager.name,
          actorRole: manager.role,
          fromStatus: 'in_review',
          toStatus: 'approved',
          comment: 'Great structure and SEO.',
        },
        {
          entityType: 'content',
          entityId: inReviewPost._id,
          action: 'submitted_for_review',
          actorId: creator._id,
          actorName: creator.name,
          actorRole: creator.role,
          fromStatus: 'draft',
          toStatus: 'in_review',
          comment: 'Ready for manager review.',
        },
      ]);
    }

    if ((await Notification.countDocuments()) === 0) {
      await Notification.insertMany([
        {
          userId: manager._id,
          type: 'review_requested',
          title: 'Review requested',
          message: `${creator.name} submitted "${inReviewPost.title}" for review.`,
          contentId: inReviewPost._id,
        },
        {
          userId: creator._id,
          type: 'approved',
          title: 'Content approved',
          message: `${manager.name} approved "${blog.title}".`,
          contentId: blog._id,
        },
        {
          userId: admin._id,
          type: 'account_reconnect',
          title: 'Reconnect instagram',
          message: 'Jacquard Studio (instagram) token expired. Please reconnect in Integrations.',
          link: '/integrations',
        },
      ]);
    }

    if ((await MetricSnapshot.countDocuments()) === 0) {
      await MetricSnapshot.insertMany([
        {
          contentId: publishedPost._id,
          platform: 'x',
          externalId: 'x_mock_2001',
          likes: 142,
          comments: 18,
          shares: 34,
          reach: 4820,
          isSimulated: true,
        },
        {
          contentId: publishedPost._id,
          platform: 'linkedin',
          externalId: 'li_mock_2002',
          likes: 215,
          comments: 29,
          shares: 41,
          reach: 7340,
          isSimulated: true,
        },
        {
          contentId: partialPost._id,
          platform: 'x',
          externalId: 'x_mock_3001',
          likes: 89,
          comments: 12,
          shares: 19,
          reach: 3120,
          isSimulated: true,
        },
        {
          contentId: blog._id,
          platform: 'devto',
          externalId: 'devto_mock_1001',
          likes: 310,
          comments: 44,
          shares: 62,
          reach: 12450,
          isSimulated: true,
        },
      ]);
    }

    if ((await AIUsage.countDocuments()) === 0) {
      await AIUsage.insertMany([
        {
          userId: creator._id,
          feature: 'generate_blog',
          model: 'gemini-2.5-flash',
          promptTokens: 420,
          completionTokens: 980,
          totalTokens: 1400,
          estimatedCostUsd: 0.0014,
        },
        {
          userId: creator._id,
          feature: 'repackage_campaign',
          model: 'gemini-2.5-flash',
          promptTokens: 610,
          completionTokens: 540,
          totalTokens: 1150,
          estimatedCostUsd: 0.0011,
        },
        {
          userId: creator._id,
          feature: 'seo_suggestions',
          model: 'gemini-2.5-flash',
          promptTokens: 320,
          completionTokens: 280,
          totalTokens: 600,
          estimatedCostUsd: 0.0006,
        },
        {
          userId: manager._id,
          feature: 'translate_content',
          model: 'gemini-2.5-flash',
          promptTokens: 480,
          completionTokens: 510,
          totalTokens: 990,
          estimatedCostUsd: 0.001,
        },
        {
          userId: creator._id,
          feature: 'generate_post',
          model: 'gemini-2.5-flash',
          promptTokens: 210,
          completionTokens: 190,
          totalTokens: 400,
          estimatedCostUsd: 0.0004,
        },
      ]);
    }

    if ((await Comment.countDocuments()) === 0) {
      await Comment.insertMany([
        {
          contentId: publishedPost._id,
          platform: 'linkedin',
          authorName: 'Maya Lin',
          body: 'Love the approval-hash idea—prevents accidental unreviewed edits!',
          sentiment: 'positive',
        },
        {
          contentId: publishedPost._id,
          platform: 'x',
          authorName: '@dev_alex',
          body: 'Does this support staggered campaign scheduling?',
          sentiment: 'neutral',
        },
      ]);
    }

    if ((await AbTest.countDocuments()) === 0) {
      await AbTest.create({
        contentId: publishedPost._id,
        name: 'Hook Variant Test',
        variantA: 'Shipping across X, LinkedIn, and Instagram shouldn’t mean copy-pasting at midnight.',
        variantB: '3x faster content shipping with zero unapproved edits.',
        winner: 'A',
        status: 'completed',
      });
    }
  }
}
