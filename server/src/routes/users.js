import express from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { User } from '../models/User.js';
import { AppError } from '../middleware/errorHandler.js';
import { csrfProtection, requireAuth, requireRole } from '../middleware/auth.js';

const router = express.Router();

router.use(requireAuth, requireRole('admin'));

const inviteSchema = z.object({
  name: z.string().min(1).max(100),
  email: z.string().email(),
  password: z.string().min(8),
  role: z.enum(['admin', 'manager', 'creator']).default('creator'),
  timezone: z.string().default('UTC'),
});

const roleSchema = z.object({
  role: z.enum(['admin', 'manager', 'creator']),
});

const activeSchema = z.object({
  active: z.boolean(),
});

router.get('/', async (_req, res, next) => {
  try {
    const users = await User.find().sort({ createdAt: -1 });
    res.json({ users: users.map((u) => u.toSafeJSON()) });
  } catch (err) {
    next(err);
  }
});

router.post('/invite', csrfProtection, async (req, res, next) => {
  try {
    const data = inviteSchema.parse(req.body);
    const existing = await User.findOne({ email: data.email.toLowerCase() });
    if (existing) {
      throw new AppError(409, 'Email already registered', 'EMAIL_EXISTS');
    }

    const passwordHash = await bcrypt.hash(data.password, 10);
    const user = await User.create({
      name: data.name,
      email: data.email.toLowerCase(),
      passwordHash,
      role: data.role,
      timezone: data.timezone,
    });
    res.status(201).json({ user: user.toSafeJSON() });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/role', csrfProtection, async (req, res, next) => {
  try {
    const { role } = roleSchema.parse(req.body);
    const user = await User.findByIdAndUpdate(req.params.id, { role }, { new: true });
    if (!user) throw new AppError(404, 'User not found', 'NOT_FOUND');
    res.json({ user: user.toSafeJSON() });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/active', csrfProtection, async (req, res, next) => {
  try {
    const { active } = activeSchema.parse(req.body);
    const user = await User.findByIdAndUpdate(req.params.id, { active }, { new: true });
    if (!user) throw new AppError(404, 'User not found', 'NOT_FOUND');
    res.json({ user: user.toSafeJSON() });
  } catch (err) {
    next(err);
  }
});

export default router;
