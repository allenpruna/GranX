import { Router } from 'express';
import { z } from 'zod';
import { DatabaseSync } from 'node:sqlite';
import { requireAuth } from '../auth';

const router = Router();

const orderSchema = z.object({
  paymentMethod: z.enum(['cod', 'bank', 'wallet']),
  recipient: z.string().trim().min(1, 'Recipient name is required'),
  phone: z.string().trim().min(1, 'Phone number is required'),
  line1: z.string().trim().min(1, 'Address line 1 is required'),
  line2: z.string().optional(),
  city: z.string().trim().min(1, 'City is required'),
  state: z.string().trim().min(1, 'State/Province is required'),
  postal: z.string().trim().min(1, 'Postal code is required'),
  country: z.string().trim().min(1, 'Country is required'),
  saveAddress: z.boolean().optional(),
});

function generateOrderNumber() {
  const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const random = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `GX-${date}-${random}`;
}

function fetchOrderItems(db: DatabaseSync, orderId: string) {
  return (db as any).prepare(
    `SELECT id, product_id, variant_id, product_name, variant_label, unit_price, quantity, line_total FROM order_items WHERE order_id = ? ORDER BY id`
  ).all(orderId) as Array<{
    id: string; product_id: string | null; variant_id: string | null; product_name: string; variant_label: string;
    unit_price: number; quantity: number; line_total: number;
  }>;
}

function toOrderRow(db: DatabaseSync, row: any) {
  return {
    id: row.id,
    orderNumber: row.order_number,
    userId: row.user_id,
    status: row.status,
    subtotal: row.subtotal,
    shipping: row.shipping,
    tax: row.tax,
    total: row.total,
    paymentMethod: row.payment_method,
    paymentNote: row.payment_note,
    recipient: row.recipient,
    phone: row.phone,
    address: row.address ? JSON.parse(row.address) : null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    items: fetchOrderItems(db, row.id),
  };
}

export default function orderRoutes(db: DatabaseSync) {
  router.use(requireAuth(db));

  router.post('/', (req, res) => {
    const parsed = orderSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.flatten().fieldErrors, status: 400 });
    }
    const userId = (req as any).user.id;
    const { paymentMethod, saveAddress, ...addressFields } = parsed.data;

    const cart = getCartSnapshot(db, userId);
    if (cart.items.length === 0) {
      return res.status(400).json({ error: 'Your cart is empty', status: 400 });
    }

    for (const item of cart.items) {
      if (!item.available || item.quantity > item.maxQuantity) {
        return res.status(409).json({
          error: `${item.productName} is no longer available in the requested quantity`,
          status: 409,
          productId: item.productId,
          variantId: item.variantId,
          available: item.maxQuantity,
        });
      }
    }

    const subtotal = cart.items.reduce((sum, item) => sum + item.lineTotal, 0);
    const shipping = 0;
    const tax = 0;
    const total = subtotal + shipping + tax;
    const orderNumber = generateOrderNumber();

    let orderId: string;
    try {
      orderId = transactionInsert(db, () => {
        const id = crypto.randomUUID();
        const now = new Date().toISOString();
        (db as any).prepare(
          `INSERT INTO orders (id, order_number, user_id, status, subtotal, shipping, tax, total, payment_method, payment_note, recipient, phone, address, created_at, updated_at)
           VALUES (?, ?, ?, 'pending', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        ).run(
          id, orderNumber, userId, subtotal, shipping, tax, total, paymentMethod,
          paymentMethod === 'cod' ? null : 'Pending manual payment verification',
          addressFields.recipient, addressFields.phone, JSON.stringify(addressFields), now, now
        );
        for (const item of cart.items) {
          const changes = (db as any).prepare(
            `UPDATE variants SET stock = stock - ? WHERE id = ? AND stock >= ?`
          ).run(item.quantity, item.variantId, item.quantity);
          if (changes.changes !== 1) {
            throw new Error(`Insufficient stock for ${item.productName}`);
          }
          (db as any).prepare(
            `INSERT INTO order_items (id, order_id, product_id, variant_id, product_name, variant_label, unit_price, quantity, line_total)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
          ).run(
            crypto.randomUUID(), id, item.productId, item.variantId, item.productName,
            `${item.variant.storage} · ${item.variant.color}${item.variant.ram ? ` · ${item.variant.ram} RAM` : ''}`,
            item.unitPrice, item.quantity, item.lineTotal
          );
        }
        (db as any).prepare('DELETE FROM cart_items WHERE cart_id = ?').run(getCartId(db, userId));
        return id;
      });
    } catch (error: any) {
      return res.status(409).json({ error: error.message || 'Unable to place order', status: 409 });
    }

    if (saveAddress) {
      const hasDefault = (db as any).prepare('SELECT id FROM addresses WHERE user_id = ? AND is_default = 1').get(userId);
      (db as any).prepare(
        `INSERT INTO addresses (id, user_id, label, recipient, phone, line1, line2, city, state, postal, country, is_default, created_at)
         VALUES (?, ?, 'Home', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        crypto.randomUUID(), userId, addressFields.recipient, addressFields.phone, addressFields.line1,
        addressFields.line2 ?? null, addressFields.city, addressFields.state, addressFields.postal,
        addressFields.country, hasDefault ? 0 : 1, new Date().toISOString()
      );
    }

    const row = (db as any).prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
    return res.status(201).json({ order: toOrderRow(db, row) });
  });

  router.get('/:idOrNumber', (req, res) => {
    const user = (req as any).user;
    const row = (db as any).prepare(
      `SELECT * FROM orders WHERE id = ? OR order_number = ?`
    ).get(req.params.idOrNumber, req.params.idOrNumber) as any | undefined;
    if (!row) {
      return res.status(404).json({ error: 'Order not found', status: 404 });
    }
    if (user.role !== 'admin' && row.user_id !== user.id) {
      return res.status(403).json({ error: 'Forbidden', status: 403 });
    }
    return res.json({ order: toOrderRow(db, row) });
  });

  return router;
}

function getCartSnapshot(db: DatabaseSync, userId: string) {
  const cartIdRow = (db as any).prepare('SELECT id FROM carts WHERE user_id = ?').get(userId) as { id: string } | undefined;
  if (!cartIdRow) return { items: [] };
  const rows = (db as any).prepare(
    `SELECT ci.quantity, v.id AS variant_id, v.product_id, v.storage, v.ram, v.color, v.price, v.stock, v.active, p.status AS product_status,
            p.name AS product_name
     FROM cart_items ci
     JOIN variants v ON v.id = ci.variant_id
     JOIN products p ON p.id = v.product_id
     WHERE ci.cart_id = ?`
  ).all(cartIdRow.id) as Array<{
    quantity: number; variant_id: string; product_id: string; storage: string; ram: string | null; color: string;
    price: number; stock: number; active: number; product_status: string; product_name: string;
  }>;
  const items = rows.map((row) => ({
    productId: row.product_id,
    variantId: row.variant_id,
    productName: row.product_name,
    variant: {
      id: row.variant_id,
      productId: row.product_id,
      storage: row.storage,
      ram: row.ram,
      color: row.color,
      price: row.price,
      stock: row.stock,
      sku: null,
      active: Boolean(row.active),
    },
    quantity: row.quantity,
    unitPrice: row.price,
    lineTotal: Math.round((row.price * row.quantity) * 100) / 100,
    available: row.product_status === 'active' && row.active === 1 && row.stock > 0,
    maxQuantity: row.stock,
  }));
  return { items };
}

function getCartId(db: DatabaseSync, userId: string) {
  const row = (db as any).prepare('SELECT id FROM carts WHERE user_id = ?').get(userId) as { id: string } | undefined;
  return row?.id;
}

function transactionInsert(db: DatabaseSync, fn: () => string): string {
  (db as any).exec('BEGIN');
  try {
    const id = fn();
    (db as any).exec('COMMIT');
    return id;
  } catch (error) {
    try { (db as any).exec('ROLLBACK'); } catch { /* ignore */ }
    throw error;
  }
}

