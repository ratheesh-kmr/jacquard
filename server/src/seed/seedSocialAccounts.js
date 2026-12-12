import { SocialAccount } from '../models/SocialAccount.js';

const DEMO_ACCOUNTS = [
  { platform: 'x', name: 'Jacquard Official (X)', handle: '@jacquard_ai', status: 'connected' },
  { platform: 'linkedin', name: 'Jacquard.Ai Company', handle: 'jacquard-ai', status: 'connected' },
  { platform: 'instagram', name: 'Jacquard Studio', handle: '@jacquard.studio', status: 'connected' },
  { platform: 'facebook', name: 'Jacquard Page', handle: 'JacquardAI', status: 'connected' },
  { platform: 'wordpress', name: 'Jacquard Engineering Blog', handle: 'blog.jacquard.ai', status: 'connected' },
];

export async function ensureDemoSocialAccounts() {
  const count = await SocialAccount.countDocuments();
  if (count === 0) {
    await SocialAccount.insertMany(DEMO_ACCOUNTS);
  }
  return SocialAccount.find().sort({ platform: 1, name: 1 });
}
