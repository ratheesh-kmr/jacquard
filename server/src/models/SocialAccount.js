import mongoose from 'mongoose';

const socialAccountSchema = new mongoose.Schema(
  {
    platform: {
      type: String,
      enum: ['x', 'linkedin', 'instagram', 'facebook', 'wordpress'],
      required: true,
    },
    name: { type: String, required: true, trim: true },
    handle: { type: String, trim: true, default: '' },
    status: {
      type: String,
      enum: ['connected', 'disconnected'],
      default: 'connected',
    },
  },
  { timestamps: true }
);

export const SocialAccount = mongoose.model('SocialAccount', socialAccountSchema);
