import { Router } from 'express';
import { z } from 'zod';
import { DatabaseSync } from 'node:sqlite';
import { requireAuth, requireAdmin } from '../auth';
import multer from 'multer';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const router = Router();

const UPLOAD_DIR = path.join(process.cwd(), 'uploads');
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });
const upload = multer({ storage: multer.diskStorage({ destination: (_req, _file, cb) => cb(null, UPLOAD_DIR), filename: (_req, file, cb) => cb(null, `${crypto.randomUUID()}${path.extname(file.originalname).toLowerCase()}`) }), limits: { fileSize: 5 * 1024 * 1024 } });

export default function adminRoutes(db: DatabaseSync) {
  router.use(requireAuth(db));
  router.use(requireAdmin());

const productSchema = z.object({
  name: z.string().trim().min(1, 'Product name is required'),
  brand: z.string().trim().min(1, 'Brand is required'),
  description: z.string().trim().min(1, 'Description is required'),
  category: z.string().trim().min(1, 'Category is required'),
  imageUrl: z.string().trim().min(1, 'Main image URL is required'),
  images: z.array(z.string()).optional(),
  specs: z.record(z.string()).optional(),
  warranty: z.string().optional(),
  basePrice: z.coerce.number().min(0, 'Base price must be positive'),
  discountPrice: z.coerce.number().min(0).optional().nullable(),
  featured: z.boolean().optional(),
  bestSeller: z.boolean().optional(),
  isNew: z.boolean().optional(),
  status: z.enum(['active', 'out_of_stock', 'hidden']).optional(),
  variants: z
    .array(
      z.object({
        storage: z.string().min(1, 'Storage is required'),
        ram: z.string().optional().nullable(),
        color: z.string().min(1, 'Color is required'),
        price: z.coerce.number().min(0, 'Price must be positive'),
        stock: z.coerce.number().int().min(0, 'Stock must be positive'),
        sku: z.string().optional().nullable(),
      })
    )
    .optional(),
});

const variantSchema = z.object({
  storage: z.string().min(1, 'Storage is required'),
  ram: z.string().optional().nullable(),
  color: z.string().min(1, 'Color is required'),
  price: z.coerce.number().min(0, 'Price must be positive'),
  stock: z.coerce.number().int().min(0, 'Stock must be positive'),
  sku: z.string().optional().nullable(),
});

const orderStatusSchema = z.object({
  status: z.enum(['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled']),
});

const customerStatusSchema = z.object({
  isActive: z.boolean(),
});

const ticketSchema = z.object({
  status: z.enum(['open', 'pending', 'resolved']).optional(),
  adminResponse: z.string().optional(),
});

function now() {
  return new Date().toISOString();
}

function uid() {
  return crypto.randomUUID();
}

function toProductRow(row: any) {
  return {
    id: row.id,
    name: row.name,
    brand: row.brand,
    description: row.description,
    category: row.category,
    imageUrl: row.image_url,
    images: JSON.parse(row.images ?? '[]'),
    specs: JSON.parse(row.specs ?? '{}'),
    warranty: row.warranty ?? '',
    basePrice: row.base_price,
    discountPrice: row.discount_price ?? null,
    featured: Boolean(row.featured),
    bestSeller: Boolean(row.best_seller),
    isNew: Boolean(row.is_new),
    status: row.status,
    rating: row.rating,
    reviewsCount: row.reviews_count,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

router.get('/stats', (_req, res) => {
    const totalProducts = (db as any).prepare('SELECT COUNT(*) AS n FROM products').get() as { n: number };
    const activeProducts = (db as any).prepare("SELECT COUNT(*) AS n FROM products WHERE status = 'active'").get() as { n: number };
    const totalStock = (db as any).prepare(
      `SELECT COALESCE(SUM(v.stock), 0) AS n FROM variants v JOIN products p ON p.id = v.product_id WHERE p.status = 'active' AND v.active = 1`
    ).get() as { n: number };
    const totalCustomers = (db as any).prepare("SELECT COUNT(*) AS n FROM users WHERE role = 'customer'").get() as { n: number };
    const totalOrders = (db as any).prepare('SELECT COUNT(*) AS n FROM orders').get() as { n: number };
    const pendingOrders = (db as any).prepare("SELECT COUNT(*) AS n FROM orders WHERE status = 'pending'").get() as { n: number };
    const totalTickets = (db as any).prepare('SELECT COUNT(*) AS n FROM support_tickets').get() as { n: number };
    const openTickets = (db as any).prepare("SELECT COUNT(*) AS n FROM support_tickets WHERE status = 'open'").get() as { n: number };

    const monthlySales = (db as any).prepare(
      `SELECT substr(created_at, 1, 7) AS month, COUNT(*) AS orders, COALESCE(SUM(total), 0) AS revenue
       FROM orders WHERE status != 'cancelled' AND created_at >= date('now', '-5 months')
       GROUP BY month ORDER BY month ASC`
    ).all() as Array<{ month: string; orders: number; revenue: number }>;

    const orderStatusCounts = (db as any).prepare(
      `SELECT status, COUNT(*) AS count FROM orders GROUP BY status`
    ).all() as Array<{ status: string; count: number }>;

    const topProducts = (db as any).prepare(
      `SELECT oi.product_id AS id, oi.product_name AS name, SUM(oi.quantity) AS units, COALESCE(SUM(oi.line_total), 0) AS revenue
       FROM order_items oi
       JOIN orders o ON o.id = oi.order_id
       WHERE o.status != 'cancelled'
       GROUP BY oi.product_id
       ORDER BY units DESC
       LIMIT 5`
    ).all() as Array<{ id: string | null; name: string; units: number; revenue: number }>;

    const lowStock = (db as any).prepare(
      `SELECT p.id, p.name, p.brand, v.id AS variant_id, v.storage, v.color, v.stock
       FROM variants v JOIN products p ON p.id = v.product_id
       WHERE p.status = 'active' AND v.active = 1 AND v.stock > 0 AND v.stock <= 5
       ORDER BY v.stock ASC, p.name ASC LIMIT 10`
    ).all() as Array<{
      id: string; name: string; brand: string; variant_id: string; storage: string; color: string; stock: number;
    }>;

    return res.json({
      totalProducts: totalProducts.n,
      activeProducts: activeProducts.n,
      totalStock: totalStock.n,
      totalCustomers: totalCustomers.n,
      totalOrders: totalOrders.n,
      pendingOrders: pendingOrders.n,
      totalSupportTickets: totalTickets.n,
      openTickets: openTickets.n,
      monthlySales,
      orderStatusCounts,
      topProducts,
      lowStock,
    });
  });

  router.get('/products', (req, res) => {
    const q = (req.query.q as string) ?? '';
    const status = req.query.status as string | undefined;
    const rows = (db as any).prepare(
      `SELECT p.id, p.name, p.brand, p.image_url, p.base_price, p.discount_price, p.status, p.featured, p.best_seller, p.is_new,
              (SELECT COALESCE(SUM(v.stock), 0) FROM variants v WHERE v.product_id = p.id AND v.active = 1) AS stock,
              (SELECT COUNT(*) FROM variants v WHERE v.product_id = p.id AND v.active = 1) AS variant_count,
              (SELECT MIN(v.price) FROM variants v WHERE v.product_id = p.id AND v.active = 1) AS min_price,
              (SELECT MAX(v.price) FROM variants v WHERE v.product_id = p.id AND v.active = 1) AS max_price
       FROM products p
       WHERE (? = '' OR LOWER(p.name) LIKE LOWER('%' || ? || '%') OR LOWER(p.brand) LIKE LOWER('%' || ? || '%'))
       AND (? IS NULL OR p.status = ?)
       ORDER BY p.created_at DESC`
    ).all(...[q, q, q, status, status]) as Array<{
      id: string; name: string; brand: string; image_url: string; base_price: number; discount_price: number | null;
      status: string; featured: number; best_seller: number; is_new: number; stock: number; variant_count: number;
      min_price: number | null; max_price: number | null;
    }>;
    return res.json({
      products: rows.map((row) => ({
        ...toProductRow({ ...row, image_url: row.image_url }),
        stock: row.stock,
        variantCount: row.variant_count,
        minPrice: row.min_price ?? null,
        maxPrice: row.max_price ?? null,
      })),
    });
  });

  router.post('/products', (req, res) => {
    const parsed = productSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.flatten().fieldErrors, status: 400 });
    }
    const data = parsed.data;
    const id = uid();
    const created = now();
    const images = data.images ?? [data.imageUrl];
    const variants = data.variants ?? [];
    if (variants.length === 0) {
      return res.status(400).json({ error: 'At least one variant is required', status: 400 });
    }

    const skuSet = new Set<string>();
    for (const v of variants) {
      const sku = v.sku ?? `GX-${id.slice(0, 8)}-${v.storage.replace(/\s+/g, '')}-${v.color.replace(/\s+/g, '')}`;
      if (skuSet.has(sku)) {
        return res.status(409).json({ error: `Duplicate SKU: ${sku}`, status: 409 });
      }
      skuSet.add(sku);
      const exists = (db as any).prepare('SELECT id FROM variants WHERE product_id = ? AND storage = ? AND (ram IS NULL OR ram = ?) AND color = ?').get(id, v.storage, v.ram ?? null, v.color);
      if (exists) {
        return res.status(409).json({ error: `Variant already exists: ${v.storage} ${v.color}`, status: 409 });
      }
    }

    (db as any).exec('BEGIN');
    try {
      (db as any).prepare(
        `INSERT INTO products (id, name, brand, description, category, image_url, images, specs, warranty, base_price, discount_price, featured, best_seller, is_new, status, rating, reviews_count, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, ?, ?)`
      ).run(
        id, data.name, data.brand, data.description, data.category, data.imageUrl,
        JSON.stringify(images), JSON.stringify(data.specs ?? {}), data.warranty ?? '',
        data.basePrice, data.discountPrice ?? null,
        data.featured ? 1 : 0, data.bestSeller ? 1 : 0, data.isNew ? 1 : 0, data.status ?? 'active', created, created
      );
      for (const v of variants) {
        (db as any).prepare(
          `INSERT INTO variants (id, product_id, storage, ram, color, price, stock, sku, active) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)`
        ).run(uid(), id, v.storage, v.ram ?? null, v.color, v.price, v.stock, v.sku ?? `GX-${id.slice(0, 8)}-${v.storage.replace(/\s+/g, '')}-${v.color.replace(/\s+/g, '')}`);
      }
      (db as any).exec('COMMIT');
    } catch (error) {
      try { (db as any).exec('ROLLBACK'); } catch { /* ignore */ }
      throw error;
    }

    const row = (db as any).prepare('SELECT * FROM products WHERE id = ?').get(id);
    return res.status(201).json({ product: toProductRow(row) });
  });

  router.put('/products/:id', (req, res) => {
    const parsed = productSchema.partial().safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.flatten().fieldErrors, status: 400 });
    }
    const existing = (db as any).prepare('SELECT id FROM products WHERE id = ?').get(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Product not found', status: 404 });
    }
    const data = parsed.data;
    const fields: string[] = [];
    const values: unknown[] = [];
    const map: Record<string, string> = {
      name: 'name', brand: 'brand', description: 'description', category: 'category',
      imageUrl: 'image_url', warranty: 'warranty', basePrice: 'base_price',
      discountPrice: 'discount_price', status: 'status',
    };
    for (const [key, value] of Object.entries(data)) {
      if (key === 'variants' || key === 'images' || key === 'specs' || value === undefined) continue;
      fields.push(`${map[key] ?? key} = ?`);
      values.push(value);
    }
    if (data.images !== undefined) {
      fields.push('images = ?');
      values.push(JSON.stringify(data.images));
    }
    if (data.specs !== undefined) {
      fields.push('specs = ?');
      values.push(JSON.stringify(data.specs));
    }
    fields.push('updated_at = ?');
    values.push(now());
    values.push(req.params.id);
    if (fields.length > 1) {
      (db as any).prepare(`UPDATE products SET ${fields.join(', ')} WHERE id = ?`).run(...values);
    }
    const row = (db as any).prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
    return res.json({ product: toProductRow(row) });
  });

  router.delete('/products/:id', (req, res) => {
    const existing = (db as any).prepare('SELECT id FROM products WHERE id = ?').get(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Product not found', status: 404 });
    }
    (db as any).prepare('DELETE FROM products WHERE id = ?').run(req.params.id);
    return res.json({ ok: true });
  });

  router.patch('/products/:id/status', (req, res) => {
    const parsed = z.object({ status: z.enum(['active', 'out_of_stock', 'hidden']) }).safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.flatten().fieldErrors, status: 400 });
    }
    const existing = (db as any).prepare('SELECT id FROM products WHERE id = ?').get(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Product not found', status: 404 });
    }
    (db as any).prepare('UPDATE products SET status = ?, updated_at = ? WHERE id = ?').run(parsed.data.status, now(), req.params.id);
    return res.json({ ok: true });
  });

  router.post('/products/:id/variants', (req, res) => {
    const parsed = variantSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.flatten().fieldErrors, status: 400 });
    }
    const product = (db as any).prepare('SELECT id FROM products WHERE id = ?').get(req.params.id);
    if (!product) {
      return res.status(404).json({ error: 'Product not found', status: 404 });
    }
    const data = parsed.data;
    const exists = (db as any).prepare(
      'SELECT id FROM variants WHERE product_id = ? AND storage = ? AND (ram IS NULL OR ram = ?) AND color = ?'
    ).get(req.params.id, data.storage, data.ram ?? null, data.color);
    if (exists) {
      return res.status(409).json({ error: 'Variant already exists', status: 409 });
    }
    const id = uid();
    const sku = data.sku ?? `GX-${req.params.id.slice(0, 8)}-${data.storage.replace(/\s+/g, '')}-${data.color.replace(/\s+/g, '')}`;
    const skuExists = (db as any).prepare('SELECT id FROM variants WHERE sku = ?').get(sku);
    if (skuExists) {
      return res.status(409).json({ error: `SKU already exists: ${sku}`, status: 409 });
    }
    (db as any).prepare(
      `INSERT INTO variants (id, product_id, storage, ram, color, price, stock, sku, active) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)`
    ).run(id, req.params.id, data.storage, data.ram ?? null, data.color, data.price, data.stock, sku);
    const row = (db as any).prepare('SELECT * FROM variants WHERE id = ?').get(id);
    return res.status(201).json({ variant: row });
  });

  router.put('/variants/:id', (req, res) => {
    const parsed = variantSchema.partial().safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.flatten().fieldErrors, status: 400 });
    }
    const existing = (db as any).prepare('SELECT id FROM variants WHERE id = ?').get(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Variant not found', status: 404 });
    }
    const data = parsed.data;
    const fields: string[] = [];
    const values: unknown[] = [];
    for (const [key, value] of Object.entries(data)) {
      if (value === undefined) continue;
      fields.push(`${key} = ?`);
      values.push(value);
    }
    if (fields.length === 0) {
      return res.json({ variant: (db as any).prepare('SELECT * FROM variants WHERE id = ?').get(req.params.id) });
    }
    values.push(req.params.id);
    (db as any).prepare(`UPDATE variants SET ${fields.join(', ')} WHERE id = ?`).run(...values);
    return res.json({ variant: (db as any).prepare('SELECT * FROM variants WHERE id = ?').get(req.params.id) });
  });

  router.delete('/variants/:id', (req, res) => {
    const existing = (db as any).prepare('SELECT id FROM variants WHERE id = ?').get(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Variant not found', status: 404 });
    }
    (db as any).prepare('DELETE FROM variants WHERE id = ?').run(req.params.id);
    return res.json({ ok: true });
  });

  router.get('/orders', (req, res) => {
    const q = (req.query.q as string) ?? '';
    const status = req.query.status as string | undefined;
    const rows = (db as any).prepare(
      `SELECT o.id, o.order_number, o.status, o.subtotal, o.shipping, o.tax, o.total, o.payment_method, o.created_at, o.updated_at,
              u.id AS user_id, u.name AS customer_name, u.email AS customer_email, u.phone AS customer_phone,
              (SELECT COUNT(*) FROM order_items oi WHERE oi.order_id = o.id) AS item_count
       FROM orders o
       JOIN users u ON u.id = o.user_id
       WHERE (? = '' OR o.order_number LIKE '%' || ? || '%' OR LOWER(u.name) LIKE LOWER('%' || ? || '%') OR LOWER(u.email) LIKE LOWER('%' || ? || '%'))
       AND (? IS NULL OR o.status = ?)
       ORDER BY o.created_at DESC`
    ).all(...[q, q, q, q, status, status]) as Array<{
      id: string; order_number: string; status: string; subtotal: number; shipping: number; tax: number; total: number;
      payment_method: string; created_at: string; updated_at: string; user_id: string; customer_name: string; customer_email: string;
      customer_phone: string | null; item_count: number;
    }>;
    return res.json({ orders: rows });
  });

  router.patch('/orders/:id/status', (req, res) => {
    const parsed = orderStatusSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.flatten().fieldErrors, status: 400 });
    }
    const existing = (db as any).prepare('SELECT id FROM orders WHERE id = ?').get(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Order not found', status: 404 });
    }
    (db as any).prepare('UPDATE orders SET status = ?, updated_at = ? WHERE id = ?').run(parsed.data.status, now(), req.params.id);
    return res.json({ ok: true });
  });

  router.get('/customers', (req, res) => {
    const q = (req.query.q as string) ?? '';
    const rows = (db as any).prepare(
      `SELECT u.id, u.name, u.email, u.phone, u.role, u.is_active, u.created_at, u.last_login_at,
              (SELECT COUNT(*) FROM orders o WHERE o.user_id = u.id) AS order_count,
              COALESCE((SELECT SUM(o.total) FROM orders o WHERE o.user_id = u.id AND o.status != 'cancelled'), 0) AS total_spent
       FROM users u
       WHERE u.role = 'customer' AND (? = '' OR LOWER(u.name) LIKE LOWER('%' || ? || '%') OR LOWER(u.email) LIKE LOWER('%' || ? || '%'))
       ORDER BY u.created_at DESC`
    ).all(...[q, q, q]) as Array<{
      id: string; name: string; email: string; phone: string | null; role: string; is_active: number; created_at: string;
      last_login_at: string | null; order_count: number; total_spent: number;
    }>;
    return res.json({ customers: rows });
  });

  router.patch('/customers/:id', (req, res) => {
    const parsed = customerStatusSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.flatten().fieldErrors, status: 400 });
    }
    const user = (req as any).user as { id: string; role: string };
    if (req.params.id === user.id && !parsed.data.isActive) {
      return res.status(400).json({ error: 'You cannot deactivate your own account', status: 400 });
    }
    const existing = (db as any).prepare('SELECT id FROM users WHERE id = ? AND role = ?').get(req.params.id, 'customer');
    if (!existing) {
      return res.status(404).json({ error: 'Customer not found', status: 404 });
    }
    (db as any).prepare('UPDATE users SET is_active = ? WHERE id = ?').run(parsed.data.isActive ? 1 : 0, req.params.id);
    return res.json({ ok: true });
  });

  router.get('/tickets', (req, res) => {
    const q = (req.query.q as string) ?? '';
    const status = req.query.status as string | undefined;
    const rows = (db as any).prepare(
      `SELECT t.id, t.ticket_no, t.user_id, t.name, t.email, t.phone, t.category, t.model, t.order_number, t.subject, t.description,
              t.status, t.admin_response, t.created_at, t.updated_at, u.name AS customer_name, u.email AS customer_email
       FROM support_tickets t
       LEFT JOIN users u ON u.id = t.user_id
       WHERE (? = '' OR t.ticket_no LIKE '%' || ? || '%' OR LOWER(t.name) LIKE LOWER('%' || ? || '%') OR LOWER(t.email) LIKE LOWER('%' || ? || '%') OR LOWER(t.subject) LIKE LOWER('%' || ? || '%'))
       AND (? IS NULL OR t.status = ?)
       ORDER BY t.created_at DESC`
    ).all(...[q, q, q, q, q, status, status]) as Array<{
      id: string; ticket_no: string; user_id: string | null; name: string; email: string; phone: string | null; category: string;
      model: string | null; order_number: string | null; subject: string; description: string; status: string; admin_response: string | null;
      created_at: string; updated_at: string; customer_name: string | null; customer_email: string | null;
    }>;
    return res.json({ tickets: rows.map((r) => ({
      id: r.id, ticketNo: r.ticket_no, userId: r.user_id, name: r.name, email: r.email, phone: r.phone, category: r.category,
      model: r.model, orderNumber: r.order_number, subject: r.subject, description: r.description, status: r.status,
      adminResponse: r.admin_response, createdAt: r.created_at, updatedAt: r.updated_at, customerName: r.customer_name, customerEmail: r.customer_email,
    })) });
  });

  router.patch('/tickets/:id', (req, res) => {
    const parsed = ticketSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.flatten().fieldErrors, status: 400 });
    }
    const existing = (db as any).prepare('SELECT id FROM support_tickets WHERE id = ?').get(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Ticket not found', status: 404 });
    }
    const fields: string[] = [];
    const values: unknown[] = [];
    if (parsed.data.status !== undefined) {
      fields.push('status = ?');
      values.push(parsed.data.status);
    }
    if (parsed.data.adminResponse !== undefined) {
      fields.push('admin_response = ?');
      values.push(parsed.data.adminResponse);
    }
    fields.push('updated_at = ?');
    values.push(now());
    values.push(req.params.id);
    (db as any).prepare(`UPDATE support_tickets SET ${fields.join(', ')} WHERE id = ?`).run(...values);
    return res.json({ ok: true });
  });

  router.get('/faqs', (_req, res) => {
    const rows = (db as any).prepare('SELECT * FROM faqs ORDER BY sort_order ASC, id ASC').all() as any[];
    return res.json({ faqs: rows.map((r) => ({ id: r.id, question: r.question, answer: r.answer, sortOrder: r.sort_order, active: Boolean(r.active) })) });
  });

  router.post('/faqs', (req, res) => {
    const schema = z.object({
      question: z.string().trim().min(1, 'Question is required'),
      answer: z.string().trim().min(1, 'Answer is required'),
      sortOrder: z.coerce.number().int().optional(),
      active: z.boolean().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.flatten().fieldErrors, status: 400 });
    }
    const id = uid();
    (db as any).prepare('INSERT INTO faqs (id, question, answer, sort_order, active) VALUES (?, ?, ?, ?, ?)').run(
      id, parsed.data.question, parsed.data.answer, parsed.data.sortOrder ?? 0, parsed.data.active ?? true ? 1 : 0
    );
    const row = (db as any).prepare('SELECT * FROM faqs WHERE id = ?').get(id) as any;
    return res.status(201).json({ faq: { id: row.id, question: row.question, answer: row.answer, sortOrder: row.sort_order, active: Boolean(row.active) } });
  });

  router.put('/faqs/:id', (req, res) => {
    const schema = z.object({
      question: z.string().trim().min(1).optional(),
      answer: z.string().trim().min(1).optional(),
      sortOrder: z.coerce.number().int().optional(),
      active: z.boolean().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.flatten().fieldErrors, status: 400 });
    }
    const existing = (db as any).prepare('SELECT id FROM faqs WHERE id = ?').get(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'FAQ not found', status: 404 });
    }
    const fields: string[] = [];
    const values: unknown[] = [];
    if (parsed.data.question !== undefined) { fields.push('question = ?'); values.push(parsed.data.question); }
    if (parsed.data.answer !== undefined) { fields.push('answer = ?'); values.push(parsed.data.answer); }
    if (parsed.data.sortOrder !== undefined) { fields.push('sort_order = ?'); values.push(parsed.data.sortOrder); }
    if (parsed.data.active !== undefined) { fields.push('active = ?'); values.push(parsed.data.active ? 1 : 0); }
    values.push(req.params.id);
    (db as any).prepare(`UPDATE faqs SET ${fields.join(', ')} WHERE id = ?`).run(...values);
    const row = (db as any).prepare('SELECT * FROM faqs WHERE id = ?').get(req.params.id) as any;
    return res.json({ faq: { id: row.id, question: row.question, answer: row.answer, sortOrder: row.sort_order, active: Boolean(row.active) } });
  });

  router.delete('/faqs/:id', (req, res) => {
    const existing = (db as any).prepare('SELECT id FROM faqs WHERE id = ?').get(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'FAQ not found', status: 404 });
    }
    (db as any).prepare('DELETE FROM faqs WHERE id = ?').run(req.params.id);
    return res.json({ ok: true });
  });

  router.post('/upload', upload.single('image'), (req, res) => {
    if (!req.file) {
      return res.status(400).json({ error: 'No image file provided', status: 400 });
    }
    const url = `/uploads/${req.file.filename}`;
    return res.status(201).json({ url });
  });

  return router;
}

