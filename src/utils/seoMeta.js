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
    title: 'The Royal Clay Oven | Halal Pakistani Restaurant, Shannon',
    description:
      'Halal Pakistani restaurant & takeaway in Shannon, Co. Clare. Charcoal tandoori curries, clay-oven naan, kebabs & burgers. Order online or book a table.',
    canonical: `${SITE_ORIGIN}/`,
    ogTitle: 'The Royal Clay Oven | Halal Pakistani Restaurant, Shannon',
    ogDescription:
      'Halal Pakistani restaurant & takeaway in Shannon, Co. Clare. Charcoal tandoori curries, kebabs & naan—order online or book a table.',
    ogUrl: `${SITE_ORIGIN}/`,
    robots: INDEX_ROBOTS,
    noindex: false,
    is404: false,
  },
  '/menu': {
    tab: 'menu',
    title: 'Our Menu | The Royal Clay Oven, Shannon Co. Clare',
    description:
      'Explore our 100% Halal Pakistani menu in Shannon: charcoal tandoori curries, clay-oven naans, biryanis, kebabs, burgers & pizzas with allergen info.',
    canonical: `${SITE_ORIGIN}/menu`,
    ogTitle: 'Our Menu | The Royal Clay Oven, Shannon Co. Clare',
    ogDescription:
      'Browse 100% Halal Pakistani curries, clay-oven naans, biryanis, kebabs, burgers, and pizzas with EUR prices and allergen info.',
    ogUrl: `${SITE_ORIGIN}/menu`,
    robots: INDEX_ROBOTS,
    noindex: false,
    is404: false,
  },
  '/takeaway': {
    tab: 'takeaway',
    title: 'Order Takeaway & Delivery | The Royal Clay Oven Shannon',
    description:
      'Order 100% Halal Pakistani takeaway for collection or delivery across Shannon, Shannon Airport, Bunratty, Newmarket-on-Fergus, Sixmilebridge & Cratloe.',
    canonical: `${SITE_ORIGIN}/takeaway`,
    ogTitle: 'Order Takeaway & Delivery | The Royal Clay Oven Shannon',
    ogDescription:
      'Order fresh 100% Halal Pakistani curries, kebabs, burgers, and pizzas online for collection or delivery in Shannon & Co. Clare.',
    ogUrl: `${SITE_ORIGIN}/takeaway`,
    robots: INDEX_ROBOTS,
    noindex: false,
    is404: false,
  },
  '/booking': {
    tab: 'booking',
    title: 'Book a Table & Catering | The Royal Clay Oven Shannon',
    description:
      'Reserve a table or inquire about private hall events and catering up to 50 guests at The Royal Clay Oven, Ballycasey Craft & Design Centre, Shannon.',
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

export const SOCIAL_LINKS = {
  facebook: 'https://www.facebook.com/theroyalclayoven/',
  instagram: 'https://www.instagram.com/theroyalclayoven/',
};

export const CHRISTMAS_HOURS = [
  { label: 'Fri 25 & Sat 26 Dec', time: '12:00 PM - 9:00 PM' },
  { label: 'Sun 27 Dec', time: '1:00 PM - 5:00 PM' },
];

export const HOME_FAQS = [
  {
    question: 'Is all food and meat at The Royal Clay Oven 100% Halal?',
    answer:
      'Yes, all meat and poultry served at The Royal Clay Oven is 100% certified Halal, prepared fresh with authentic spices in traditional tandoor clay ovens.',
  },
  {
    question: 'Where is The Royal Clay Oven located in Shannon?',
    answer:
      'The Royal Clay Oven is located at Ballycasey Craft and Design Centre, Shannon, County Clare, V14 AW71, just minutes from Shannon Airport and the N19/M18 motorway.',
  },
  {
    question: 'What are the opening hours for The Royal Clay Oven?',
    answer:
      'We are open Monday to Friday from 4:00 PM to 9:00 PM, Saturday from 12:00 PM to 9:00 PM, and Sunday from 10:00 AM to 6:00 PM (kitchen closes 15 minutes prior). Christmas hours (25–27 Dec): Friday & Saturday 12:00 PM to 9:00 PM, Sunday 1:00 PM to 5:00 PM.',
  },
  {
    question: 'Do you offer takeaway collection and local delivery in County Clare?',
    answer:
      'Yes, we offer fast online ordering for collection and local delivery across Shannon Town, Shannon Airport, Newmarket-on-Fergus, Bunratty, Sixmilebridge, and Cratloe along the Ennis/Limerick corridor.',
  },
  {
    question: 'Do you have vegetarian and allergen-labelled options?',
    answer:
      'Yes, our menu features vegetarian dishes including Channa Masala, Falafel & Hummus, Onion Bhaji, Vegetable Burgers, and Margherita Pizzas, with full EU allergen details (1–14) clearly listed on every dish.',
  },
];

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
