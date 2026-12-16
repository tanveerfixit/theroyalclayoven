import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { computeRouteSourceHash, buildSitemapXml, loadSitemapState } from '../server/utils/sitemap.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const STATE_PATH = path.join(ROOT_DIR, 'server', 'utils', 'sitemapState.json');
const SITEMAP_PATH = path.join(ROOT_DIR, 'public', 'sitemap.xml');

const state = loadSitemapState();
const today = new Date().toISOString().slice(0, 10);
let changed = false;

for (const route of ['/', '/menu', '/takeaway', '/booking']) {
  const newHash = computeRouteSourceHash(route);
  if (state.hashes[route] !== newHash) {
    state.hashes[route] = newHash;
    state.lastmod[route] = today;
    changed = true;
  }
}

if (changed || !fs.existsSync(SITEMAP_PATH)) {
  fs.writeFileSync(STATE_PATH, JSON.stringify(state, null, 2) + '\n', 'utf8');
  fs.writeFileSync(SITEMAP_PATH, buildSitemapXml(state.lastmod), 'utf8');
  console.log('Updated sitemap.xml lastmod for modified routes:', state.lastmod);
} else {
  console.log('Sitemap content unchanged; preserving existing lastmod dates:', state.lastmod);
}
