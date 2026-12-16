import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { AppError } from './errorHandler.js';

export const TOKEN_COOKIE = 'jacquard_token';
export const CSRF_COOKIE = 'jacquard_csrf';

export async function requireAuth(req, _res, next) {
  try {
    const authHeader = req.get('authorization') || '';
    const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const token = req.cookies?.[TOKEN_COOKIE] || bearerToken;
    if (!token) {
      return next(new AppError(401, 'Authentication required', 'UNAUTHORIZED'));
    }

    const payload = jwt.verify(token, env.JWT_SECRET);
    const user = await User.findById(payload.sub);
    if (!user || !user.active) {
      return next(new AppError(401, 'Account inactive or not found', 'UNAUTHORIZED'));
    }

    req.user = user;
    return next();
  } catch {
    return next(new AppError(401, 'Invalid or expired session', 'UNAUTHORIZED'));
  }
}

export function requireRole(...roles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError(401, 'Authentication required', 'UNAUTHORIZED'));
    }
    if (!roles.includes(req.user.role)) {
      return next(new AppError(403, 'Insufficient permissions', 'FORBIDDEN'));
    }
    return next();
  };
}

export function csrfProtection(req, _res, next) {
  const safeMethods = ['GET', 'HEAD', 'OPTIONS'];
  if (safeMethods.includes(req.method)) return next();

  const authHeader = req.get('authorization') || '';
  if (!req.cookies?.[TOKEN_COOKIE] && authHeader.startsWith('Bearer ')) {
    return next();
  }

  const cookieToken = req.cookies?.[CSRF_COOKIE];
  const headerToken = req.get('x-csrf-token');
  if (!cookieToken || !headerToken || cookieToken !== headerToken) {
    return next(new AppError(403, 'Invalid CSRF token', 'CSRF_INVALID'));
  }
  return next();
}
