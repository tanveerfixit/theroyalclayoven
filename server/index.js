import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import helmet from 'helmet';
import compression from 'compression';

import pool from './db/pool.js';
import { runMigrations } from './db/migrate.js';
import { generalApiLimiter } from './middleware/rateLimiters.js';
import { renderAppHtml } from './ssr.js';
import { generateDynamicSitemapXml } from './utils/sitemap.js';
import { ALL_VALID_ROUTES, normalizePathname } from '../src/utils/seoMeta.js';

import healthRoutes from './routes/health.js';
import usersRoutes from './routes/users.js';
import authRoutes from './routes/auth.js';
import bookingsRoutes from './routes/bookings.js';
import ordersRoutes from './routes/orders.js';
import settingsRoutes from './routes/settings.js';
import menuRoutes from './routes/menu.js';
import adminRoutes from './routes/admin.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;

// Trust first reverse proxy (Hostinger/Nginx) so rate-limiters see real client IPs
app.set('trust proxy', 1);

function isLocalPlainHttp(req) {
  const host = String(req.hostname || '').toLowerCase();
  const isLoopback = host === 'localhost' || host === '127.0.0.1' || host === '::1';
  const isHttps = req.secure || String(req.headers['x-forwarded-proto'] || '').toLowerCase() === 'https';
  return isLoopback && !isHttps && process.env.NODE_ENV !== 'production';
}

const baseCspDirectives = {
  defaultSrc: ["'self'"],
  scriptSrc: [
    "'self'",
    "https://www.googletagmanager.com",
    "https://accounts.google.com"
  ],
  styleSrc: [
    "'self'",
    "'unsafe-inline'",
    "https://accounts.google.com"
  ],
  imgSrc: [
    "'self'",
    "data:",
    "https://images.unsplash.com",
    "https://just-eat-prod-eu-res.cloudinary.com",
    "https://www.google-analytics.com",
    "https://www.googletagmanager.com",
    "https://lh3.googleusercontent.com"
  ],
  connectSrc: [
    "'self'",
    "https://www.google-analytics.com",
    "https://analytics.google.com",
    "https://stats.g.doubleclick.net",
    "https://www.googletagmanager.com",
    "https://accounts.google.com",
    "https://www.googleapis.com",
    "https://oauth2.googleapis.com"
  ],
  frameSrc: [
    "'self'",
    "https://accounts.google.com"
  ],
  fontSrc: [
    "'self'",
    "data:"
  ],
  objectSrc: ["'none'"],
};

const prodHelmet = helmet({
  hsts: { maxAge: 31536000, includeSubDomains: true },
  contentSecurityPolicy: {
    directives: {
      ...baseCspDirectives,
      upgradeInsecureRequests: [],
    },
  },
  crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' },
  crossOriginEmbedderPolicy: false,
  referrerPolicy: { policy: 'no-referrer-when-downgrade' }
});

const localHttpHelmet = helmet({
  hsts: false,
  originAgentCluster: false,
  crossOriginOpenerPolicy: false,
  contentSecurityPolicy: {
    directives: {
      ...baseCspDirectives,
      upgradeInsecureRequests: null,
    },
  },
  crossOriginEmbedderPolicy: false,
  referrerPolicy: { policy: 'no-referrer-when-downgrade' }
});

app.use((req, res, next) => {
  return (isLocalPlainHttp(req) ? localHttpHelmet : prodHelmet)(req, res, next);
});
app.use(compression());
app.use(cors({
  origin: process.env.NODE_ENV === 'production'
    ? ['https://www.clayoven.ie', 'https://clayoven.ie']
    : true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
  credentials: true
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.use('/api', generalApiLimiter);

app.use('/api', (req, res, next) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  next();
});

app.use((req, res, next) => {
  const host = req.headers.host || '';
  if (host === 'clayoven.ie') {
    return res.redirect(301, `https://www.clayoven.ie${req.originalUrl}`);
  }
  next();
});

if (process.env.SKIP_MIGRATIONS === 'true') {
  console.log('SKIP_MIGRATIONS=true; skipping automatic database migrations.');
} else if (process.env.DB_HOST || process.env.DB_DATABASE) {
  runMigrations(pool);
} else {
  console.log('No DB credentials configured in environment; running with fallback catalog (no DB writes).');
}

app.use(healthRoutes);
app.use(usersRoutes);
app.use(authRoutes);
app.use(bookingsRoutes);
app.use(ordersRoutes);
app.use(settingsRoutes);
app.use(menuRoutes);
app.use(adminRoutes);

app.use('/api', (req, res) => {
  res.status(404).json({ error: 'API endpoint not found' });
});

app.get(['/home', '/home/'], (req, res) => {
  const qs = req.originalUrl.includes('?') ? req.originalUrl.slice(req.originalUrl.indexOf('?')) : '';
  return res.redirect(301, `/${qs}`);
});

app.get('/sitemap.xml', async (req, res) => {
  try {
    const xml = await generateDynamicSitemapXml(pool);
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=300');
    return res.send(xml);
  } catch (err) {
    console.error('Failed to generate sitemap.xml:', err);
    return res.status(500).type('text/plain').send('Failed to generate sitemap');
  }
});

const distPath = path.join(__dirname, '..', 'dist');
if (fs.existsSync(distPath)) {
  console.log('Serving Vite build assets from dist/ folder...');
  const templateHtml = fs.readFileSync(path.join(distPath, 'index.html'), 'utf8');

  app.use('/assets', express.static(path.join(distPath, 'assets'), {
    maxAge: '1y',
    immutable: true
  }));
  app.use(express.static(distPath, {
    index: false,
    maxAge: '1h',
    etag: true,
    setHeaders: (res, filePath) => {
      if (filePath.endsWith('.webmanifest')) {
        res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
      }
    }
  }));
  app.get('*', async (req, res) => {
    const rawPath = req.path || '/';
    const normalized = normalizePathname(rawPath);
    if (rawPath !== '/' && rawPath.endsWith('/') && ALL_VALID_ROUTES.includes(normalized)) {
      const qs = req.originalUrl.includes('?') ? req.originalUrl.slice(req.originalUrl.indexOf('?')) : '';
      return res.redirect(301, `${normalized}${qs}`);
    }

    try {
      const { html, meta } = await renderAppHtml(normalized, templateHtml, pool);
      if (meta.noindex) {
        res.setHeader('X-Robots-Tag', 'noindex, nofollow');
        res.setHeader('Cache-Control', 'no-store');
      } else {
        res.setHeader('Cache-Control', 'no-cache, must-revalidate');
      }
      if (meta.is404) {
        res.status(404);
      }
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      return res.send(html);
    } catch (err) {
      console.error('SSR render error:', err);
      res.setHeader('Cache-Control', 'no-cache, must-revalidate');
      return res.sendFile(path.join(distPath, 'index.html'));
    }
  });
}

app.listen(PORT, () => {
  console.log(`Express server running on http://localhost:${PORT}`);
});

export default app;
