import mongoose from 'mongoose';

const socialAccountSchema = new mongoose.Schema(
  {
    platform: {
      type: String,
      enum: ['x', 'linkedin', 'instagram', 'facebook', 'devto', 'ghost'],
      required: true,
    },
    name: { type: String, required: true, trim: true },
    handle: { type: String, trim: true, default: '' },
    status: {
      type: String,
      enum: ['connected', 'expired', 'revoked', 'disconnected'],
      default: 'connected',
    },
    accessTokenEnc: { type: String, default: null, select: false },
    refreshTokenEnc: { type: String, default: null, select: false },
    apiKeyEnc: { type: String, default: null, select: false },
    expiresAt: { type: Date, default: null },
    scopes: { type: [String], default: [] },
    externalAccountId: { type: String, default: null },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

export const SocialAccount = mongoose.model('SocialAccount', socialAccountSchema);
