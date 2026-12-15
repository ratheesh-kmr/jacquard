import mongoose from 'mongoose';

const publishTargetSchema = new mongoose.Schema(
  {
    contentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Content', required: true, index: true },
    accountId: { type: mongoose.Schema.Types.ObjectId, ref: 'SocialAccount', required: true },
    platform: {
      type: String,
      enum: ['x', 'linkedin', 'instagram', 'facebook', 'devto', 'ghost'],
      required: true,
    },
    text: { type: String, default: '' },
    status: {
      type: String,
      enum: ['pending', 'scheduled', 'publishing', 'published', 'failed', 'cancelled', 'needs_check'],
      default: 'pending',
      index: true,
    },
    scheduledAt: { type: Date, default: null },
    timezone: { type: String, default: 'UTC' },
    attempts: { type: Number, default: 0 },
    nextAttemptAt: { type: Date, default: null },
    lockedUntil: { type: Date, default: null },
    lockedBy: { type: String, default: null },
    sentAt: { type: Date, default: null },
    externalId: { type: String, default: null },
    externalUrl: { type: String, default: null },
    idempotencyKey: { type: String, default: null },
    lastError: { type: String, default: null },
  },
  { timestamps: true }
);

export const PublishTarget = mongoose.model('PublishTarget', publishTargetSchema);
