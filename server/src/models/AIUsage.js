import mongoose from 'mongoose';

const aiUsageSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    feature: { type: String, required: true, index: true },
    model: { type: String, required: true },
    inputTokens: { type: Number, default: 0 },
    outputTokens: { type: Number, default: 0 },
    costUsd: { type: Number, default: 0 },
    status: { type: String, enum: ['success', 'error', 'mock'], required: true },
    errorMessage: { type: String, default: '' },
  },
  { timestamps: true }
);

export const AIUsage = mongoose.model('AIUsage', aiUsageSchema);
