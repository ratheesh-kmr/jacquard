import bcrypt from 'bcryptjs';
import { env } from '../config/env.js';
import { User } from '../models/User.js';

export async function seedAdmin() {
  if (!env.ADMIN_SEED_EMAIL || !env.ADMIN_SEED_PASSWORD) return;

  const existingAdmin = await User.findOne({ role: 'admin' });
  if (existingAdmin) return;

  const passwordHash = await bcrypt.hash(env.ADMIN_SEED_PASSWORD, 10);
  await User.create({
    name: env.ADMIN_SEED_NAME,
    email: env.ADMIN_SEED_EMAIL.toLowerCase(),
    passwordHash,
    role: 'admin',
    timezone: 'UTC',
    active: true,
  });
  console.log(`[seed] Created initial admin: ${env.ADMIN_SEED_EMAIL}`);
}
