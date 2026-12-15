import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';

export async function seedRoleUsers() {
  const users = [
    { name: 'Admin User', email: 'admin@jacquard.ai', role: 'admin', timezone: 'UTC' },
    { name: 'Manager User', email: 'manager@jacquard.ai', role: 'manager', timezone: 'America/New_York' },
    { name: 'Creator User', email: 'creator@jacquard.ai', role: 'creator', timezone: 'Europe/London' },
  ];

  const passwordHash = await bcrypt.hash('Password123!', 10);
  const results = [];

  for (const u of users) {
    const existing = await User.findOne({ email: u.email });
    if (existing) {
      results.push(existing);
    } else {
      const created = await User.create({ ...u, passwordHash, active: true });
      results.push(created);
    }
  }
  return results;
}
