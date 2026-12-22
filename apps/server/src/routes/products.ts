import { Router } from 'express';
import { DatabaseSync } from 'node:sqlite';
import { ProductRow, VariantRow } from '../db';

const router = Router();

function toMoney(value: number | null): number | null {
  return value == null ? null : Math.round(value * 100) / 100;
}

function fetchVariants(db: DatabaseSync, productId: string): VariantRow[] {
  return (db as any).prepare(
    `SELECT id, product_id, storage, ram, color, price, stock, sku, active FROM variants WHERE product_id = ? ORDER BY CAST(price AS REAL) ASC, storage ASC, color ASC`
  ).all(productId) as VariantRow[];
}

function buildProductList(params: Record<string, unknown>): { whereSql: string; values: unknown[] } {
  const values: unknown[] = [];
  const conditions: string[] = ["p.status != 'hidden'"];

  const add = (sql: string, ...vals: unknown[]) => {
    conditions.push(sql);
    vals.forEach((v) => values.push(v));
  };

  const q = params.q as string | undefined;
  if (q) {
    add(`(LOWER(p.name) LIKE LOWER(?) OR LOWER(p.brand) LIKE LOWER(?) OR LOWER(p.description) LIKE LOWER(?))`, `%${q}%`, `%${q}%`, `%${q}%`);
  }
  const brand = params.brand as string | undefined;
  if (brand) add('p.brand = ?', brand);
  const storage = params.storage as string | undefined;
  if (storage) {
    add('EXISTS (SELECT 1 FROM variants v WHERE v.product_id = p.id AND v.active = 1 AND v.storage = ?)', storage);
  }
  const ram = params.ram as string | undefined;
  if (ram) {
    add('EXISTS (SELECT 1 FROM variants v WHERE v.product_id = p.id AND v.active = 1 AND v.ram = ?)', ram);
  }
  const minPrice = params.minPrice == null ? undefined : Number(params.minPrice);
  const maxPrice = params.maxPrice == null ? undefined : Number(params.maxPrice);
  if (minPrice !== undefined && !Number.isNaN(minPrice) && maxPrice !== undefined && !Number.isNaN(maxPrice)) {
    add('EXISTS (SELECT 1 FROM variants v WHERE v.product_id = p.id AND v.active = 1 AND v.price >= ? AND v.price <= ?)', minPrice, maxPrice);
  } else if (minPrice !== undefined && !Number.isNaN(minPrice)) {
    add('EXISTS (SELECT 1 FROM variants v WHERE v.product_id = p.id AND v.active = 1 AND v.price >= ?)', minPrice);
  } else if (maxPrice !== undefined && !Number.isNaN(maxPrice)) {
    add('EXISTS (SELECT 1 FROM variants v WHERE v.product_id = p.id AND v.active = 1 AND v.price <= ?)', maxPrice);
  }
  const availability = params.availability as string | undefined;
  if (availability === 'available') {
    add("p.status = 'active' AND EXISTS (SELECT 1 FROM variants v WHERE v.product_id = p.id AND v.active = 1 AND v.stock > 0)");
  } else if (availability === 'out_of_stock') {
    add("(p.status = 'out_of_stock' OR (p.status = 'active' AND NOT EXISTS (SELECT 1 FROM variants v WHERE v.product_id = p.id AND v.active = 1 AND v.stock > 0)))");
  }
  if (params.newArrivals === 'true') add('p.is_new = 1');
  if (params.bestSellers === 'true') add('p.best_seller = 1');

  return { whereSql: conditions.join(' AND '), values };
}

const sortMap: Record<string, string> = {
  featured: "p.featured DESC, p.created_at DESC",
  price_asc: "COALESCE(min_price, 999999999) ASC, p.created_at DESC",
  price_desc: "COALESCE(max_price, 0) DESC, p.created_at DESC",
  newest: "p.created_at DESC",
  best_selling: "p.best_seller DESC, p.created_at DESC",
  name: "LOWER(p.name) ASC",
};

export default function productRoutes(db: DatabaseSync) {
  router.get('/filters', (_req, res) => {
    const brands = (db as any).prepare(
      `SELECT DISTINCT brand FROM products WHERE status != 'hidden' ORDER BY brand`
    ).all() as { brand: string }[];
    const storages = (db as any).prepare(
      `SELECT DISTINCT v.storage FROM variants v JOIN products p ON p.id = v.product_id WHERE v.active = 1 AND p.status != 'hidden' ORDER BY v.storage`
    ).all() as { storage: string }[];
    const rams = (db as any).prepare(
      `SELECT DISTINCT v.ram FROM variants v JOIN products p ON p.id = v.product_id WHERE v.active = 1 AND p.status != 'hidden' AND v.ram IS NOT NULL ORDER BY v.ram`
    ).all() as { ram: string }[];
    const range = (db as any).prepare(
      `SELECT MIN(v.price) AS minPrice, MAX(v.price) AS maxPrice FROM variants v JOIN products p ON p.id = v.product_id WHERE v.active = 1 AND p.status != 'hidden'`
    ).get() as { minPrice: number | null; maxPrice: number | null };

    return res.json({
      brands: brands.map((b) => b.brand),
      storages: storages.map((s) => s.storage),
      rams: rams.map((r) => r.ram),
      priceRange: { min: range.minPrice ?? 0, max: range.maxPrice ?? 0 },
    });
  });

  router.get('/', (req, res) => {
    const limit = Math.min(Math.max(Number(req.query.limit ?? 24), 1), 100);
    const offset = Math.max(Number(req.query.offset ?? 0), 0);
    const sort = sortMap[req.query.sort as string] ?? sortMap.featured;

    const { whereSql, values } = buildProductList(req.query as Record<string, unknown>);

    const countRow = (db as any).prepare(
      `SELECT COUNT(*) AS n FROM products p WHERE ${whereSql}`
    ).get(...values) as { n: number };

    const rows = (db as any).prepare(
      `SELECT p.id, p.name, p.brand, p.description, p.category, p.image_url, p.base_price, p.discount_price,
              p.featured, p.best_seller, p.is_new, p.status, p.rating, p.reviews_count, p.created_at,
              (SELECT MIN(v.price) FROM variants v WHERE v.product_id = p.id AND v.active = 1) AS min_price,
              (SELECT MAX(v.price) FROM variants v WHERE v.product_id = p.id AND v.active = 1) AS max_price,
              (SELECT COALESCE(SUM(v.stock), 0) FROM variants v WHERE v.product_id = p.id AND v.active = 1) AS stock,
              (SELECT COUNT(*) FROM variants v WHERE v.product_id = p.id AND v.active = 1) AS variant_count
       FROM products p
       WHERE ${whereSql}
        ORDER BY ${sort}
        LIMIT ? OFFSET ?`
    ).all(...[...values, limit, offset]);

    const products = rows.map((row: any) => {
      const product: ProductRow = {
        id: row.id,
        name: row.name,
        brand: row.brand,
        description: row.description,
        category: row.category,
        imageUrl: row.image_url,
        images: [],
        specs: {},
        warranty: '',
        basePrice: row.base_price,
        discountPrice: row.discount_price ?? null,
        featured: Boolean(row.featured),
        bestSeller: Boolean(row.best_seller),
        isNew: Boolean(row.is_new),
        status: row.status as ProductRow['status'],
        rating: row.rating,
        reviewsCount: row.reviews_count,
        createdAt: row.created_at,
        updatedAt: row.created_at,
        minPrice: toMoney(row.min_price),
        maxPrice: toMoney(row.max_price),
        stock: row.stock,
        variantCount: row.variant_count,
        variants: fetchVariants(db, row.id),
      };
      return product;
    });

    return res.json({ products, limit, offset, total: countRow.n });
  });

  router.get('/:id', (req, res) => {
    const row = (db as any).prepare('SELECT * FROM products WHERE id = ?').get(req.params.id) as any;
    if (!row) {
      return res.status(404).json({ error: 'Product not found', status: 404 });
    }
    const product: ProductRow = {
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
      status: row.status as ProductRow['status'],
      rating: row.rating,
      reviewsCount: row.reviews_count,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      minPrice: toMoney(row.min_price ?? null),
      maxPrice: toMoney(row.max_price ?? null),
      stock: row.stock ?? 0,
      variantCount: row.variant_count ?? 0,
      variants: fetchVariants(db, row.id),
    };
    return res.json({ product });
  });

  return router;
}

