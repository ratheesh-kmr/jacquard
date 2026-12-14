import mongoose from 'mongoose';

const commentSchema = new mongoose.Schema(
  {
    targetId: { type: mongoose.Schema.Types.ObjectId, ref: 'PublishTarget', required: true, index: true },
    contentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Content', required: true, index: true },
    platform: {
      type: String,
      enum: ['x', 'linkedin', 'instagram', 'facebook', 'devto', 'ghost'],
      required: true,
    },
    externalCommentId: { type: String, required: true },
    authorName: { type: String, default: 'Anonymous' },
    text: { type: String, required: true },
    publishedAt: { type: Date, default: Date.now },
    suggestedReply: { type: String, default: '' },
    status: {
      type: String,
      enum: ['pending', 'approved', 'sent', 'rejected'],
      default: 'pending',
      index: true,
    },
    approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    sentAt: { type: Date, default: null },
    canReplyViaApi: { type: Boolean, default: true },
  },
  { timestamps: true }
);

commentSchema.index({ targetId: 1, externalCommentId: 1 }, { unique: true });

export const Comment = mongoose.model('Comment', commentSchema);
