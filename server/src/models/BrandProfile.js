import mongoose from 'mongoose';

const brandProfileSchema = new mongoose.Schema(
  {
    brandName: { type: String, default: 'Jacquard.Ai' },
    tone: { type: String, default: 'Clear, confident, modern' },
    targetAudience: { type: String, default: '' },
    keyProducts: { type: [String], default: [] },
    hashtagsToUse: { type: [String], default: [] },
    hashtagsToAvoid: { type: [String], default: [] },
    bannedWords: { type: [String], default: [] },
    samplePosts: { type: [String], default: [] },
    languages: { type: [String], default: ['en'] },
  },
  { timestamps: true }
);

export const BrandProfile = mongoose.model('BrandProfile', brandProfileSchema);
