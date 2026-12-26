import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { DatabaseSync } from 'node:sqlite';
import { AppUser } from './db';

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-me';
const COOKIE_NAME = process.env.SESSION_COOKIE_NAME || 'granx_session';
const IS_PROD = process.env.NODE_ENV === 'production';

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: 'customer' | 'admin';
  phone: string | null;
  isActive: boolean;
  createdAt: string;
}

export function generateToken(user: SessionUser): string {
  return jwt.sign(
    { sub: user.id, email: user.email, role: user.role },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}

export function setSessionCookie(res: Response, token: string) {
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: IS_PROD ? 'none' : 'lax',
    secure: IS_PROD,
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

export function clearSessionCookie(res: Response) {
  res.clearCookie(COOKIE_NAME, { path: '/', sameSite: IS_PROD ? 'none' : 'lax', secure: IS_PROD });
}

function getUserFromToken(token: string): SessionUser | null {
  try {
    const payload = jwt.verify(token, JWT_SECRET) as { sub: string; role: string };
    return { id: payload.sub, name: '', email: '', role: payload.role as any, phone: null, isActive: true, createdAt: '' };
  } catch {
    return null;
  }
}

export function requireAuth(db: DatabaseSync) {
  return (req: Request, res: Response, next: NextFunction) => {
    const token = req.cookies?.[COOKIE_NAME];
    if (!token) {
      clearSessionCookie(res);
      return res.status(401).json({ error: 'Authentication required', status: 401 });
    }
    const payload = getUserFromToken(token);
    if (!payload) {
      clearSessionCookie(res);
      return res.status(401).json({ error: 'Invalid or expired session', status: 401 });
    }
    const row = (db as any).prepare('SELECT id, name, email, role, phone, is_active, created_at FROM users WHERE id = ?').get(payload.id) as
      | { id: string; name: string; email: string; role: string; phone: string | null; is_active: number; created_at: string }
      | undefined;
    if (!row || !row.is_active) {
      clearSessionCookie(res);
      return res.status(401).json({ error: 'Account inactive or not found', status: 401 });
    }
    (req as any).user = {
      id: row.id,
      name: row.name,
      email: row.email,
      role: row.role as SessionUser['role'],
      phone: row.phone,
      isActive: Boolean(row.is_active),
      createdAt: row.created_at,
    };
    next();
  };
}

export function requireAdmin() {
  return (req: Request, res: Response, next: NextFunction) => {
    const user = (req as any).user as SessionUser | undefined;
    if (!user || user.role !== 'admin') {
      return res.status(403).json({ error: 'Administrator access required', status: 403 });
    }
    next();
  };
}

export { JWT_SECRET, COOKIE_NAME };

