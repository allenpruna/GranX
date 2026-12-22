import { Router } from 'express';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { DatabaseSync } from 'node:sqlite';
import { requireAuth, generateToken, setSessionCookie, clearSessionCookie, SessionUser } from '../auth';

const router = Router();

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Full name must be at least 2 characters').max(80),
  email: z.string().email('Enter a valid email address').toLowerCase().trim(),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
});

const loginSchema = z.object({
  email: z.string().email('Enter a valid email address').toLowerCase().trim(),
  password: z.string().min(1, 'Password is required'),
});

function toUser(row: { id: string; name: string; email: string; role: string; phone: string | null; is_active: number; created_at: string }): SessionUser {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role as SessionUser['role'],
    phone: row.phone,
    isActive: Boolean(row.is_active),
    createdAt: row.created_at,
  };
}

export default function authRoutes(db: DatabaseSync) {
  router.post('/register', async (req, res) => {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.flatten().fieldErrors, status: 400 });
    }
    const { name, email, password } = parsed.data;

    const existing = (db as any).prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists', status: 409 });
    }

    const id = crypto.randomUUID();
    const createdAt = new Date().toISOString();
    (db as any).prepare(
      `INSERT INTO users (id, name, email, password_hash, role, phone, is_active, created_at) VALUES (?, ?, ?, ?, 'customer', NULL, 1, ?)`
    ).run(id, name, email, bcrypt.hashSync(password, 12), createdAt);
    (db as any).prepare(`INSERT INTO carts (id, user_id, created_at) VALUES (?, ?, ?)`).run(crypto.randomUUID(), id, createdAt);

    const row = (db as any).prepare('SELECT id, name, email, role, phone, is_active, created_at FROM users WHERE id = ?').get(id) as
      | { id: string; name: string; email: string; role: string; phone: string | null; is_active: number; created_at: string }
      | undefined;
    const user = toUser(row!);
    const token = generateToken(user);
    setSessionCookie(res, token);

    return res.status(201).json({ user, token });
  });

  router.post('/login', async (req, res) => {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.flatten().fieldErrors, status: 400 });
    }
    const { email, password } = parsed.data;

    const row = (db as any).prepare('SELECT id, name, email, password_hash, role, phone, is_active FROM users WHERE email = ?').get(email) as
      | { id: string; name: string; email: string; password_hash: string; role: string; phone: string | null; is_active: number }
      | undefined;
    if (!row || !row.is_active || !bcrypt.compareSync(password, row.password_hash)) {
      return res.status(401).json({ error: 'Invalid email or password', status: 401 });
    }

    (db as any).prepare('UPDATE users SET last_login_at = ? WHERE id = ?').run(new Date().toISOString(), row.id);
    const user = toUser({
      id: row.id,
      name: row.name,
      email: row.email,
      role: row.role,
      phone: row.phone,
      is_active: row.is_active,
      created_at: '',
    });
    const token = generateToken(user);
    setSessionCookie(res, token);

    return res.json({ user, token });
  });

  router.post('/logout', (_req, res) => {
    clearSessionCookie(res);
    return res.json({ ok: true });
  });

  router.get('/me', requireAuth(db), (req, res) => {
    return res.json({ user: (req as any).user as SessionUser });
  });

  return router;
}

