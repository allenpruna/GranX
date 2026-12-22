import { Router } from 'express';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { DatabaseSync } from 'node:sqlite';
import { requireAuth, SessionUser } from '../auth';

const router = Router();

const profileSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  phone: z.string().trim().min(1, 'Phone number is required'),
});

const passwordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(8, 'New password must be at least 8 characters'),
});

const addressSchema = z.object({
  label: z.string().trim().min(1).max(20),
  recipient: z.string().trim().min(1, 'Recipient name is required'),
  phone: z.string().trim().min(1, 'Phone number is required'),
  line1: z.string().trim().min(1, 'Address line 1 is required'),
  line2: z.string().optional(),
  city: z.string().trim().min(1, 'City is required'),
  state: z.string().trim().min(1, 'State/Province is required'),
  postal: z.string().trim().min(1, 'Postal code is required'),
  country: z.string().trim().min(1, 'Country is required'),
  isDefault: z.boolean().optional(),
});

function toAddressRow(row: any) {
  return {
    id: row.id,
    label: row.label,
    recipient: row.recipient,
    phone: row.phone,
    line1: row.line1,
    line2: row.line2,
    city: row.city,
    state: row.state,
    postal: row.postal,
    country: row.country,
    isDefault: Boolean(row.is_default),
    createdAt: row.created_at,
  };
}

export default function accountRoutes(db: DatabaseSync) {
  router.use(requireAuth(db));

  router.get('/me', (req, res) => {
    return res.json({ user: (req as any).user as SessionUser });
  });

  router.patch('/profile', (req, res) => {
    const parsed = profileSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.flatten().fieldErrors, status: 400 });
    }
    const userId = (req as any).user.id;
    (db as any).prepare('UPDATE users SET name = ?, phone = ? WHERE id = ?').run(parsed.data.name, parsed.data.phone, userId);
    const row = (db as any).prepare('SELECT id, name, email, role, phone, is_active, created_at FROM users WHERE id = ?').get(userId) as
      | { id: string; name: string; email: string; role: string; phone: string | null; is_active: number; created_at: string }
      | undefined;
    return res.json({ user: { id: row!.id, name: row!.name, email: row!.email, role: row!.role as SessionUser['role'], phone: row!.phone, isActive: Boolean(row!.is_active), createdAt: row!.created_at } });
  });

  router.put('/password', (req, res) => {
    const parsed = passwordSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.flatten().fieldErrors, status: 400 });
    }
    const userId = (req as any).user.id;
    const row = (db as any).prepare('SELECT password_hash FROM users WHERE id = ?').get(userId) as { password_hash: string } | undefined;
    if (!row || !bcrypt.compareSync(parsed.data.currentPassword, row.password_hash)) {
      return res.status(401).json({ error: 'Current password is incorrect', status: 401 });
    }
    (db as any).prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(bcrypt.hashSync(parsed.data.newPassword, 12), userId);
    return res.json({ ok: true });
  });

  router.get('/orders', (req, res) => {
    const userId = (req as any).user.id;
    const rows = (db as any).prepare(
      `SELECT o.id, o.order_number, o.status, o.subtotal, o.shipping, o.tax, o.total, o.payment_method, o.created_at, o.updated_at,
              (SELECT COUNT(*) FROM order_items oi WHERE oi.order_id = o.id) AS item_count
       FROM orders o WHERE o.user_id = ? ORDER BY o.created_at DESC`
    ).all(userId) as Array<{
      id: string; order_number: string; status: string; subtotal: number; shipping: number; tax: number; total: number;
      payment_method: string; created_at: string; updated_at: string; item_count: number;
    }>;
    return res.json({ orders: rows.map((r) => ({ ...r, items: r.item_count })) });
  });

  router.get('/orders/:id', (req, res) => {
    const userId = (req as any).user.id;
    const row = (db as any).prepare('SELECT * FROM orders WHERE id = ? AND user_id = ?').get(req.params.id, userId) as any | undefined;
    if (!row) {
      return res.status(404).json({ error: 'Order not found', status: 404 });
    }
    const items = (db as any).prepare(
      `SELECT product_name, variant_label, unit_price, quantity, line_total FROM order_items WHERE order_id = ? ORDER BY id`
    ).all(req.params.id);
    return res.json({ order: { id: row.id, orderNumber: row.order_number, status: row.status, subtotal: row.subtotal, shipping: row.shipping, tax: row.tax, total: row.total, paymentMethod: row.payment_method, createdAt: row.created_at, items } });
  });

  router.get('/addresses', (req, res) => {
    const userId = (req as any).user.id;
    const rows = (db as any).prepare('SELECT * FROM addresses WHERE user_id = ? ORDER BY is_default DESC, created_at DESC').all(userId) as any[];
    return res.json({ addresses: rows.map(toAddressRow) });
  });

  router.post('/addresses', (req, res) => {
    const parsed = addressSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.flatten().fieldErrors, status: 400 });
    }
    const userId = (req as any).user.id;
    const hasDefault = parsed.data.isDefault;
    const existingDefault = (db as any).prepare('SELECT id FROM addresses WHERE user_id = ? AND is_default = 1').get(userId);
    if (hasDefault && existingDefault) {
      (db as any).prepare('UPDATE addresses SET is_default = 0 WHERE user_id = ? AND is_default = 1').run(userId);
    }
    (db as any).prepare(
      `INSERT INTO addresses (id, user_id, label, recipient, phone, line1, line2, city, state, postal, country, is_default, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      crypto.randomUUID(), userId, parsed.data.label, parsed.data.recipient, parsed.data.phone, parsed.data.line1,
      parsed.data.line2 ?? null, parsed.data.city, parsed.data.state, parsed.data.postal, parsed.data.country,
      hasDefault && !existingDefault ? 1 : 0, new Date().toISOString()
    );
    const rows = (db as any).prepare('SELECT * FROM addresses WHERE user_id = ? ORDER BY is_default DESC, created_at DESC').all(userId) as any[];
    return res.status(201).json({ addresses: rows.map(toAddressRow) });
  });

  router.patch('/addresses/:id', (req, res) => {
    const parsed = addressSchema.partial().safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.flatten().fieldErrors, status: 400 });
    }
    const userId = (req as any).user.id;
    const existing = (db as any).prepare('SELECT id FROM addresses WHERE id = ? AND user_id = ?').get(req.params.id, userId);
    if (!existing) {
      return res.status(404).json({ error: 'Address not found', status: 404 });
    }
    if (parsed.data.isDefault) {
      (db as any).prepare('UPDATE addresses SET is_default = 0 WHERE user_id = ? AND is_default = 1').run(userId);
    }
    const fields: string[] = [];
    const values: unknown[] = [];
    for (const [key, value] of Object.entries(parsed.data)) {
      if (value === undefined) continue;
      fields.push(`${key} = ?`);
      values.push(value);
    }
    if (fields.length === 0) {
      return res.json({ address: toAddressRow((db as any).prepare('SELECT * FROM addresses WHERE id = ?').get(req.params.id) as any) });
    }
    values.push(req.params.id, userId);
    (db as any).prepare(`UPDATE addresses SET ${fields.join(', ')} WHERE id = ? AND user_id = ?`).run(...values);
    return res.json({ address: toAddressRow((db as any).prepare('SELECT * FROM addresses WHERE id = ?').get(req.params.id) as any) });
  });

  router.delete('/addresses/:id', (req, res) => {
    const userId = (req as any).user.id;
    const existing = (db as any).prepare('SELECT id, is_default FROM addresses WHERE id = ? AND user_id = ?').get(req.params.id, userId) as
      | { id: string; is_default: number }
      | undefined;
    if (!existing) {
      return res.status(404).json({ error: 'Address not found', status: 404 });
    }
    (db as any).prepare('DELETE FROM addresses WHERE id = ?').run(req.params.id);
    if (existing.is_default) {
      const next = (db as any).prepare('SELECT id FROM addresses WHERE user_id = ? ORDER BY created_at DESC LIMIT 1').get(userId) as { id: string } | undefined;
      if (next) {
        (db as any).prepare('UPDATE addresses SET is_default = 1 WHERE id = ?').run(next.id);
      }
    }
    return res.json({ ok: true });
  });

  return router;
}

