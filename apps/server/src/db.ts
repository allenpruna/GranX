import bcrypt from 'bcryptjs';
import { DatabaseSync } from 'node:sqlite';

export function createDb(dbPath: string): DatabaseSync {
  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA busy_timeout = 5000');
  db.exec('PRAGMA journal_mode = WAL');
  db.exec('PRAGMA foreign_keys = ON');
  return db;
}

function transaction<T>(db: DatabaseSync, fn: () => T): T {
  (db as any).exec('BEGIN');
  try {
    const result = fn();
    (db as any).exec('COMMIT');
    return result;
  } catch (error) {
    try { (db as any).exec('ROLLBACK'); } catch { /* ignore rollback errors */ }
    throw error;
  }
}

export interface AppUser {
  id: string;
  name: string;
  email: string;
  role: 'customer' | 'admin';
  phone: string | null;
  isActive: boolean;
  createdAt: string;
}

export interface ProductRow {
  id: string;
  name: string;
  brand: string;
  description: string;
  category: string;
  imageUrl: string;
  images: string[];
  specs: Record<string, string>;
  warranty: string;
  basePrice: number;
  discountPrice: number | null;
  featured: boolean;
  bestSeller: boolean;
  isNew: boolean;
  status: 'active' | 'out_of_stock' | 'hidden';
  rating: number;
  reviewsCount: number;
  createdAt: string;
  updatedAt: string;
  minPrice: number | null;
  maxPrice: number | null;
  stock: number;
  variantCount: number;
  variants: VariantRow[];
}

export interface VariantRow {
  id: string;
  productId: string;
  storage: string;
  ram: string | null;
  color: string;
  price: number;
  stock: number;
  sku: string | null;
  active?: boolean;
}

export interface CartItemRow {
  id: string;
  cartId: string;
  variantId: string;
  quantity: number;
  variant: VariantRow;
  product: Pick<ProductRow, 'id' | 'name' | 'brand' | 'imageUrl'>;
}

export interface OrderRow {
  id: string;
  orderNumber: string;
  userId: string;
  status: string;
  subtotal: number;
  shipping: number;
  tax: number;
  total: number;
  paymentMethod: string;
  recipient: string | null;
  phone: string | null;
  address: Record<string, unknown> | null;
  createdAt: string;
  updatedAt: string;
  items: OrderItemRow[];
}

export interface OrderItemRow {
  id: string;
  orderId: string;
  productId: string | null;
  variantId: string | null;
  productName: string;
  variantLabel: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface SupportTicketRow {
  id: string;
  ticketNo: string;
  userId: string | null;
  name: string;
  email: string;
  phone: string | null;
  category: string;
  model: string | null;
  orderNumber: string | null;
  subject: string;
  description: string;
  status: string;
  adminResponse: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface FaqRow {
  id: string;
  question: string;
  answer: string;
  sortOrder: number;
  active: boolean;
}

function now() {
  return new Date().toISOString();
}

function uid() {
  return crypto.randomUUID();
}

export function ensureSchema(db: DatabaseSync) {
  (db as any).exec(`
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('customer','admin')),
      phone TEXT,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      last_login_at TEXT
    );

    CREATE TABLE IF NOT EXISTS addresses (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      label TEXT NOT NULL DEFAULT 'Home',
      recipient TEXT NOT NULL,
      phone TEXT NOT NULL,
      line1 TEXT NOT NULL,
      line2 TEXT,
      city TEXT NOT NULL,
      state TEXT NOT NULL,
      postal TEXT NOT NULL,
      country TEXT NOT NULL DEFAULT 'US',
      is_default INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      brand TEXT NOT NULL,
      description TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'Smartphone',
      image_url TEXT NOT NULL,
      images TEXT NOT NULL DEFAULT '[]',
      specs TEXT NOT NULL DEFAULT '{}',
      warranty TEXT NOT NULL DEFAULT '',
      base_price REAL NOT NULL DEFAULT 0,
      discount_price REAL,
      featured INTEGER NOT NULL DEFAULT 0,
      best_seller INTEGER NOT NULL DEFAULT 0,
      is_new INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','out_of_stock','hidden')),
      rating REAL NOT NULL DEFAULT 0,
      reviews_count INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS variants (
      id TEXT PRIMARY KEY,
      product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      storage TEXT NOT NULL,
      ram TEXT,
      color TEXT NOT NULL,
      price REAL NOT NULL DEFAULT 0,
      stock INTEGER NOT NULL DEFAULT 0,
      sku TEXT UNIQUE,
      active INTEGER NOT NULL DEFAULT 1,
      UNIQUE (product_id, storage, ram, color)
    );

    CREATE TABLE IF NOT EXISTS carts (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS cart_items (
      id TEXT PRIMARY KEY,
      cart_id TEXT NOT NULL REFERENCES carts(id) ON DELETE CASCADE,
      variant_id TEXT NOT NULL REFERENCES variants(id) ON DELETE CASCADE,
      quantity INTEGER NOT NULL DEFAULT 1,
      UNIQUE (cart_id, variant_id)
    );

    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      order_number TEXT NOT NULL UNIQUE,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      status TEXT NOT NULL DEFAULT 'pending',
      subtotal REAL NOT NULL DEFAULT 0,
      shipping REAL NOT NULL DEFAULT 0,
      tax REAL NOT NULL DEFAULT 0,
      total REAL NOT NULL DEFAULT 0,
      payment_method TEXT NOT NULL,
      payment_note TEXT,
      recipient TEXT,
      phone TEXT,
      address TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id TEXT PRIMARY KEY,
      order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      product_id TEXT REFERENCES products(id) ON DELETE SET NULL,
      variant_id TEXT REFERENCES variants(id) ON DELETE SET NULL,
      product_name TEXT NOT NULL,
      variant_label TEXT NOT NULL,
      unit_price REAL NOT NULL DEFAULT 0,
      quantity INTEGER NOT NULL DEFAULT 1,
      line_total REAL NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS support_tickets (
      id TEXT PRIMARY KEY,
      ticket_no TEXT NOT NULL UNIQUE,
      user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT,
      category TEXT NOT NULL,
      model TEXT,
      order_number TEXT,
      subject TEXT NOT NULL,
      description TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'open',
      admin_response TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS faqs (
      id TEXT PRIMARY KEY,
      question TEXT NOT NULL,
      answer TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0,
      active INTEGER NOT NULL DEFAULT 1
    );

    CREATE INDEX IF NOT EXISTS idx_products_brand ON products(brand);
    CREATE INDEX IF NOT EXISTS idx_products_status ON products(status);
    CREATE INDEX IF NOT EXISTS idx_variants_product ON variants(product_id);
    CREATE INDEX IF NOT EXISTS idx_cart_items_cart ON cart_items(cart_id);
    CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);
    CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);
    CREATE INDEX IF NOT EXISTS idx_support_user ON support_tickets(user_id);
  `);
}

function hashPassword(password: string) {
  return bcrypt.hashSync(password, 12);
}

export function seedDatabase(db: DatabaseSync) {
  const userCount = (db as any).prepare('SELECT COUNT(*) AS n FROM users').get() as { n: number };
  if (userCount.n > 0) return;

  const nowIso = now();
  const adminId = uid();
  const customerId = uid();

  (db as any).prepare(
    `INSERT INTO users (id, name, email, password_hash, role, phone, is_active, created_at) VALUES (?, ?, ?, ?, ?, ?, 1, ?)`
  ).run(
    adminId,
    'GranX Administrator',
    'admin@granx.store',
    hashPassword('Admin123!'),
    'admin',
    '+1 555-0100',
    nowIso
  );
  (db as any).prepare(
    `INSERT INTO users (id, name, email, password_hash, role, phone, is_active, created_at) VALUES (?, ?, ?, ?, ?, ?, 1, ?)`
  ).run(
    customerId,
    'Alex Rivera',
    'demo@granx.store',
    hashPassword('Customer123!'),
    'customer',
    '+1 555-0101',
    nowIso
  );

  (db as any).prepare(`INSERT INTO carts (id, user_id, created_at) VALUES (?, ?, ?)`).run(uid(), adminId, nowIso);
  (db as any).prepare(`INSERT INTO carts (id, user_id, created_at) VALUES (?, ?, ?)`).run(uid(), customerId, nowIso);

  seedFaqs(db);
  seedProducts(db, nowIso);
  seedOrders(db, customerId, nowIso);
  seedSupport(db, customerId, nowIso);
}

function seedFaqs(db: DatabaseSync) {
  const faqs: FaqRow[] = [
    {
      id: uid(),
      question: 'Are all smartphones sold on GranX authentic?',
      answer: 'Yes. Every device is sourced directly from manufacturers or authorized distributors and ships with official packaging and warranty documentation.',
      sortOrder: 1,
      active: true,
    },
    {
      id: uid(),
      question: 'How long is the warranty period?',
      answer: 'All new smartphones include a 12-month manufacturer warranty. Select products offer extended warranty options at checkout.',
      sortOrder: 2,
      active: true,
    },
    {
      id: uid(),
      question: 'How can I request a repair?',
      answer: 'Submit a Repair Request through the Support page with your order number and device details. Our team will respond with service-center options and shipping instructions.',
      sortOrder: 3,
      active: true,
    },
    {
      id: uid(),
      question: 'Where can I find your authorized service centers?',
      answer: 'Authorized service centers are listed on the Support page. You can also contact customer support for the nearest location.',
      sortOrder: 4,
      active: true,
    },
    {
      id: uid(),
      question: 'How can I track my order?',
      answer: 'Sign in to your Account Dashboard and open any order to view its status and estimated delivery date.',
      sortOrder: 5,
      active: true,
    },
    {
      id: uid(),
      question: 'Can I cancel or return my order?',
      answer: 'Orders can be cancelled while in Pending status from your Account Dashboard. Returns are accepted within 14 days of delivery for unused devices in original packaging.',
      sortOrder: 6,
      active: true,
    },
    {
      id: uid(),
      question: 'What payment methods are accepted?',
      answer: 'We accept Cash on Delivery, Manual Bank Transfer, and Manual E-Wallet Payment. Orders are processed after payment confirmation for non-COD methods.',
      sortOrder: 7,
      active: true,
    },
  ];
  const insert = (db as any).prepare(
    `INSERT INTO faqs (id, question, answer, sort_order, active) VALUES (?, ?, ?, ?, ?)`
  );
  for (const f of faqs) insert.run(f.id, f.question, f.answer, f.sortOrder, f.active ? 1 : 0);
}

function seedProducts(db: DatabaseSync, nowIso: string) {
  const products: ProductRow[] = [
  {
    id: 'g1', name: 'GranXInfinite', brand: 'GranX', category: 'Smartphone',
    description: 'Flagship smartphone with a fluid edge-to-edge display, all-day battery, and a pro-grade camera system.',
    imageUrl: '/images/products/GranXInfinite.png',
    images: ['/images/products/GranXInfinite.png'],
    specs: {
      Display: '6.8" AMOLED, 120Hz',
      Processor: 'GranX Octa-core',
      RAM: '12 GB',
      Storage: '256 GB',
      Camera: '50 MP Main + 12 MP Ultra Wide',
      Battery: '5000 mAh, 67 W wired charging',
      Connectivity: '5G, Wi-Fi 7, Bluetooth 5.4, USB-C',
      Dimensions: '162 x 75 x 8.2 mm, 198 g',
    },
    warranty: '12-month limited manufacturer warranty.',
    basePrice: 999, discountPrice: null, featured: true, bestSeller: false, isNew: true, status: 'active',
    rating: 4.7, reviewsCount: 0, createdAt: nowIso, updatedAt: nowIso,
    minPrice: 999, maxPrice: 999, stock: 25, variantCount: 1,
    variants: [
      { id: 'vg1', productId: 'g1', storage: '256 GB', ram: '12 GB', color: 'Titanium Black', price: 999, stock: 25, sku: 'GX-GRANXINFINITE-256-12-TITANIUM' },
    ],
  },
  {
    id: 'g2', name: 'GranXPhone', brand: 'GranX', category: 'Smartphone',
    description: 'Everyday smartphone with a bright display, long battery life, and clean software.',
    imageUrl: '/images/products/GranXPhone.png',
    images: ['/images/products/GranXPhone.png'],
    specs: {
      Display: '6.7" AMOLED, 120Hz',
      Processor: 'GranX Octa-core',
      RAM: '8 GB',
      Storage: '128 GB',
      Camera: '108 MP Main + 8 MP Ultra Wide',
      Battery: '5000 mAh, 45 W wired charging',
      Connectivity: '5G, Wi-Fi 6, Bluetooth 5.3, USB-C',
      Dimensions: '160 x 74 x 8.1 mm, 185 g',
    },
    warranty: '12-month limited manufacturer warranty.',
    basePrice: 699, discountPrice: null, featured: true, bestSeller: false, isNew: false, status: 'active',
    rating: 4.4, reviewsCount: 0, createdAt: nowIso, updatedAt: nowIso,
    minPrice: 699, maxPrice: 699, stock: 40, variantCount: 1,
    variants: [
      { id: 'vg2', productId: 'g2', storage: '128 GB', ram: '8 GB', color: 'Ocean Blue', price: 699, stock: 40, sku: 'GX-GRANXPHONE-128-8-OCEAN' },
    ],
  },
  {
    id: 'g3', name: 'GranpadX', brand: 'GranX', category: 'Tablet',
    description: 'Versatile tablet for work, streaming, and creativity, with a vivid display and all-day battery.',
    imageUrl: '/images/products/GranpadX.png',
    images: ['/images/products/GranpadX.png'],
    specs: {
      Display: '11.5" OLED, 120Hz',
      Processor: 'GranX Octa-core',
      RAM: '8 GB',
      Storage: '128 GB',
      Camera: '13 MP Main + 5 MP Ultra Wide',
      Battery: '8000 mAh, 45 W wired charging',
      Connectivity: 'Wi-Fi 7, Bluetooth 5.4, USB-C',
      Dimensions: '254 x 173 x 7.5 mm, 580 g',
    },
    warranty: '12-month limited manufacturer warranty.',
    basePrice: 749, discountPrice: null, featured: true, bestSeller: false, isNew: false, status: 'active',
    rating: 4.6, reviewsCount: 0, createdAt: nowIso, updatedAt: nowIso,
    minPrice: 749, maxPrice: 749, stock: 30, variantCount: 1,
    variants: [
      { id: 'vg3', productId: 'g3', storage: '128 GB', ram: '8 GB', color: 'Graphite', price: 749, stock: 30, sku: 'GX-GRANPADX-128-8-GRAPHITE' },
    ],
  },
  {
    id: 'g4', name: 'GranXFold', brand: 'GranX', category: 'Foldable',
    description: 'Foldable smartphone with a compact closed size and a large inner display for multitasking.',
    imageUrl: '/images/products/GranXFold.png',
    images: ['/images/products/GranXFold.png'],
    specs: {
      Display: '7.9" Inner Foldable + 6.3" Outer, 120Hz',
      Processor: 'GranX Octa-core',
      RAM: '12 GB',
      Storage: '512 GB',
      Camera: '50 MP Main + 12 MP Ultra Wide + 10 MP Telephoto',
      Battery: '4600 mAh, 66 W wired charging',
      Connectivity: '5G, Wi-Fi 7, Bluetooth 5.4, USB-C',
      Dimensions: '160 x 79 x 14.5 mm (closed), 285 g',
    },
    warranty: '12-month limited manufacturer warranty. Fold durability checks recommended.',
    basePrice: 1799, discountPrice: null, featured: true, bestSeller: false, isNew: true, status: 'active',
    rating: 4.8, reviewsCount: 0, createdAt: nowIso, updatedAt: nowIso,
    minPrice: 1799, maxPrice: 1799, stock: 10, variantCount: 1,
    variants: [
      { id: 'vg4', productId: 'g4', storage: '512 GB', ram: '12 GB', color: 'Titanium', price: 1799, stock: 10, sku: 'GX-GRANXFOLD-512-12-TITANIUM' },
    ],
  },
  ];

  const insertProduct = (db as any).prepare(
    `INSERT INTO products (id, name, brand, description, category, image_url, images, specs, warranty, base_price, discount_price, featured, best_seller, is_new, status, rating, reviews_count, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  const insertVariant = (db as any).prepare(
    `INSERT INTO variants (id, product_id, storage, ram, color, price, stock, sku, active) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)`
  );

  for (const product of products) {
    insertProduct.run(
      product.id, product.name, product.brand, product.description, product.category, product.imageUrl,
      JSON.stringify(product.images), JSON.stringify(product.specs), product.warranty,
      product.basePrice, product.discountPrice ?? null,
      product.featured ? 1 : 0, product.bestSeller ? 1 : 0, product.isNew ? 1 : 0, product.status,
      product.rating, product.reviewsCount, product.createdAt, product.updatedAt
    );
    for (const variant of product.variants) {
      insertVariant.run(
        variant.id, variant.productId, variant.storage, variant.ram ?? null, variant.color,
        variant.price, variant.stock, variant.sku
      );
    }
  }
}

function seedOrders(db: DatabaseSync, customerId: string, nowIso: string) {
  const insertOrder = (db as any).prepare(
    `INSERT INTO orders (id, order_number, user_id, status, subtotal, shipping, tax, total, payment_method, payment_note, recipient, phone, address, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  const insertItem = (db as any).prepare(
    `INSERT INTO order_items (id, order_id, product_id, variant_id, product_name, variant_label, unit_price, quantity, line_total)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );

  const orders: Array<{
    number: string; status: string; subtotal: number; method: string; note: string | null;
    recipient: string; phone: string; address: Record<string, unknown>; items: Array<{
      productId: string | null; variantId: string | null; productName: string; variantLabel: string; unitPrice: number; qty: number;
    }>;
  }> = [
    {
      number: 'GX-20261101-A1B2', status: 'delivered', subtotal: 1698, method: 'cod', note: null,
      recipient: 'Alex Rivera', phone: '+1 555-0101',
      address: { line1: '210 Granville Street', line2: 'Apt 4B', city: 'San Francisco', state: 'CA', postal: '94103', country: 'US' },
      items: [
        { productId: 'g1', variantId: null, productName: 'GranXInfinite', variantLabel: '256 GB · Titanium Black · 12 GB RAM', unitPrice: 999, qty: 1 },
        { productId: 'g2', variantId: null, productName: 'GranXPhone', variantLabel: '128 GB · Ocean Blue · 8 GB RAM', unitPrice: 699, qty: 1 },
      ],
    },
    {
      number: 'GX-20261115-C3D4', status: 'shipped', subtotal: 749, method: 'bank', note: 'Awaiting bank transfer confirmation',
      recipient: 'Alex Rivera', phone: '+1 555-0101',
      address: { line1: '210 Granville Street', line2: 'Apt 4B', city: 'San Francisco', state: 'CA', postal: '94103', country: 'US' },
      items: [
        { productId: 'g3', variantId: null, productName: 'GranpadX', variantLabel: '128 GB · Graphite · 8 GB RAM', unitPrice: 749, qty: 1 },
      ],
    },
  ];

  transaction(db, () => {
    for (const o of orders) {
      const id = uid();
      insertOrder.run(
        id, o.number, customerId, o.status, o.subtotal, 0, 0, o.subtotal, o.method, o.note,
        o.recipient, o.phone, JSON.stringify(o.address), nowIso, nowIso
      );
      for (const item of o.items) {
        insertItem.run(uid(), id, item.productId, item.variantId, item.productName, item.variantLabel, item.unitPrice, item.qty, item.unitPrice * item.qty);
      }
    }
  });
}

function seedSupport(db: DatabaseSync, customerId: string, nowIso: string) {
  const insert = (db as any).prepare(
    `INSERT INTO support_tickets (id, ticket_no, user_id, name, email, phone, category, model, order_number, subject, description, status, admin_response, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  const tickets = [
    {
      ticketNo: 'TK-20261020-001', userId: customerId, name: 'Alex Rivera', email: 'demo@granx.store', phone: '+1 555-0101',
      category: 'Repair Request', model: 'GranXInfinite', orderNumber: 'GX-20261101-A1B2',
      subject: 'Screen crack after minor drop',
      description: 'The top-left corner of my GranXInfinite screen cracked after a minor drop. Device still powers on. Please advise on repair options.',
      status: 'open', response: null,
    },
    {
      ticketNo: 'TK-20261105-002', userId: customerId, name: 'Alex Rivera', email: 'demo@granx.store', phone: '+1 555-0101',
      category: 'Warranty Inquiry', model: 'GranXPhone', orderNumber: null,
      subject: 'Warranty coverage for battery replacement',
      description: 'Is battery degradation covered under the 12-month warranty for the GranXPhone purchased last month?',
      status: 'pending', response: 'Battery wear from normal use is not covered, but manufacturing defects within 12 months are eligible for service.',
    },
    {
      ticketNo: 'TK-20261120-003', userId: customerId, name: 'Alex Rivera', email: 'demo@granx.store', phone: '+1 555-0101',
      category: 'Order Assistance', model: 'GranpadX', orderNumber: 'GX-20261115-C3D4',
      subject: 'Change delivery address',
      description: 'I recently moved. Can the shipping address for order GX-20261115-C3D4 be updated before it ships?',
      status: 'resolved', response: 'Address updated to your new San Francisco address. The order will ship there.',
    },
  ];
  for (const t of tickets) {
    insert.run(t.ticketNo, t.ticketNo, t.userId, t.name, t.email, t.phone, t.category, t.model, t.orderNumber, t.subject, t.description, t.status, t.response, nowIso, nowIso);
  }
}

