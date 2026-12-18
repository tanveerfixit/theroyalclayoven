import { MENU_ITEMS as FALLBACK_MENU_ITEMS, CATEGORIES as FALLBACK_CATEGORIES } from '../src/data/menuData.js';
import { getRouteMeta, SITE_ORIGIN, CHRISTMAS_HOURS, HOME_FAQS, SOCIAL_LINKS } from '../src/utils/seoMeta.js';

const SSR_CACHE_TTL = 30_000;
let ssrDataCache = null;
let ssrDataCacheTime = 0;

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function safeJsonLd(obj) {
  return JSON.stringify(obj)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

function getDefaultBusinessInfo() {
  return {
    business_name: 'THE ROYAL CLAY OVEN',
    address: 'Ballycasey Craft and Design Centre, Shannon, County Clare V14 AW71',
    maps_url:
      'https://maps.google.com/?q=The+Royal+Clay+Oven+Ballycasey+Craft+And+Design+Centre+Shannon+County+Clare+V14+AW71',
    phone: '061 703 513',
    mobile: '089 489 9950',
    whatsapp: '089 489 9950',
    email: 'sales@clayoven.ie',
  };
}

async function loadSsrStoreData(pool) {
  const now = Date.now();
  if (ssrDataCache && now - ssrDataCacheTime < SSR_CACHE_TTL) {
    return ssrDataCache;
  }

  const fallback = {
    businessInfo: getDefaultBusinessInfo(),
    settings: {},
    categories: FALLBACK_CATEGORIES.map((name) => ({ name })),
    products: FALLBACK_MENU_ITEMS,
    dbMenuLoaded: false,
  };

  if (!pool || (!process.env.DB_HOST && !process.env.DB_DATABASE)) {
    return fallback;
  }

  try {
    const [bizRows] = await pool.query('SELECT * FROM business_info LIMIT 1');
    const [settingRows] = await pool.query(
      `SELECT setting_key, setting_value FROM store_settings
       WHERE setting_key NOT LIKE 'clay_oven_image_%'
         AND setting_key NOT LIKE 'clay_oven_dish_image_%'`
    );
    const [catRows] = await pool.query(
      `SELECT id, name, description, display_order, is_active
       FROM menu_categories
       WHERE is_active = 1
       ORDER BY display_order ASC, id ASC`
    );
    const [prodRows] = await pool.query(
      `SELECT p.id, p.name, p.description, p.base_price, p.is_veg, p.is_active, p.is_sold_out, c.name AS category_name
       FROM menu_products p
       JOIN menu_categories c ON p.category_id = c.id
       WHERE p.is_active = 1 AND c.is_active = 1
       ORDER BY p.display_order ASC, p.id ASC`
    );

    const settings = {};
    for (const row of settingRows) {
      settings[row.setting_key] = row.setting_value;
    }

    const businessInfo = bizRows.length > 0 ? { ...getDefaultBusinessInfo(), ...bizRows[0] } : getDefaultBusinessInfo();
    const dbProducts = prodRows.map((p) => ({
      id: p.id,
      name: p.name,
      description: p.description || '',
      price: parseFloat(p.base_price) || 0,
      isVeg: Boolean(p.is_veg),
      isSoldOut: Boolean(p.is_sold_out),
      category: p.category_name,
    }));

    const result = {
      businessInfo,
      settings,
      categories: catRows.length > 0 ? catRows.map((c) => ({ name: c.name, description: c.description || '' })) : fallback.categories,
      products: dbProducts.length > 0 ? dbProducts : fallback.products,
      dbMenuLoaded: dbProducts.length > 0,
    };

    ssrDataCache = result;
    ssrDataCacheTime = now;
    return result;
  } catch {
    return fallback;
  }
}

function buildMenuJsonLd(categories, products) {
  const byCategory = new Map();
  for (const c of categories) {
    byCategory.set(c.name, []);
  }
  for (const item of products) {
    if (!byCategory.has(item.category)) {
      byCategory.set(item.category, []);
    }
    byCategory.get(item.category).push(item);
  }

  const hasMenuSection = [];
  for (const [catName, items] of byCategory.entries()) {
    if (!items || items.length === 0) continue;
    hasMenuSection.push({
      '@type': 'MenuSection',
      name: catName,
      hasMenuItem: items.map((item) => {
        const entry = {
          '@type': 'MenuItem',
          name: item.name,
          offers: {
            '@type': 'Offer',
            price: (Number(item.price) || 0).toFixed(2),
            priceCurrency: 'EUR',
          },
        };
        if (item.description) {
          entry.description = item.description;
        }
        return entry;
      }),
    });
  }

  return {
    '@context': 'https://schema.org',
    '@type': 'Menu',
    '@id': `${SITE_ORIGIN}/menu#menu`,
    name: 'The Royal Clay Oven Menu',
    url: `${SITE_ORIGIN}/menu`,
    inLanguage: 'en-IE',
    hasMenuSection,
  };
}

function renderSsrHeader(activeTab, businessName) {
  const links = [
    { tab: 'home', href: '/', label: 'THE RESTAURANT' },
    { tab: 'menu', href: '/menu', label: 'OUR MENU' },
    { tab: 'takeaway', href: '/takeaway', label: 'ORDER ONLINE / TAKEAWAY' },
    { tab: 'booking', href: '/booking', label: 'BOOK A TABLE' },
  ];

  return `
    <nav class="sticky top-0 z-50 bg-brand-beige/95 backdrop-blur-md border-b border-brand-dark/[0.08]">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div class="flex items-center justify-between min-h-[56px] sm:min-h-[72px] py-2">
          <div class="flex-1 flex justify-center lg:justify-start lg:flex-none">
            <a href="/" class="flex flex-col text-center lg:text-left">
              <span class="font-serif text-base sm:text-xl lg:text-2xl font-bold tracking-wide text-brand-dark leading-tight">${escapeHtml(businessName)}</span>
              <span class="hidden sm:block font-sans text-[11px] tracking-[0.18em] text-brand-muted uppercase mt-0.5 font-medium">Pakistani Cuisine &amp; Takeaway</span>
            </a>
          </div>
          <div class="hidden lg:flex flex-grow justify-center items-center lg:space-x-1 xl:space-x-2 px-3">
            ${links
              .map(
                (l) => `<a href="${l.href}" class="flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold tracking-wide rounded-full whitespace-nowrap min-h-[38px] ${
                  activeTab === l.tab ? 'bg-brand-dark text-white shadow-xs' : 'text-brand-dark/80 hover:text-brand-dark'
                }">${escapeHtml(l.label)}</a>`
              )
              .join('')}
          </div>
        </div>
      </div>
    </nav>
  `;
}

function renderSsrFooter(businessInfo) {
  const phoneHref = escapeHtml(String(businessInfo.phone || '').replace(/\s+/g, ''));
  const mobileHref = escapeHtml(String(businessInfo.mobile || '').replace(/\s+/g, ''));
  return `
    <footer class="bg-white border-t border-brand-dark/[0.08] mt-16 px-4 py-10 pb-24 sm:p-12 lg:p-16">
      <div class="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
        <div class="md:col-span-4 space-y-3 text-left">
          <span class="font-serif text-lg font-bold tracking-widest text-brand-dark block">${escapeHtml(businessInfo.business_name)}</span>
          <p class="text-sm text-brand-muted leading-relaxed font-normal">Providing freshly prepared authentic Pakistani cuisine, kebabs, and pizzas meticulously flame-grilled. High-fire clay cooked under familial recipe care.</p>
          <div class="font-mono text-xs text-brand-accent font-bold uppercase tracking-wider">100% Halal Ingredients &bull; Locally Sourced Meats</div>
        </div>
        <div class="md:col-span-3 space-y-3 font-mono text-sm">
          <span class="font-bold text-brand-dark tracking-wider block uppercase text-sm">QUICK ROADS</span>
          <ul class="space-y-1.5 text-brand-muted uppercase">
            <li><a href="/" class="hover:text-brand-dark transition-colors">The Restaurant</a></li>
            <li><a href="/menu" class="hover:text-brand-dark transition-colors">Our Menu Booklet</a></li>
            <li><a href="/takeaway" class="hover:text-brand-dark transition-colors">Collection Takeaway</a></li>
            <li><a href="/booking" class="hover:text-brand-dark transition-colors">Book Event Layout</a></li>
          </ul>
        </div>
        <div class="md:col-span-3 space-y-3 text-sm text-left">
          <span class="font-mono font-bold text-brand-dark tracking-wider block uppercase text-sm">${escapeHtml(businessInfo.business_name)}</span>
          <p class="text-brand-muted leading-relaxed font-normal">${escapeHtml(businessInfo.address)}</p>
          <div class="flex flex-col text-sm text-brand-muted font-mono space-y-1.5 pt-1">
            <span>Phone: <a href="tel:${phoneHref}">${escapeHtml(businessInfo.phone)}</a></span>
            <span>Mobile: <a href="tel:${mobileHref}">${escapeHtml(businessInfo.mobile)}</a></span>
          </div>
        </div>
        <div class="md:col-span-2 space-y-3 font-mono text-sm text-left">
          <span class="font-bold text-brand-dark tracking-wider block uppercase text-sm">FOLLOW US</span>
          <ul class="space-y-1.5 text-brand-muted uppercase">
            <li><a href="${escapeHtml(SOCIAL_LINKS.instagram)}" target="_blank" rel="noopener noreferrer" class="hover:text-brand-accent transition-colors">Instagram</a></li>
            <li><a href="${escapeHtml(SOCIAL_LINKS.facebook)}" target="_blank" rel="noopener noreferrer" class="hover:text-brand-accent transition-colors">Facebook</a></li>
          </ul>
        </div>
      </div>
    </footer>
  `;
}

function renderHomeSsr(data) {
  const { businessInfo, settings, products } = data;
  const festiveEnabled = settings.clay_oven_festive_enabled !== 'false';
  const festiveHeader = settings.clay_oven_festive_header || 'CHRISTMAS PLATTER FOR TWO';
  const festiveSubheader = settings.clay_oven_festive_subheader || 'AVAILABLE FRIDAY 25 – SUNDAY 27';
  const festivePrice = parseFloat(settings.clay_oven_festive_price || '60.00');
  const featuredIds = new Set(['pk-butter-chicken', 'pk-bbq-platter', 'co-lamb-chops', 'bg-smash']);
  const featured = products.filter((p) => featuredIds.has(p.id));

  const timings = {
    monday: settings.clay_oven_timing_monday || '4:00 PM - 9:00 PM',
    tuesday: settings.clay_oven_timing_tuesday || '4:00 PM - 9:00 PM',
    wednesday: settings.clay_oven_timing_wednesday || '4:00 PM - 9:00 PM',
    thursday: settings.clay_oven_timing_thursday || '4:00 PM - 9:00 PM',
    friday: settings.clay_oven_timing_friday || '4:00 PM - 9:00 PM',
    saturday: settings.clay_oven_timing_saturday || '12:00 PM - 9:00 PM',
    sunday: settings.clay_oven_timing_sunday || '10:00 AM - 6:00 PM',
    offset: settings.clay_oven_timing_offset || 'KITCHEN CLOSES 15 MINS PRIOR',
  };

  return `
    <div class="pb-20" id="home-view">
      ${
        festiveEnabled
          ? `
        <section class="relative w-full bg-brand-dark text-brand-beige border-b border-brand-dark/20 overflow-hidden" id="festive-event-section">
          <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 lg:py-12">
            <h1 class="sr-only">Pakistani Restaurant &amp; Takeaway in Shannon, Co. Clare</h1>
            <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-center">
              <div class="lg:col-span-5">
                <img src="/christmas-platter.webp" alt="${escapeHtml(festiveHeader)}" width="896" height="504" fetchpriority="high" decoding="async" class="w-full rounded-2xl object-cover" />
              </div>
              <div class="lg:col-span-7 space-y-4">
                <span class="text-[11px] sm:text-xs tracking-wider text-amber-300 uppercase font-bold block">Seasonal Dine-In Special &bull; ${escapeHtml(festiveSubheader)}</span>
                <h2 class="font-serif text-3xl sm:text-4xl lg:text-5xl font-bold text-white tracking-tight leading-[1.1]">${escapeHtml(festiveHeader)}</h2>
                <p class="text-sm sm:text-base text-brand-beige/85 leading-relaxed max-w-xl">Signature charcoal tandoor skewers, aromatic curries, fresh naan, and dessert served hot to your table.${Number.isFinite(festivePrice) ? ` €${festivePrice.toFixed(2)} for 2.` : ''}</p>
                <div class="flex flex-col sm:flex-row gap-3 pt-1">
                  <a href="/takeaway" class="bg-brand-accent text-white px-7 py-3.5 text-sm font-bold uppercase tracking-wider rounded-full text-center">Order Takeaway / Delivery</a>
                  <a href="/booking" class="bg-amber-400 text-stone-950 px-6 py-3.5 text-sm font-bold uppercase tracking-wider rounded-full text-center">Book a Table</a>
                </div>
              </div>
            </div>
          </div>
        </section>
      `
          : `
        <section class="relative bg-brand-dark text-brand-beige px-4 py-10 sm:px-6 sm:py-16 lg:px-8 lg:py-24 overflow-hidden">
          <div class="relative z-10 max-w-4xl mx-auto text-center space-y-4 sm:space-y-6">
            <span class="text-[11px] sm:text-xs tracking-wider text-brand-beige uppercase font-semibold">Shannon, Co. Clare &bull; Charcoal Tandoor</span>
            <h1 class="font-serif text-3xl sm:text-5xl md:text-6xl font-bold text-white tracking-tight leading-[1.1]">Pakistani Restaurant &amp; Takeaway in Shannon, Co. Clare</h1>
            <p class="font-sans text-sm sm:text-base md:text-lg text-brand-beige/90 max-w-2xl mx-auto">Authentic 100% Halal charcoal clay-oven cuisine. Freshly marinated kebabs, slow-cooked curries, and blistered naan breads fired to order.</p>
            <div class="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <a href="/takeaway" class="bg-brand-accent text-white px-8 py-3.5 text-sm font-bold tracking-wider uppercase rounded-full">Order Takeaway / Delivery</a>
              <a href="/booking" class="bg-white/10 text-white border border-white/20 px-7 py-3.5 text-sm font-bold tracking-wider uppercase rounded-full">Book a Table</a>
            </div>
          </div>
        </section>
      `
      }

      <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6 sm:mt-8">
        <div class="grid grid-cols-1 md:grid-cols-3 rounded-2xl border border-brand-dark/[0.08] bg-white overflow-hidden">
          <div class="p-5 sm:p-7 space-y-2"><h3 class="font-serif text-lg font-bold">The 400°C Clay Oven</h3><p class="text-sm text-brand-muted">Our traditional clay tandoor locking in deep smoky oak flavours, producing perfectly charred skewers and fluffy, blistered naan breads.</p></div>
          <div class="p-5 sm:p-7 space-y-2"><h3 class="font-serif text-lg font-bold">Caring Recipe Craft</h3><p class="text-sm text-brand-muted">Family-owned recipes passed down through generations. Prepared from scratch using locally sourced Irish ingredients and premium Pakistani spices.</p></div>
          <div class="p-5 sm:p-7 space-y-2"><h3 class="font-serif text-lg font-bold">Allergens Declared</h3><p class="text-sm text-brand-muted">We are deeply transparent about our food. Each dish includes specific regulatory allergen lists to keep your dining safe and comfortable.</p></div>
        </div>
      </section>

      <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-16 space-y-4">
        <span class="font-mono text-sm tracking-widest text-brand-accent uppercase font-bold block">OUR STORY</span>
        <h2 class="font-serif text-3xl sm:text-4xl font-bold tracking-tight text-brand-dark">Family Roots, Flame-Grilled Passions.</h2>
        <p class="text-sm sm:text-base text-brand-muted leading-relaxed">The Royal Clay Oven is a proudly family-run restaurant serving high-grade, freshly prepared Pakistani cuisine in Ireland. Every single kebab, chicken thigh, and flatbread is cooked with extreme care and rich, authentic flavor profiles.</p>
        <a href="/booking" class="inline-flex items-center text-sm font-mono text-brand-dark hover:text-brand-accent font-bold uppercase">Inquire About Catering</a>
      </section>

      <section class="bg-white border-y border-brand-dark/[0.08] py-12 sm:py-16 mt-12">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div class="flex flex-col sm:flex-row sm:items-end justify-between mb-6 gap-3">
            <div>
              <span class="text-xs tracking-widest text-brand-accent uppercase font-bold block mb-1">Popular Favorites</span>
              <h2 class="font-serif text-2xl sm:text-3xl font-bold tracking-tight">Our Signature Selection</h2>
            </div>
            <div class="flex flex-wrap gap-2">
              <a href="/menu" class="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand-dark bg-brand-beige border border-brand-dark/[0.08] px-4 py-2 rounded-full">View Menu</a>
              <a href="/takeaway" class="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand-dark bg-brand-beige border border-brand-dark/[0.08] px-4 py-2 rounded-full">Browse Full Menu</a>
            </div>
          </div>
          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            ${featured
              .map(
                (item) => `
              <div class="border border-brand-dark/[0.08] bg-brand-beige/70 p-4 rounded-2xl space-y-2">
                <span class="text-[11px] tracking-wider text-brand-accent uppercase font-bold block">${escapeHtml(item.category)}</span>
                <h3 class="font-serif text-base sm:text-lg font-bold text-brand-dark">${escapeHtml(item.name)}</h3>
                <p class="text-xs sm:text-sm text-brand-muted">${escapeHtml(item.description)}</p>
                <div class="pt-2 flex items-center justify-between">
                  <span class="text-base font-extrabold text-brand-dark">&euro;${(Number(item.price) || 0).toFixed(2)}</span>
                  <a href="/takeaway" class="bg-brand-dark text-white text-xs font-bold px-4 py-2 rounded-full">Order</a>
                </div>
              </div>
            `
              )
              .join('')}
          </div>
        </div>
      </section>

      <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12">
        <div class="grid grid-cols-1 lg:grid-cols-3 rounded-2xl border border-brand-dark/[0.08] bg-white overflow-hidden">
          <div class="p-8 space-y-3">
            <h3 class="font-serif text-2xl font-bold">Location &amp; Contact</h3>
            <p class="text-sm text-brand-muted">${escapeHtml(businessInfo.address)}</p>
            <p class="text-sm text-brand-muted font-mono">Phone: ${escapeHtml(businessInfo.phone)} &bull; Mobile: ${escapeHtml(businessInfo.mobile)}</p>
          </div>
          <div class="p-8 space-y-2 font-mono text-sm">
            <h3 class="font-serif text-2xl font-bold font-sans">Opening Hours</h3>
            <div>MONDAY: ${escapeHtml(timings.monday)}</div>
            <div>TUESDAY: ${escapeHtml(timings.tuesday)}</div>
            <div>WEDNESDAY: ${escapeHtml(timings.wednesday)}</div>
            <div>THURSDAY: ${escapeHtml(timings.thursday)}</div>
            <div>FRIDAY: ${escapeHtml(timings.friday)}</div>
            <div>SATURDAY: ${escapeHtml(timings.saturday)}</div>
            <div>SUNDAY: ${escapeHtml(timings.sunday)}</div>
            <div class="mt-2 p-2.5 bg-emerald-50/70 border border-emerald-700/20 rounded-lg text-xs">
              <div class="font-bold text-emerald-800 uppercase">Christmas Hours (25–27 Dec)</div>
              ${CHRISTMAS_HOURS.map((c) => `<div>${escapeHtml(c.label)}: <strong>${escapeHtml(c.time)}</strong></div>`).join('')}
            </div>
            <div class="text-brand-accent font-bold">${escapeHtml(timings.offset)}</div>
          </div>
          <div class="p-8 space-y-4 bg-brand-dark text-brand-beige">
            <h3 class="font-serif text-2xl font-bold">Outdoor Catering &amp; Private Hall</h3>
            <p class="text-sm text-brand-beige/80">Host your family functions, birthdays, corporate retreats or in-house celebrations of up to 50 guests.</p>
            <a href="/booking" class="inline-block w-full text-center bg-brand-accent text-white py-3.5 text-sm font-mono font-bold uppercase">Inquire Event Space</a>
          </div>
        </div>
      </section>

      <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12">
        <div class="bg-white rounded-2xl border border-brand-dark/[0.08] p-6 sm:p-8 space-y-4">
          <span class="font-mono text-xs tracking-widest text-brand-accent uppercase font-bold block">LOCAL DELIVERY &amp; COLLECTION</span>
          <h2 class="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-brand-dark">Serving Shannon, Shannon Airport &amp; County Clare</h2>
          <p class="text-sm text-brand-muted leading-relaxed">Located at Ballycasey Craft and Design Centre just 5 minutes from Shannon Airport and the N19/M18 corridor between Ennis and Limerick, we offer hot takeaway collection and local delivery across Shannon Town (Ballycasey, Drumgeely, Tullyvarraga, Smithstown), Bunratty, Newmarket-on-Fergus, Sixmilebridge, and Cratloe.</p>
          <div class="flex flex-wrap gap-3">
            <a href="/takeaway" class="bg-brand-dark text-white text-xs font-bold uppercase px-5 py-2.5 rounded-full">Order Online</a>
            <a href="${escapeHtml(businessInfo.maps_url)}" class="bg-brand-beige text-brand-dark text-xs font-bold uppercase px-5 py-2.5 rounded-full border border-brand-dark/10">Directions on Google Maps</a>
            <a href="${escapeHtml(SOCIAL_LINKS.instagram)}" target="_blank" rel="noopener noreferrer" class="text-xs font-mono font-bold uppercase text-brand-dark px-3 py-2.5">Instagram</a>
            <a href="${escapeHtml(SOCIAL_LINKS.facebook)}" target="_blank" rel="noopener noreferrer" class="text-xs font-mono font-bold uppercase text-brand-dark px-3 py-2.5">Facebook</a>
          </div>
        </div>
      </section>

      <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12">
        <div class="bg-white rounded-2xl border border-brand-dark/[0.08] p-6 sm:p-8 space-y-4">
          <span class="font-mono text-xs tracking-widest text-brand-accent uppercase font-bold block">FREQUENTLY ASKED QUESTIONS</span>
          <h2 class="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-brand-dark">Halal, Allergens, Hours &amp; Delivery Info</h2>
          <div class="divide-y divide-brand-dark/10">
            ${HOME_FAQS.map((faq) => `
              <details class="py-3">
                <summary class="cursor-pointer font-semibold text-brand-dark">${escapeHtml(faq.question)}</summary>
                <p class="mt-2 text-sm text-brand-muted leading-relaxed">${escapeHtml(faq.answer)}</p>
              </details>
            `).join('')}
          </div>
        </div>
      </section>
    </div>
  `;
}

function renderMenuSsr(data) {
  const { categories, products } = data;
  const byCategory = new Map();
  for (const c of categories) {
    byCategory.set(c.name, []);
  }
  for (const p of products) {
    if (!byCategory.has(p.category)) byCategory.set(p.category, []);
    byCategory.get(p.category).push(p);
  }

  let sectionsHtml = '';
  for (const [catName, items] of byCategory.entries()) {
    if (!items || items.length === 0) continue;
    sectionsHtml += `
      <section class="space-y-4">
        <h2 class="font-serif text-2xl font-bold text-brand-dark border-b border-brand-dark/10 pb-2">${escapeHtml(catName)}</h2>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          ${items
            .map(
              (item) => `
            <article class="bg-white border border-brand-dark/[0.08] rounded-2xl p-4 flex justify-between gap-4">
              <div class="space-y-1">
                <h3 class="font-serif text-base font-bold text-brand-dark">${escapeHtml(item.name)}${item.isVeg ? ' <span class="text-xs text-emerald-700 font-sans">(Vegetarian)</span>' : ''}</h3>
                ${item.description ? `<p class="text-xs sm:text-sm text-brand-muted">${escapeHtml(item.description)}</p>` : ''}
              </div>
              <div class="font-mono text-sm font-bold text-brand-dark shrink-0">&euro;${(Number(item.price) || 0).toFixed(2)}</div>
            </article>
          `
            )
            .join('')}
        </div>
      </section>
    `;
  }

  return `
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20 space-y-10" id="menu-view">
      <div class="text-center max-w-2xl mx-auto pt-6 sm:pt-8 space-y-3">
        <span class="text-xs tracking-widest text-brand-accent uppercase font-bold px-2.5 py-1 bg-brand-dark/5 rounded-full inline-block">THE BOOKLET</span>
        <h1 class="text-2xl sm:text-4xl font-bold tracking-tight text-brand-dark">Our Traditional Menu</h1>
        <p class="text-xs sm:text-sm text-brand-muted leading-relaxed">Everything prepared freshly in-house. 100% Halal Pakistani cuisine, clay-oven naans, kebabs, burgers, and pizzas.</p>
        <div class="pt-2">
          <a href="/takeaway" class="inline-block bg-brand-accent text-white text-xs font-bold uppercase tracking-wider px-6 py-2.5 rounded-full">Order Online / Takeaway</a>
        </div>
      </div>
      ${sectionsHtml}
    </div>
  `;
}

function renderTakeawaySsr(data) {
  const { categories, products } = data;
  const byCategory = new Map();
  for (const c of categories) byCategory.set(c.name, []);
  for (const p of products) {
    if (!byCategory.has(p.category)) byCategory.set(p.category, []);
    byCategory.get(p.category).push(p);
  }

  let sectionsHtml = '';
  for (const [catName, items] of byCategory.entries()) {
    if (!items || items.length === 0) continue;
    sectionsHtml += `
      <section class="space-y-3">
        <h2 class="font-serif text-xl font-bold text-brand-dark">${escapeHtml(catName)}</h2>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
          ${items
            .map(
              (item) => `
            <div class="bg-white border border-brand-dark/[0.08] rounded-2xl p-4 flex justify-between gap-4">
              <div>
                <h3 class="font-bold text-sm sm:text-base text-brand-dark">${escapeHtml(item.name)}</h3>
                ${item.description ? `<p class="text-xs text-brand-muted mt-0.5">${escapeHtml(item.description)}</p>` : ''}
              </div>
              <span class="font-mono text-sm font-bold text-brand-dark shrink-0">&euro;${(Number(item.price) || 0).toFixed(2)}</span>
            </div>
          `
            )
            .join('')}
        </div>
      </section>
    `;
  }

  return `
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20 space-y-8" id="order-takeaway-view">
      <div class="pt-5 space-y-2">
        <h1 class="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-brand-dark">Order Online</h1>
        <p class="text-xs sm:text-sm text-brand-muted">Fresh charcoal-fired Pakistani cuisine &bull; 100% Halal collection &amp; local delivery in Shannon, Co. Clare. Use code <strong>10CLAYOVEN</strong> for 10% off €15+ orders.</p>
      </div>
      ${sectionsHtml}
    </div>
  `;
}

function renderBookingSsr(data) {
  const { businessInfo, settings } = data;
  return `
    <div class="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-20 space-y-8" id="booking-view">
      <div class="text-center max-w-2xl mx-auto space-y-3">
        <span class="text-xs tracking-widest text-brand-accent uppercase font-bold block">RESERVATIONS &amp; EVENTS</span>
        <h1 class="font-serif text-3xl sm:text-4xl font-bold tracking-tight text-brand-dark">Book a Table at The Royal Clay Oven</h1>
        <p class="text-sm text-brand-muted">Reserve indoor dining or private hall events up to 50 guests at ${escapeHtml(businessInfo.address)}.</p>
      </div>
      <div class="bg-white border border-brand-dark/[0.08] rounded-2xl p-6 space-y-3 text-sm text-brand-muted">
        <h2 class="font-serif text-xl font-bold text-brand-dark">Opening Hours &amp; Direct Contact</h2>
        <p>Monday – Friday: ${escapeHtml(settings.clay_oven_timing_monday || '4:00 PM - 9:00 PM')}</p>
        <p>Saturday: ${escapeHtml(settings.clay_oven_timing_saturday || '12:00 PM - 9:00 PM')} &bull; Sunday: ${escapeHtml(settings.clay_oven_timing_sunday || '10:00 AM - 6:00 PM')}</p>
        <p>Christmas Hours (25–27 Dec): Fri &amp; Sat 12:00 PM - 9:00 PM &bull; Sun 1:00 PM - 5:00 PM</p>
        <p>Phone: <a href="tel:${escapeHtml(String(businessInfo.phone || '').replace(/\s+/g, ''))}">${escapeHtml(businessInfo.phone)}</a> &bull; Mobile: <a href="tel:${escapeHtml(String(businessInfo.mobile || '').replace(/\s+/g, ''))}">${escapeHtml(businessInfo.mobile)}</a></p>
        <div class="pt-2 flex flex-wrap gap-3">
          <a href="/menu" class="px-5 py-2.5 rounded-full bg-brand-beige text-brand-dark text-xs font-bold uppercase">View Menu</a>
          <a href="/takeaway" class="px-5 py-2.5 rounded-full bg-brand-accent text-white text-xs font-bold uppercase">Order Takeaway</a>
        </div>
      </div>
    </div>
  `;
}

function renderPrivateShellSsr(tab) {
  const headings = {
    admin: 'Admin Console Sign In',
    profile: 'My Profile',
    history: 'Order & Booking History',
  };
  return `
    <div class="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
      <h1 class="font-serif text-3xl font-bold text-brand-dark">${escapeHtml(headings[tab] || 'Account')}</h1>
      <p class="text-sm text-brand-muted">Authentication required to view this page.</p>
      <a href="/" class="inline-block bg-brand-dark text-white text-xs font-bold uppercase tracking-wider px-6 py-3 rounded-full">Return Home</a>
    </div>
  `;
}

function renderNotFoundSsr() {
  return `
    <div class="max-w-2xl mx-auto px-4 py-20 text-center space-y-5" id="not-found-view">
      <span class="font-mono text-xs tracking-widest text-brand-accent uppercase font-bold block">404 &bull; PAGE NOT FOUND</span>
      <h1 class="font-serif text-3xl sm:text-4xl font-bold text-brand-dark">We couldn&rsquo;t find that page.</h1>
      <p class="text-sm text-brand-muted leading-relaxed">The link may be outdated or mistyped. Explore our 100% Halal Pakistani menu, order takeaway online, or reserve a table in Shannon, Co. Clare.</p>
      <div class="flex flex-wrap items-center justify-center gap-3 pt-2">
        <a href="/" class="bg-brand-dark text-white text-xs font-bold uppercase tracking-wider px-6 py-3 rounded-full">Go to Homepage</a>
        <a href="/menu" class="bg-brand-accent text-white text-xs font-bold uppercase tracking-wider px-6 py-3 rounded-full">View Menu</a>
        <a href="/takeaway" class="bg-white border border-brand-dark/15 text-brand-dark text-xs font-bold uppercase tracking-wider px-6 py-3 rounded-full">Order Online</a>
        <a href="/booking" class="bg-white border border-brand-dark/15 text-brand-dark text-xs font-bold uppercase tracking-wider px-6 py-3 rounded-full">Book a Table</a>
      </div>
    </div>
  `;
}

function replaceTag(html, regex, replacement) {
  return regex.test(html) ? html.replace(regex, replacement) : html;
}

export async function renderAppHtml(pathname, templateHtml, pool) {
  const meta = getRouteMeta(pathname);
  let html = templateHtml;

  html = replaceTag(html, /<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(meta.title)}</title>`);
  html = replaceTag(
    html,
    /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="description" content="${escapeHtml(meta.description)}" />`
  );
  html = replaceTag(
    html,
    /<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="robots" content="${escapeHtml(meta.robots)}" />`
  );
  html = replaceTag(
    html,
    /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i,
    `<link rel="canonical" href="${escapeHtml(meta.canonical)}" />`
  );
  html = replaceTag(
    html,
    /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:title" content="${escapeHtml(meta.ogTitle)}" />`
  );
  html = replaceTag(
    html,
    /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:description" content="${escapeHtml(meta.ogDescription)}" />`
  );
  html = replaceTag(
    html,
    /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:url" content="${escapeHtml(meta.ogUrl)}" />`
  );
  html = replaceTag(
    html,
    /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:title" content="${escapeHtml(meta.ogTitle)}" />`
  );
  html = replaceTag(
    html,
    /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:description" content="${escapeHtml(meta.ogDescription)}" />`
  );

  let data;
  if (meta.is404 || meta.noindex) {
    data = {
      businessInfo: getDefaultBusinessInfo(),
      settings: {},
      categories: [],
      products: [],
      dbMenuLoaded: false,
    };
  } else {
    data = await loadSsrStoreData(pool);
  }

  // Condition 2: Only add priced Menu JSON-LD on /menu when live DB menu succeeded
  if (meta.tab === 'menu' && data.dbMenuLoaded && data.products.length > 0) {
    const menuLd = buildMenuJsonLd(data.categories, data.products);
    const ldScript = `\n    <script type="application/ld+json" id="ssr-menu-jsonld">${safeJsonLd(menuLd)}</script>\n  </head>`;
    html = html.replace('</head>', ldScript);
  }
  if (meta.tab === 'home') {
    html = html.replace('</head>', `\n    <link rel="preload" as="image" href="/christmas-platter.webp" fetchpriority="high" />\n  </head>`);
  }

  let bodyInner = '';
  if (meta.is404) {
    bodyInner = renderNotFoundSsr();
  } else if (meta.tab === 'home') {
    bodyInner = renderHomeSsr(data);
  } else if (meta.tab === 'menu') {
    bodyInner = renderMenuSsr(data);
  } else if (meta.tab === 'takeaway') {
    bodyInner = renderTakeawaySsr(data);
  } else if (meta.tab === 'booking') {
    bodyInner = renderBookingSsr(data);
  } else {
    bodyInner = renderPrivateShellSsr(meta.tab);
  }

  const fullSsrMarkup = `
    <div class="min-h-screen flex flex-col bg-brand-beige text-brand-dark selection:bg-brand-accent selection:text-white">
      ${renderSsrHeader(meta.tab, data.businessInfo.business_name)}
      <main id="main-content" class="flex-grow pt-0 font-sans">${bodyInner}</main>
      ${renderSsrFooter(data.businessInfo)}
    </div>
  `;

  html = html.replace('<div id="root"></div>', `<div id="root">${fullSsrMarkup}</div>`);

  return { html, meta };
}
