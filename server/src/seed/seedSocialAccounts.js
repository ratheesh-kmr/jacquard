import { SocialAccount } from '../models/SocialAccount.js';
import { env } from '../config/env.js';
import { encryptToken } from '../connectors/crypto.js';

const DEMO_ACCOUNTS = [
  { platform: 'x', name: 'Jacquard Official (X)', handle: '@jacquard_ai', status: 'connected' },
  { platform: 'linkedin', name: 'Jacquard.Ai Company', handle: 'Not linked', status: 'disconnected' },
  { platform: 'instagram', name: 'Jacquard Studio', handle: '@jacquard.studio', status: 'connected' },
  { platform: 'facebook', name: 'Jacquard Page', handle: 'JacquardAI', status: 'connected' },
  { platform: 'devto', name: 'Jacquard Engineering Blog', handle: 'jacquard_ai', status: 'connected' },
];

export async function ensureDemoSocialAccounts() {
  const count = await SocialAccount.countDocuments();
  if (count === 0) {
    await SocialAccount.insertMany(DEMO_ACCOUNTS);
  }
  const linkedin = await SocialAccount.findOne({ platform: 'linkedin' }).select('+accessTokenEnc');
  if (linkedin && linkedin.status === 'connected' && !linkedin.accessTokenEnc) {
    linkedin.status = 'disconnected';
    await linkedin.save();
  }
  if (env.DEVTO_API_KEY) {
    const devto = await SocialAccount.findOne({ platform: 'devto' }).select('+apiKeyEnc');
    if (devto && !devto.apiKeyEnc && devto.status !== 'revoked') {
      devto.status = 'connected';
      devto.apiKeyEnc = encryptToken(env.DEVTO_API_KEY);
      await devto.save();
    }
  }
  return SocialAccount.find().sort({ platform: 1, name: 1 });
}
