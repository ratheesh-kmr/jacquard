import mongoose from 'mongoose';

const abTestSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    platform: {
      type: String,
      enum: ['x', 'linkedin', 'instagram', 'facebook', 'devto', 'ghost'],
      required: true,
    },
    variantAId: { type: mongoose.Schema.Types.ObjectId, ref: 'Content', required: true },
    variantBId: { type: mongoose.Schema.Types.ObjectId, ref: 'Content', required: true },
    slotA: { type: Date, default: null },
    slotB: { type: Date, default: null },
    minSampleImpressions: { type: Number, default: 100 },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

export const AbTest = mongoose.model('AbTest', abTestSchema);
