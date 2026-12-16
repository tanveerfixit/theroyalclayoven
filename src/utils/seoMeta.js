export const SITE_ORIGIN = 'https://www.clayoven.ie';

export const PUBLIC_INDEXABLE_ROUTES = ['/', '/menu', '/takeaway', '/booking'];
export const PRIVATE_NOINDEX_ROUTES = ['/admin', '/profile', '/history'];
export const ALL_VALID_ROUTES = [...PUBLIC_INDEXABLE_ROUTES, ...PRIVATE_NOINDEX_ROUTES];

export const ROUTE_TO_TAB = {
  '/': 'home',
  '/menu': 'menu',
  '/takeaway': 'takeaway',
  '/booking': 'booking',
  '/admin': 'admin',
  '/profile': 'profile',
  '/history': 'history',
};

export const TAB_TO_PATH = {
  home: '/',
  menu: '/menu',
  takeaway: '/takeaway',
  booking: '/booking',
  admin: '/admin',
  profile: '/profile',
  history: '/history',
};

const INDEX_ROBOTS = 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';
const NOINDEX_ROBOTS = 'noindex, nofollow';

export const ROUTE_META = {
  '/': {
    tab: 'home',
    title: 'The Royal Clay Oven | Pakistani Restaurant & Takeaway in Shannon, Co. Clare',
    description:
      'The Royal Clay Oven in Shannon, Co. Clare offers authentic 100% Halal Pakistani cuisine, charcoal tandoori curries, fresh clay-oven naans, flame-grilled kebabs, gourmet burgers, and pizzas. Order online or book a table.',
    canonical: `${SITE_ORIGIN}/`,
    ogTitle: 'The Royal Clay Oven | Pakistani Restaurant & Takeaway in Shannon, Co. Clare',
    ogDescription:
      'Authentic 100% Halal Pakistani tandoori dishes, flame-grilled kebabs, gourmet burgers & pizzas in Shannon, County Clare. Order online or book a table.',
    ogUrl: `${SITE_ORIGIN}/`,
    robots: INDEX_ROBOTS,
    noindex: false,
    is404: false,
  },
  '/menu': {
    tab: 'menu',
    title: 'Our Menu | The Royal Clay Oven — Halal Pakistani Food in Shannon, Co. Clare',
    description:
      'Explore the full menu at The Royal Clay Oven in Shannon, Co. Clare. 100% Halal Pakistani curries, charcoal tandoori specials, biryanis, kebabs, burgers, pizzas, sides, and allergen details with live EUR prices.',
    canonical: `${SITE_ORIGIN}/menu`,
    ogTitle: 'Our Menu | The Royal Clay Oven Shannon, Co. Clare',
    ogDescription:
      'Browse authentic 100% Halal Pakistani curries, clay-oven naans, biryanis, kebabs, burgers, and pizzas with prices and allergen info.',
    ogUrl: `${SITE_ORIGIN}/menu`,
    robots: INDEX_ROBOTS,
    noindex: false,
    is404: false,
  },
  '/takeaway': {
    tab: 'takeaway',
    title: 'Order Online & Takeaway | The Royal Clay Oven Shannon, Co. Clare',
    description:
      'Order 100% Halal Pakistani takeaway for collection or local delivery across Shannon, Shannon Airport, Newmarket-on-Fergus, Bunratty, Sixmilebridge, and Cratloe.',
    canonical: `${SITE_ORIGIN}/takeaway`,
    ogTitle: 'Order Online & Takeaway | The Royal Clay Oven Shannon',
    ogDescription:
      'Order fresh 100% Halal Pakistani curries, kebabs, burgers, and pizzas online for takeaway collection or delivery in Shannon & Co. Clare.',
    ogUrl: `${SITE_ORIGIN}/takeaway`,
    robots: INDEX_ROBOTS,
    noindex: false,
    is404: false,
  },
  '/booking': {
    tab: 'booking',
    title: 'Book a Table & Catering | The Royal Clay Oven Shannon, Co. Clare',
    description:
      'Reserve your dining table or inquire about private hall events and Pakistani catering up to 50 guests at The Royal Clay Oven, Ballycasey Craft & Design Centre, Shannon.',
    canonical: `${SITE_ORIGIN}/booking`,
    ogTitle: 'Book a Table & Catering | The Royal Clay Oven Shannon',
    ogDescription:
      'Book a table online or inquire about private dining and catering at The Royal Clay Oven in Shannon, Co. Clare.',
    ogUrl: `${SITE_ORIGIN}/booking`,
    robots: INDEX_ROBOTS,
    noindex: false,
    is404: false,
  },
  '/admin': {
    tab: 'admin',
    title: 'Admin Console | The Royal Clay Oven',
    description: 'Authorized staff login for The Royal Clay Oven management console.',
    canonical: `${SITE_ORIGIN}/admin`,
    ogTitle: 'Admin Console | The Royal Clay Oven',
    ogDescription: 'Authorized staff login for The Royal Clay Oven.',
    ogUrl: `${SITE_ORIGIN}/admin`,
    robots: NOINDEX_ROBOTS,
    noindex: true,
    is404: false,
  },
  '/profile': {
    tab: 'profile',
    title: 'My Profile | The Royal Clay Oven',
    description: 'Customer profile and account preferences at The Royal Clay Oven.',
    canonical: `${SITE_ORIGIN}/profile`,
    ogTitle: 'My Profile | The Royal Clay Oven',
    ogDescription: 'Customer profile and account preferences at The Royal Clay Oven.',
    ogUrl: `${SITE_ORIGIN}/profile`,
    robots: NOINDEX_ROBOTS,
    noindex: true,
    is404: false,
  },
  '/history': {
    tab: 'history',
    title: 'Order & Booking History | The Royal Clay Oven',
    description: 'Customer order and reservation history at The Royal Clay Oven.',
    canonical: `${SITE_ORIGIN}/history`,
    ogTitle: 'Order & Booking History | The Royal Clay Oven',
    ogDescription: 'Customer order and reservation history at The Royal Clay Oven.',
    ogUrl: `${SITE_ORIGIN}/history`,
    robots: NOINDEX_ROBOTS,
    noindex: true,
    is404: false,
  },
};

export const NOT_FOUND_META = {
  tab: '404',
  title: 'Page Not Found (404) | The Royal Clay Oven Shannon',
  description:
    'The page you are looking for could not be found. Browse our menu, order takeaway online, or book a table at The Royal Clay Oven in Shannon, Co. Clare.',
  canonical: `${SITE_ORIGIN}/`,
  ogTitle: 'Page Not Found | The Royal Clay Oven',
  ogDescription: 'Return to The Royal Clay Oven in Shannon, Co. Clare.',
  ogUrl: `${SITE_ORIGIN}/`,
  robots: NOINDEX_ROBOTS,
  noindex: true,
  is404: true,
};

export function normalizePathname(rawPathname) {
  const clean = String(rawPathname || '/').split('?')[0].split('#')[0];
  if (clean === '' || clean === '/') return '/';
  const trimmed = clean.replace(/\/+$/, '');
  return trimmed || '/';
}

export function getRouteMeta(rawPathname) {
  const normalized = normalizePathname(rawPathname);
  if (normalized === '/home') {
    return ROUTE_META['/'];
  }
  return ROUTE_META[normalized] || NOT_FOUND_META;
}
