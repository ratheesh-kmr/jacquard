import crypto from 'crypto';
import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { AppError } from '../middleware/errorHandler.js';
import {
  CSRF_COOKIE,
  TOKEN_COOKIE,
  csrfProtection,
  requireAuth,
} from '../middleware/auth.js';

const router = express.Router();

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const profileSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  timezone: z.string().min(1).max(100).optional(),
});

function setAuthCookies(res, userId) {
  const token = jwt.sign({ sub: userId }, env.JWT_SECRET, { expiresIn: '7d' });
  const csrf = crypto.randomBytes(24).toString('hex');
  const isProd = env.NODE_ENV === 'production';

  res.cookie(TOKEN_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd,
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
  res.cookie(CSRF_COOKIE, csrf, {
    httpOnly: false,
    sameSite: 'lax',
    secure: isProd,
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = loginSchema.parse(req.body);
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user || !user.active) {
      throw new AppError(401, 'Invalid credentials', 'INVALID_CREDENTIALS');
    }

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) {
      throw new AppError(401, 'Invalid credentials', 'INVALID_CREDENTIALS');
    }

    setAuthCookies(res, user._id.toString());
    res.json({ user: user.toSafeJSON() });
  } catch (err) {
    next(err);
  }
});

router.post('/logout', requireAuth, csrfProtection, (_req, res) => {
  res.clearCookie(TOKEN_COOKIE);
  res.clearCookie(CSRF_COOKIE);
  res.json({ ok: true });
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user.toSafeJSON() });
});

router.patch('/profile', requireAuth, csrfProtection, async (req, res, next) => {
  try {
    const data = profileSchema.parse(req.body);
    if (data.name !== undefined) req.user.name = data.name;
    if (data.timezone !== undefined) req.user.timezone = data.timezone;
    await req.user.save();
    res.json({ user: req.user.toSafeJSON() });
  } catch (err) {
    next(err);
  }
});

export default router;
