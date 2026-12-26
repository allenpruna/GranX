import express from 'express';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import dotenv from 'dotenv';
import { createDb, ensureSchema, seedDatabase } from './db';
import authRoutes from './routes/auth';
import productRoutes from './routes/products';
import cartRoutes from './routes/cart';
import orderRoutes from './routes/orders';
import accountRoutes from './routes/account';
import supportRoutes from './routes/support';
import adminRoutes from './routes/admin';

dotenv.config();

const PORT = Number(process.env.PORT || 8787);
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:5173';

const db = createDb(process.env.DB_PATH || './data/granx.db');
ensureSchema(db);
seedDatabase(db);

const app = express();
app.set('trust proxy', 1);

app.use(helmet({
  contentSecurityPolicy: false,
  crossOriginEmbedderPolicy: false,
}));
app.use(cookieParser());
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: false }));

app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Origin', CLIENT_ORIGIN);
  if (req.method === 'OPTIONS') return res.status(204).end();
  next();
});

app.use('/api/auth', authRoutes(db));
app.use('/api/products', productRoutes(db));
app.use('/api/cart', cartRoutes(db));
app.use('/api/orders', orderRoutes(db));
app.use('/api/account', accountRoutes(db));
app.use('/api/support', supportRoutes(db));
app.use('/api/admin', adminRoutes(db));
app.use('/api/faqs', supportRoutes(db, true));

app.get('/api/health', (_req, res) => res.json({ ok: true, name: 'granx', version: '1.0.0' }));

const webDist = process.env.WEB_DIST || require('path').resolve(__dirname, '../../web/dist');
const uploadsDir = require('path').resolve(process.cwd(), 'uploads');
app.use('/uploads', express.static(uploadsDir));
app.use('/assets', express.static(require('path').resolve(webDist, 'assets'), { immutable: true, maxAge: '1y' }));
app.use(express.static(webDist));

app.get('*', (_req: any, res: any) => {
  res.sendFile(require('path').resolve(webDist, 'index.html'));
});

app.use((err: any, _req: any, res: any, _next: any) => {
  const status = err.status || 500;
  res.status(status).json({ error: err.message || 'Internal Server Error', status });
});

app.listen(PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`GranX API listening on http://localhost:${PORT}`);
});

export { db };

