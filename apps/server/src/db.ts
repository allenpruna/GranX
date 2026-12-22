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
      id: 'p1', name: 'Nebula Pro', brand: 'Apple', category: 'Smartphone',
      description: 'Titanium design with a 6.3-inch Super Retina XDR display, pro camera system, and all-day battery life.',
      imageUrl: '/images/products/p1.svg',
      images: ['/images/products/p1.svg', '/images/products/p1-back.svg', '/images/products/p1-detail.svg'],
      specs: {
        Display: '6.3" Super Retina XDR, 120Hz ProMotion',
        Processor: 'A18 Pro chip',
        RAM: '8 GB',
        Storage: '128 GB / 256 GB / 512 GB / 1 TB',
        Camera: '48 MP Main + 12 MP Ultra Wide + 12 MP Telephoto',
        Battery: 'Up to 23 hours video playback',
        Connectivity: '5G, Wi-Fi 7, Bluetooth 5.3, USB-C',
        Dimensions: '147.6 x 71.5 x 8.25 mm, 191 g',
      },
      warranty: '12-month limited manufacturer warranty. Screen damage not covered.',
      basePrice: 1199, discountPrice: 999, featured: true, bestSeller: true, isNew: true, status: 'active',
      rating: 4.9, reviewsCount: 1240, createdAt: nowIso, updatedAt: nowIso,
      minPrice: 999, maxPrice: 1499, stock: 42, variantCount: 8,
      variants: [
        { id: uid(), productId: 'p1', storage: '128 GB', ram: '8 GB', color: 'Titanium Black', price: 999, stock: 12, sku: 'GX-P1-128-8-BLACK' },
        { id: uid(), productId: 'p1', storage: '256 GB', ram: '8 GB', color: 'Titanium Black', price: 1099, stock: 10, sku: 'GX-P1-256-8-BLACK' },
        { id: uid(), productId: 'p1', storage: '512 GB', ram: '8 GB', color: 'Titanium Black', price: 1299, stock: 8, sku: 'GX-P1-512-8-BLACK' },
        { id: uid(), productId: 'p1', storage: '128 GB', ram: '8 GB', color: 'Natural Titanium', price: 999, stock: 6, sku: 'GX-P1-128-8-NATURAL' },
        { id: uid(), productId: 'p1', storage: '256 GB', ram: '8 GB', color: 'Natural Titanium', price: 1099, stock: 6, sku: 'GX-P1-256-8-NATURAL' },
      ],
    },
    {
      id: 'p2', name: 'Galaxy Aura 5', brand: 'Samsung', category: 'Smartphone',
      description: 'Dynamic AMOLED 2X display, 200 MP camera, and S Pen integration in a slim IP68 frame.',
      imageUrl: '/images/products/p2.svg',
      images: ['/images/products/p2.svg', '/images/products/p2-back.svg', '/images/products/p2-detail.svg'],
      specs: {
        Display: '6.8" Dynamic AMOLED 2X, 144Hz',
        Processor: 'Snapdragon 8 Gen 4',
        RAM: '12 GB',
        Storage: '256 GB / 512 GB / 1 TB',
        Camera: '200 MP Main + 50 MP Ultra Wide + 10 MP Periscope',
        Battery: '5000 mAh, 45 W fast charging',
        Connectivity: '5G, Wi-Fi 7, Bluetooth 5.4, USB-C',
        Dimensions: '162.5 x 77.1 x 8.9 mm, 229 g',
      },
      warranty: '12-month Samsung limited warranty.',
      basePrice: 1299, discountPrice: 1099, featured: true, bestSeller: false, isNew: true, status: 'active',
      rating: 4.8, reviewsCount: 876, createdAt: nowIso, updatedAt: nowIso,
      minPrice: 1099, maxPrice: 1449, stock: 36, variantCount: 6,
      variants: [
        { id: uid(), productId: 'p2', storage: '256 GB', ram: '12 GB', color: 'Phantom White', price: 1099, stock: 14, sku: 'GX-P2-256-12-WHITE' },
        { id: uid(), productId: 'p2', storage: '512 GB', ram: '12 GB', color: 'Phantom White', price: 1249, stock: 10, sku: 'GX-P2-512-12-WHITE' },
        { id: uid(), productId: 'p2', storage: '1 TB', ram: '12 GB', color: 'Phantom White', price: 1449, stock: 6, sku: 'GX-P2-1024-12-WHITE' },
        { id: uid(), productId: 'p2', storage: '256 GB', ram: '12 GB', color: 'Mystic Black', price: 1099, stock: 6, sku: 'GX-P2-256-12-BLACK' },
      ],
    },
    {
      id: 'p3', name: 'Pixel Prism', brand: 'Google', category: 'Smartphone',
      description: 'Google Tensor G4, advanced computational photography, and seven years of security updates.',
      imageUrl: '/images/products/p3.svg',
      images: ['/images/products/p3.svg', '/images/products/p3-back.svg', '/images/products/p3-detail.svg'],
      specs: {
        Display: '6.3" Actua OLED, 120Hz',
        Processor: 'Google Tensor G4',
        RAM: '12 GB',
        Storage: '128 GB / 256 GB',
        Camera: '50 MP Main + 48 MP Ultra Wide + 48 MP Telephoto',
        Battery: '4575 mAh, 27 W wired charging',
        Connectivity: '5G, Wi-Fi 6E, Bluetooth 5.3, USB-C',
        Dimensions: '152.8 x 71.9 x 8.7 mm, 193 g',
      },
      warranty: '12-month Google limited warranty.',
      basePrice: 899, discountPrice: 749, featured: false, bestSeller: true, isNew: false, status: 'active',
      rating: 4.7, reviewsCount: 542, createdAt: nowIso, updatedAt: nowIso,
      minPrice: 749, maxPrice: 849, stock: 28, variantCount: 4,
      variants: [
        { id: uid(), productId: 'p3', storage: '128 GB', ram: '12 GB', color: 'Obsidian', price: 749, stock: 8, sku: 'GX-P3-128-12-OBSIDIAN' },
        { id: uid(), productId: 'p3', storage: '256 GB', ram: '12 GB', color: 'Obsidian', price: 849, stock: 10, sku: 'GX-P3-256-12-OBSIDIAN' },
        { id: uid(), productId: 'p3', storage: '128 GB', ram: '12 GB', color: 'Hazel', price: 749, stock: 6, sku: 'GX-P3-128-12-HAZEL' },
        { id: uid(), productId: 'p3', storage: '256 GB', ram: '12 GB', color: 'Hazel', price: 849, stock: 4, sku: 'GX-P3-256-12-HAZEL' },
      ],
    },
    {
      id: 'p4', name: 'Horizon X', brand: 'Xiaomi', category: 'Smartphone',
      description: 'Leica optics, 120 W HyperCharge, and a crisp AMOLED display at an accessible price.',
      imageUrl: '/images/products/p4.svg',
      images: ['/images/products/p4.svg', '/images/products/p4-back.svg', '/images/products/p4-detail.svg'],
      specs: {
        Display: '6.67" AMOLED, 120Hz',
        Processor: 'Snapdragon 8s Gen 3',
        RAM: '12 GB',
        Storage: '256 GB / 512 GB',
        Camera: '50 MP Leica Main + 50 MP Telephoto + 12 MP Ultra Wide',
        Battery: '5000 mAh, 120 W wired charging',
        Connectivity: '5G, Wi-Fi 6, Bluetooth 5.3, USB-C',
        Dimensions: '162.3 x 75.6 x 8.3 mm, 196 g',
      },
      warranty: '12-month Xiaomi limited warranty.',
      basePrice: 749, discountPrice: 599, featured: false, bestSeller: false, isNew: true, status: 'out_of_stock',
      rating: 4.6, reviewsCount: 310, createdAt: nowIso, updatedAt: nowIso,
      minPrice: 599, maxPrice: 699, stock: 0, variantCount: 4,
      variants: [
        { id: uid(), productId: 'p4', storage: '256 GB', ram: '12 GB', color: 'Midnight Black', price: 599, stock: 0, sku: 'GX-P4-256-12-BLACK' },
        { id: uid(), productId: 'p4', storage: '512 GB', ram: '12 GB', color: 'Midnight Black', price: 699, stock: 0, sku: 'GX-P4-512-12-BLACK' },
      ],
    },
    {
      id: 'p5', name: 'Nord Vega', brand: 'OnePlus', category: 'Smartphone',
      description: 'OxygenOS speed, Hasselblad camera tuning, and a flat 6.7-inch AMOLED display.',
      imageUrl: '/images/products/p5.svg',
      images: ['/images/products/p5.svg', '/images/products/p5-back.svg', '/images/products/p5-detail.svg'],
      specs: {
        Display: '6.7" Fluid AMOLED, 120Hz',
        Processor: 'Snapdragon 7+ Gen 3',
        RAM: '12 GB',
        Storage: '256 GB',
        Camera: '50 MP Main + 8 MP Ultra Wide + 2 MP Macro',
        Battery: '5000 mAh, 100 W SUPERVOOC',
        Connectivity: '5G, Wi-Fi 6, Bluetooth 5.3, USB-C',
        Dimensions: '162.7 x 75.4 x 8.2 mm, 185 g',
      },
      warranty: '12-month OnePlus limited warranty.',
      basePrice: 549, discountPrice: 449, featured: false, bestSeller: true, isNew: false, status: 'active',
      rating: 4.5, reviewsCount: 198, createdAt: nowIso, updatedAt: nowIso,
      minPrice: 449, maxPrice: 449, stock: 22, variantCount: 1,
      variants: [
        { id: uid(), productId: 'p5', storage: '256 GB', ram: '12 GB', color: 'Ocean Blue', price: 449, stock: 22, sku: 'GX-P5-256-12-BLUE' },
      ],
    },
    {
      id: 'p6', name: 'Ghost 3', brand: 'Nothing', category: 'Smartphone',
      description: 'Transparent Glyph interface, unique design, and clean Nothing OS experience.',
      imageUrl: '/images/products/p6.svg',
      images: ['/images/products/p6.svg', '/images/products/p6-back.svg', '/images/products/p6-detail.svg'],
      specs: {
        Display: '6.7" LTPO AMOLED, 120Hz',
        Processor: 'Snapdragon 8s Gen 3',
        RAM: '12 GB',
        Storage: '256 GB / 512 GB',
        Camera: '50 MP Main + 50 MP Ultra Wide + 50 MP Telephoto',
        Battery: '5000 mAh, 45 W wired charging',
        Connectivity: '5G, Wi-Fi 6, Bluetooth 5.3, USB-C',
        Dimensions: '162.7 x 76.4 x 8.25 mm, 204 g',
      },
      warranty: '12-month Nothing limited warranty.',
      basePrice: 649, discountPrice: 549, featured: true, bestSeller: false, isNew: true, status: 'active',
      rating: 4.7, reviewsCount: 276, createdAt: nowIso, updatedAt: nowIso,
      minPrice: 549, maxPrice: 649, stock: 18, variantCount: 2,
      variants: [
        { id: uid(), productId: 'p6', storage: '256 GB', ram: '12 GB', color: 'White', price: 549, stock: 10, sku: 'GX-P6-256-12-WHITE' },
        { id: uid(), productId: 'p6', storage: '512 GB', ram: '12 GB', color: 'White', price: 649, stock: 8, sku: 'GX-P6-512-12-WHITE' },
      ],
    },
    {
      id: 'p7', name: 'Xperia Lumen', brand: 'Sony', category: 'Smartphone',
      description: 'CinemaWide 4K HDR OLED display, pro photo/video controls, and 3.5 mm headphone jack.',
      imageUrl: '/images/products/p7.svg',
      images: ['/images/products/p7.svg', '/images/products/p7-back.svg', '/images/products/p7-detail.svg'],
      specs: {
        Display: '6.5" CinemaWide 4K HDR OLED, 120Hz',
        Processor: 'Snapdragon 8 Gen 3',
        RAM: '12 GB',
        Storage: '256 GB / 512 GB',
        Camera: '48 MP Main + 12 MP Ultra Wide + 12 MP Telephoto',
        Battery: '5000 mAh, 30 W wired charging',
        Connectivity: '5G, Wi-Fi 6E, Bluetooth 5.3, USB-C, 3.5 mm jack',
        Dimensions: '162 x 74 x 8.8 mm, 202 g',
      },
      warranty: '12-month Sony limited warranty.',
      basePrice: 1299, discountPrice: 1149, featured: false, bestSeller: false, isNew: false, status: 'active',
      rating: 4.4, reviewsCount: 112, createdAt: nowIso, updatedAt: nowIso,
      minPrice: 1149, maxPrice: 1299, stock: 14, variantCount: 2,
      variants: [
        { id: uid(), productId: 'p7', storage: '256 GB', ram: '12 GB', color: 'Charcoal', price: 1149, stock: 8, sku: 'GX-P7-256-12-CHARCOAL' },
        { id: uid(), productId: 'p7', storage: '512 GB', ram: '12 GB', color: 'Charcoal', price: 1299, stock: 6, sku: 'GX-P7-512-12-CHARCOAL' },
      ],
    },
    {
      id: 'p8', name: 'Magic Vista', brand: 'Honor', category: 'Smartphone',
      description: 'AI-powered camera, large battery, and an elegant slim chassis.',
      imageUrl: '/images/products/p8.svg',
      images: ['/images/products/p8.svg', '/images/products/p8-back.svg', '/images/products/p8-detail.svg'],
      specs: {
        Display: '6.8" OLED, 120Hz',
        Processor: 'Snapdragon 8 Gen 3',
        RAM: '16 GB',
        Storage: '512 GB',
        Camera: '200 MP Main + 50 MP Ultra Wide + 50 MP Telephoto',
        Battery: '5600 mAh, 100 W wired charging',
        Connectivity: '5G, Wi-Fi 7, Bluetooth 5.4, USB-C',
        Dimensions: '164.2 x 76.1 x 8.4 mm, 212 g',
      },
      warranty: '12-month Honor limited warranty.',
      basePrice: 899, discountPrice: 799, featured: false, bestSeller: false, isNew: true, status: 'active',
      rating: 4.6, reviewsCount: 144, createdAt: nowIso, updatedAt: nowIso,
      minPrice: 799, maxPrice: 799, stock: 16, variantCount: 1,
      variants: [
        { id: uid(), productId: 'p8', storage: '512 GB', ram: '16 GB', color: 'Silver', price: 799, stock: 16, sku: 'GX-P8-512-16-SILVER' },
      ],
    },
    {
      id: 'p9', name: 'Nova Glow', brand: 'Realme', category: 'Smartphone',
      description: 'Gradient design, fast 80 W charging, and a capable AMOLED display.',
      imageUrl: '/images/products/p9.svg',
      images: ['/images/products/p9.svg', '/images/products/p9-back.svg', '/images/products/p9-detail.svg'],
      specs: {
        Display: '6.72" AMOLED, 120Hz',
        Processor: 'Snapdragon 7s Gen 2',
        RAM: '8 GB',
        Storage: '128 GB / 256 GB',
        Camera: '64 MP Main + 2 MP Depth + 2 MP Macro',
        Battery: '5000 mAh, 80 W wired charging',
        Connectivity: '5G, Wi-Fi 5, Bluetooth 5.2, USB-C',
        Dimensions: '165.7 x 76 x 7.9 mm, 190 g',
      },
      warranty: '12-month Realme limited warranty.',
      basePrice: 349, discountPrice: 279, featured: false, bestSeller: false, isNew: false, status: 'active',
      rating: 4.3, reviewsCount: 412, createdAt: nowIso, updatedAt: nowIso,
      minPrice: 279, maxPrice: 319, stock: 34, variantCount: 2,
      variants: [
        { id: uid(), productId: 'p9', storage: '128 GB', ram: '8 GB', color: 'Glow Purple', price: 279, stock: 20, sku: 'GX-P9-128-8-PURPLE' },
        { id: uid(), productId: 'p9', storage: '256 GB', ram: '8 GB', color: 'Glow Purple', price: 319, stock: 14, sku: 'GX-P9-256-8-PURPLE' },
      ],
    },
    {
      id: 'p10', name: 'Edge Prism', brand: 'Motorola', category: 'Smartphone',
      description: 'Near-stock Android, 36-hour battery, and a clean curved display.',
      imageUrl: '/images/products/p10.svg',
      images: ['/images/products/p10.svg', '/images/products/p10-back.svg', '/images/products/p10-detail.svg'],
      specs: {
        Display: '6.6" pOLED, 144Hz',
        Processor: 'MediaTek Dimensity 7300',
        RAM: '8 GB',
        Storage: '256 GB',
        Camera: '50 MP Main + 13 MP Ultra Wide + 2 MP Depth',
        Battery: '5000 mAh, 33 W TurboPower',
        Connectivity: '5G, Wi-Fi 6, Bluetooth 5.3, USB-C',
        Dimensions: '162.4 x 74.6 x 8.3 mm, 185 g',
      },
      warranty: '12-month Motorola limited warranty.',
      basePrice: 399, discountPrice: 329, featured: false, bestSeller: false, isNew: false, status: 'active',
      rating: 4.4, reviewsCount: 268, createdAt: nowIso, updatedAt: nowIso,
      minPrice: 329, maxPrice: 329, stock: 26, variantCount: 1,
      variants: [
        { id: uid(), productId: 'p10', storage: '256 GB', ram: '8 GB', color: 'Mineral Gray', price: 329, stock: 26, sku: 'GX-P10-256-8-GRAY' },
      ],
    },
    {
      id: 'p11', name: 'ROG Nexus', brand: 'ASUS ROG', category: 'Smartphone',
      description: 'Gaming-focused display, AirTrigger controls, and an active cooling accessory.',
      imageUrl: '/images/products/p11.svg',
      images: ['/images/products/p11.svg', '/images/products/p11-back.svg', '/images/products/p11-detail.svg'],
      specs: {
        Display: '6.78" AMOLED, 165Hz',
        Processor: 'Snapdragon 8 Gen 3',
        RAM: '16 GB',
        Storage: '512 GB / 1 TB',
        Camera: '50 MP Main + 13 MP Ultra Wide + 5 MP Macro',
        Battery: '6000 mAh, 65 W wired charging',
        Connectivity: '5G, Wi-Fi 7, Bluetooth 5.4, USB-C',
        Dimensions: '173 x 77 x 10.9 mm, 240 g',
      },
      warranty: '12-month ASUS limited warranty.',
      basePrice: 1399, discountPrice: 1199, featured: true, bestSeller: false, isNew: false, status: 'active',
      rating: 4.8, reviewsCount: 190, createdAt: nowIso, updatedAt: nowIso,
      minPrice: 1199, maxPrice: 1399, stock: 12, variantCount: 2,
      variants: [
        { id: uid(), productId: 'p11', storage: '512 GB', ram: '16 GB', color: 'Graphite', price: 1199, stock: 6, sku: 'GX-P11-512-16-GRAPHITE' },
        { id: uid(), productId: 'p11', storage: '1 TB', ram: '16 GB', color: 'Graphite', price: 1399, stock: 6, sku: 'GX-P11-1024-16-GRAPHITE' },
      ],
    },
    {
      id: 'p12', name: 'Reno Veil', brand: 'Oppo', category: 'Smartphone',
      description: 'Ultra-slim design, portrait camera system, and 80 W SUPERVOOC charging.',
      imageUrl: '/images/products/p12.svg',
      images: ['/images/products/p12.svg', '/images/products/p12-back.svg', '/images/products/p12-detail.svg'],
      specs: {
        Display: '6.7" AMOLED, 120Hz',
        Processor: 'Snapdragon 7 Gen 3',
        RAM: '12 GB',
        Storage: '256 GB',
        Camera: '50 MP Main + 8 MP Ultra Wide + 2 MP Macro',
        Battery: '5000 mAh, 80 W SUPERVOOC',
        Connectivity: '5G, Wi-Fi 6, Bluetooth 5.3, USB-C',
        Dimensions: '162.6 x 75.6 x 7.7 mm, 182 g',
      },
      warranty: '12-month Oppo limited warranty.',
      basePrice: 549, discountPrice: 449, featured: false, bestSeller: false, isNew: true, status: 'active',
      rating: 4.5, reviewsCount: 134, createdAt: nowIso, updatedAt: nowIso,
      minPrice: 449, maxPrice: 449, stock: 30, variantCount: 1,
      variants: [
        { id: uid(), productId: 'p12', storage: '256 GB', ram: '12 GB', color: 'Veil Teal', price: 449, stock: 30, sku: 'GX-P12-256-12-TEAL' },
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
      number: 'GX-20261101-A1B2', status: 'delivered', subtotal: 1748, method: 'cod', note: null,
      recipient: 'Alex Rivera', phone: '+1 555-0101',
      address: { line1: '210 Granville Street', line2: 'Apt 4B', city: 'San Francisco', state: 'CA', postal: '94103', country: 'US' },
      items: [
        { productId: 'p1', variantId: null, productName: 'Nebula Pro', variantLabel: '256 GB · Titanium Black · 8 GB RAM', unitPrice: 1099, qty: 1 },
        { productId: 'p5', variantId: null, productName: 'Nord Vega', variantLabel: '256 GB · Ocean Blue · 12 GB RAM', unitPrice: 449, qty: 1 },
      ],
    },
    {
      number: 'GX-20261115-C3D4', status: 'shipped', subtotal: 449, method: 'bank', note: 'Awaiting bank transfer confirmation',
      recipient: 'Alex Rivera', phone: '+1 555-0101',
      address: { line1: '210 Granville Street', line2: 'Apt 4B', city: 'San Francisco', state: 'CA', postal: '94103', country: 'US' },
      items: [
        { productId: 'p10', variantId: null, productName: 'Edge Prism', variantLabel: '256 GB · Mineral Gray · 8 GB RAM', unitPrice: 329, qty: 1 },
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
      category: 'Repair Request', model: 'Nebula Pro', orderNumber: 'GX-20261101-A1B2',
      subject: 'Screen crack after minor drop',
      description: 'The top-left corner of my Nebula Pro screen cracked after a minor drop. Device still powers on. Please advise on repair options.',
      status: 'open', response: null,
    },
    {
      ticketNo: 'TK-20261105-002', userId: customerId, name: 'Alex Rivera', email: 'demo@granx.store', phone: '+1 555-0101',
      category: 'Warranty Inquiry', model: 'Nord Vega', orderNumber: null,
      subject: 'Warranty coverage for battery replacement',
      description: 'Is battery degradation covered under the 12-month warranty for the Nord Vega purchased last month?',
      status: 'pending', response: 'Battery wear from normal use is not covered, but manufacturing defects within 12 months are eligible for service.',
    },
    {
      ticketNo: 'TK-20261120-003', userId: customerId, name: 'Alex Rivera', email: 'demo@granx.store', phone: '+1 555-0101',
      category: 'Order Assistance', model: 'Edge Prism', orderNumber: 'GX-20261115-C3D4',
      subject: 'Change delivery address',
      description: 'I recently moved. Can the shipping address for order GX-20261115-C3D4 be updated before it ships?',
      status: 'resolved', response: 'Address updated to your new San Francisco address. The order will ship there.',
    },
  ];
  for (const t of tickets) {
    insert.run(t.ticketNo, t.ticketNo, t.userId, t.name, t.email, t.phone, t.category, t.model, t.orderNumber, t.subject, t.description, t.status, t.response, nowIso, nowIso);
  }
}

