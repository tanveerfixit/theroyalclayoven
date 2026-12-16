import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { SITE_ORIGIN } from '../../src/utils/seoMeta.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..', '..');
const STATE_PATH = path.join(__dirname, 'sitemapState.json');

const SITEMAP_PAGES = [
  {
    route: '/',
    changefreq: 'weekly',
    priority: '1.0',
    sourceFiles: ['src/components/HomeView.tsx', 'src/utils/seoMeta.js', 'server/ssr.js'],
  },
  {
    route: '/menu',
    changefreq: 'weekly',
    priority: '0.9',
    sourceFiles: ['src/components/MenuView.tsx', 'src/data/menuData.js', 'src/utils/seoMeta.js', 'server/ssr.js'],
  },
  {
    route: '/takeaway',
    changefreq: 'weekly',
    priority: '0.8',
    sourceFiles: ['src/components/OrderView.tsx', 'src/data/menuData.js', 'src/utils/seoMeta.js', 'server/ssr.js'],
  },
  {
    route: '/booking',
    changefreq: 'monthly',
    priority: '0.8',
    sourceFiles: ['src/components/BookingView.tsx', 'src/utils/seoMeta.js', 'server/ssr.js'],
  },
];

let runtimeStateCache = null;

export function loadSitemapState() {
  if (runtimeStateCache) return runtimeStateCache;
  try {
    const raw = fs.readFileSync(STATE_PATH, 'utf8');
    runtimeStateCache = JSON.parse(raw);
    return runtimeStateCache;
  } catch {
    return {
      hashes: { '/': '', '/menu': '', '/takeaway': '', '/booking': '' },
      lastmod: {
        '/': '2026-12-16',
        '/menu': '2026-12-16',
        '/takeaway': '2026-12-16',
        '/booking': '2026-12-16',
      },
    };
  }
}

export function computeRouteSourceHash(route) {
  const cfg = SITEMAP_PAGES.find((p) => p.route === route);
  if (!cfg) return '';
  const hash = crypto.createHash('sha256');
  for (const rel of cfg.sourceFiles) {
    const full = path.join(ROOT_DIR, rel);
    try {
      const normalizedContent = fs.readFileSync(full, 'utf8').replace(/\r\n/g, '\n');
      hash.update(rel);
      hash.update(normalizedContent, 'utf8');
    } catch {
      // ignore missing optional files
    }
  }
  return hash.digest('hex');
}

function hashObject(val) {
  return crypto.createHash('sha256').update(JSON.stringify(val)).digest('hex');
}

export function buildSitemapXml(lastmodMap) {
  const urls = SITEMAP_PAGES.map((p) => {
    const mod = lastmodMap[p.route] || '2026-12-16';
    return `  <url>\n    <loc>${SITE_ORIGIN}${p.route}</loc>\n    <lastmod>${mod}</lastmod>\n    <changefreq>${p.changefreq}</changefreq>\n    <priority>${p.priority}</priority>\n  </url>`;
  }).join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

// Track live DB content hashes in memory across requests so DB edits bump lastmod only when changed
const liveDbHashes = new Map();

export async function generateDynamicSitemapXml(pool) {
  const state = loadSitemapState();
  const lastmod = { ...(state.lastmod || {}) };
  const today = new Date().toISOString().slice(0, 10);

  if (pool && (process.env.DB_HOST || process.env.DB_DATABASE)) {
    try {
      const [menuRows] = await pool.query(
        'SELECT id, name, description, base_price, is_active, is_sold_out FROM menu_products ORDER BY id ASC'
      );
      const [catRows] = await pool.query(
        'SELECT id, name, display_order, is_active FROM menu_categories ORDER BY id ASC'
      );
      const [settingRows] = await pool.query(
        'SELECT setting_key, setting_value FROM store_settings WHERE setting_key NOT LIKE "clay_oven_image_%" AND setting_key NOT LIKE "clay_oven_dish_image_%" ORDER BY setting_key ASC'
      );
      const [bizRows] = await pool.query('SELECT * FROM business_info LIMIT 1');

      const dbSnapshots = {
        '/': hashObject({ settings: settingRows, biz: bizRows }),
        '/menu': hashObject({ menu: menuRows, cats: catRows }),
        '/takeaway': hashObject({ menu: menuRows, cats: catRows, settings: settingRows }),
        '/booking': hashObject({ settings: settingRows, biz: bizRows }),
      };

      for (const route of Object.keys(dbSnapshots)) {
        const prev = liveDbHashes.get(route);
        if (prev && prev !== dbSnapshots[route]) {
          lastmod[route] = today;
        }
        liveDbHashes.set(route, dbSnapshots[route]);
      }
    } catch {
      // DB unavailable: keep stored content-based lastmod unchanged
    }
  }

  return buildSitemapXml(lastmod);
}
