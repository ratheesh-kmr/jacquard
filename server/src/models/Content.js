import mongoose from 'mongoose';

const mediaItemSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    filename: { type: String, required: true },
    mimeType: { type: String, required: true },
    size: { type: Number, required: true },
  },
  { _id: false }
);

const contentSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ['post', 'article'], required: true, default: 'post' },
    title: { type: String, trim: true, default: '' },
    body: { type: String, required: true, default: '' },
    media: { type: [mediaItemSchema], default: [] },
    status: {
      type: String,
      enum: [
        'draft',
        'in_review',
        'approved',
        'scheduled',
        'publishing',
        'published',
        'partially_published',
        'failed',
      ],
      default: 'draft',
      index: true,
    },
    slug: { type: String, trim: true, default: '' },
    version: { type: Number, default: 1, min: 1 },
    approvedVersion: { type: Number, default: null },
    approvedHash: { type: String, default: null },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    campaignId: { type: mongoose.Schema.Types.ObjectId, ref: 'Campaign', default: null },
    linkedArticleId: { type: mongoose.Schema.Types.ObjectId, ref: 'Content', default: null },
    sourceContentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Content', default: null },
    language: { type: String, default: 'en' },
  },
  { timestamps: true }
);

export const Content = mongoose.model('Content', contentSchema);
