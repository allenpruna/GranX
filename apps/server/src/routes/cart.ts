import { Router } from 'express';
import { z } from 'zod';
import { DatabaseSync } from 'node:sqlite';
import { requireAuth } from '../auth';

const itemSchema = z.object({
  variantId: z.string().min(1, 'Variant is required'),
  quantity: z.coerce.number().int().min(1, 'Quantity must be at least 1').max(99),
});
const updateSchema = z.object({
  quantity: z.coerce.number().int().min(1, 'Quantity must be at least 1').max(99),
});

export default function cartRoutes(db: DatabaseSync) {
  const router = Router();
  const d = db as any;

  function getCartId(userId: string) {
    let row = d.prepare('SELECT id FROM carts WHERE user_id = ?').get(userId) as { id: string } | undefined;
    if (!row) {
      const id = crypto.randomUUID();
      d.prepare('INSERT INTO carts (id, user_id, created_at) VALUES (?, ?, ?)').run(id, userId, new Date().toISOString());
      row = { id };
    }
    return row.id;
  }

  function fetchCart(userId: string) {
    const cartId = getCartId(userId);
    const rows = d.prepare(
      `SELECT ci.id AS item_id, ci.quantity, v.id AS variant_id, v.storage, v.ram, v.color, v.price, v.stock, v.sku, v.active AS variant_active,
            p.id AS product_id, p.name AS product_name, p.brand, p.image_url, p.status AS product_status
     FROM cart_items ci
     JOIN variants v ON v.id = ci.variant_id
     JOIN products p ON p.id = v.product_id
     WHERE ci.cart_id = (SELECT id FROM carts WHERE user_id = ?)
     ORDER BY ci.id`
    ).all(userId) as Array<{
    item_id: string; quantity: number; variant_id: string; storage: string; ram: string | null; color: string;
    price: number; stock: number; sku: string | null; variant_active: number; product_id: string; product_name: string; brand: string;
      image_url: string; product_status: string;
    }>;

    let itemCount = 0;
    let subtotal = 0;
    const items = rows.map((row) => {
      const lineTotal = Math.round((row.price * row.quantity) * 100) / 100;
      itemCount += row.quantity;
      subtotal += lineTotal;
      return {
        id: row.item_id,
        variantId: row.variant_id,
        productId: row.product_id,
        productName: row.product_name,
        brand: row.brand,
        imageUrl: row.image_url,
        variant: {
          id: row.variant_id,
          productId: row.product_id,
          storage: row.storage,
          ram: row.ram,
          color: row.color,
          price: row.price,
          stock: row.stock,
          sku: row.sku,
          active: Boolean(row.variant_active),
        },
        quantity: row.quantity,
        unitPrice: row.price,
        lineTotal,
        available: row.product_status === 'active' && row.variant_active === 1 && row.stock > 0,
        maxQuantity: Math.min(row.stock, 99),
      };
    });
    return { cartId, items, itemCount, subtotal: Math.round(subtotal * 100) / 100 };
  }

  router.use(requireAuth(db));

  router.get('/', (_req, res) => {
    return res.json(fetchCart((_req as any).user.id));
  });

  router.post('/items', (req, res) => {
    const parsed = itemSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.flatten().fieldErrors, status: 400 });
    }
    const { variantId, quantity } = parsed.data;
    const userId = (req as any).user.id;
    const cartId = getCartId(userId);

    const variant = d.prepare(
      `SELECT v.id, v.product_id, v.storage, v.ram, v.color, v.price, v.stock, v.sku, v.active, p.status AS product_status
       FROM variants v JOIN products p ON p.id = v.product_id WHERE v.id = ?`
    ).get(variantId) as
      | { id: string; product_id: string; storage: string; ram: string | null; color: string; price: number; stock: number; sku: string | null; active: number; product_status: string }
      | undefined;
    if (!variant) {
      return res.status(404).json({ error: 'Variant not found', status: 404 });
    }
    if (!variant.active || variant.product_status !== 'active') {
      return res.status(400).json({ error: 'This variant is not available for purchase', status: 400 });
    }

    const existing = d.prepare('SELECT quantity FROM cart_items WHERE cart_id = ? AND variant_id = ?').get(cartId, variantId) as
      | { quantity: number }
      | undefined;
    const newQuantity = (existing?.quantity ?? 0) + quantity;
    if (newQuantity > variant.stock) {
      return res.status(409).json({
        error: `Only ${variant.stock} unit(s) available in stock`,
        status: 409,
        available: variant.stock,
      });
    }

    if (existing) {
      d.prepare('UPDATE cart_items SET quantity = ? WHERE cart_id = ? AND variant_id = ?').run(newQuantity, cartId, variantId);
    } else {
      d.prepare('INSERT INTO cart_items (id, cart_id, variant_id, quantity) VALUES (?, ?, ?, ?)').run(
        crypto.randomUUID(),
        cartId,
        variantId,
        quantity
      );
    }

    return res.json(fetchCart(userId));
  });

  router.patch('/items/:itemId', (req, res) => {
    const parsed = updateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.flatten().fieldErrors, status: 400 });
    }
    const userId = (req as any).user.id;
    const cartId = getCartId(userId);
    const { quantity } = parsed.data;

    const item = d.prepare(
      `SELECT ci.id, ci.variant_id, v.stock, v.active, p.status AS product_status
       FROM cart_items ci
       JOIN variants v ON v.id = ci.variant_id
       JOIN products p ON p.id = v.product_id
       WHERE ci.id = ? AND ci.cart_id = ?`
    ).get(req.params.itemId, cartId) as
      | { id: string; variant_id: string; stock: number; active: number; product_status: string }
      | undefined;
    if (!item) {
      return res.status(404).json({ error: 'Cart item not found', status: 404 });
    }
    if (!item.active || item.product_status !== 'active') {
      return res.status(400).json({ error: 'This item is no longer available', status: 400 });
    }
    if (quantity > item.stock) {
      return res.status(409).json({ error: `Only ${item.stock} unit(s) available`, status: 409, available: item.stock });
    }

    d.prepare('UPDATE cart_items SET quantity = ? WHERE id = ?').run(quantity, item.id);
    return res.json(fetchCart(userId));
  });

  router.delete('/items/:itemId', (req, res) => {
    const userId = (req as any).user.id;
    const cartId = getCartId(userId);
    const existing = d.prepare('SELECT id FROM cart_items WHERE id = ? AND cart_id = ?').get(req.params.itemId, cartId);
    if (!existing) {
      return res.status(404).json({ error: 'Cart item not found', status: 404 });
    }
    d.prepare('DELETE FROM cart_items WHERE id = ?').run(req.params.itemId);
    return res.json(fetchCart(userId));
  });

  router.delete('/', (_req, res) => {
    const userId = (_req as any).user.id;
    const cartId = getCartId(userId);
    d.prepare('DELETE FROM cart_items WHERE cart_id = ?').run(cartId);
    return res.json(fetchCart(userId));
  });

  return router;
}
