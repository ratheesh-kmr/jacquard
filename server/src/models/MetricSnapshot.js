import mongoose from 'mongoose';

const metricValueSchema = new mongoose.Schema(
  {
    value: { type: Number, default: null },
    source: {
      type: String,
      enum: ['api', 'mock', 'unavailable'],
      default: 'unavailable',
    },
  },
  { _id: false }
);

const metricSnapshotSchema = new mongoose.Schema(
  {
    targetId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PublishTarget',
      required: true,
      index: true,
    },
    contentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Content',
      required: true,
      index: true,
    },
    platform: {
      type: String,
      enum: ['x', 'linkedin', 'instagram', 'facebook', 'devto', 'ghost'],
      required: true,
      index: true,
    },
    capturedAt: { type: Date, default: Date.now, index: true },
    isSimulated: { type: Boolean, default: false, index: true },
    reach: { type: metricValueSchema, default: () => ({}) },
    impressions: { type: metricValueSchema, default: () => ({}) },
    likes: { type: metricValueSchema, default: () => ({}) },
    comments: { type: metricValueSchema, default: () => ({}) },
    shares: { type: metricValueSchema, default: () => ({}) },
    followers: { type: metricValueSchema, default: () => ({}) },
  },
  { timestamps: true }
);

metricSnapshotSchema.index({ targetId: 1, capturedAt: -1 });

export const MetricSnapshot = mongoose.model('MetricSnapshot', metricSnapshotSchema);
