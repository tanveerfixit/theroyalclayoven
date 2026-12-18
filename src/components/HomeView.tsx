/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { ChefHat, ShoppingBag, Calendar, Phone, Clock, MapPin, ArrowRight, ShieldCheck, Heart, Sparkles, X, Check, CheckCircle, Utensils, User, Mail } from 'lucide-react';
import { MENU_ITEMS } from '../data/menu';
import { BottomSheetDialog } from './BottomSheetDialog';
import { TAB_TO_PATH, CHRISTMAS_HOURS, HOME_FAQS, SOCIAL_LINKS } from '../utils/seoMeta';

interface HomeViewProps {
  setCurrentTab: (tab: string) => void;
  businessInfo: {
    business_name: string;
    address: string;
    maps_url: string;
    phone: string;
    mobile: string;
    whatsapp: string;
    email: string;
  };
  storeSettings: Record<string, string>;
}

// Helper function to optimize Unsplash image query parameters for improved mobile page speed
const optimizeUnsplashUrl = (url: string, width: number, quality: number = 70): string => {
  if (!url || !url.includes('images.unsplash.com')) return url;
  try {
    const urlObj = new URL(url);
    urlObj.searchParams.set('w', width.toString());
    urlObj.searchParams.set('q', quality.toString());
    urlObj.searchParams.set('fm', 'webp');
    urlObj.searchParams.set('auto', 'format');
    urlObj.searchParams.set('fit', 'crop');
    return urlObj.toString();
  } catch (e) {
    return url;
  }
};


export const HomeView: React.FC<HomeViewProps> = ({ setCurrentTab, businessInfo: parentBusinessInfo, storeSettings }) => {
  // Operational timings states
  const [weeklyTimings, setWeeklyTimings] = React.useState({
    monday: localStorage.getItem('clay_oven_timing_monday') || '4:00 PM - 9:00 PM',
    tuesday: localStorage.getItem('clay_oven_timing_tuesday') || '4:00 PM - 9:00 PM',
    wednesday: localStorage.getItem('clay_oven_timing_wednesday') || '4:00 PM - 9:00 PM',
    thursday: localStorage.getItem('clay_oven_timing_thursday') || '4:00 PM - 9:00 PM',
    friday: localStorage.getItem('clay_oven_timing_friday') || '4:00 PM - 9:00 PM',
    saturday: localStorage.getItem('clay_oven_timing_saturday') || '12:00 PM - 9:00 PM',
    sunday: localStorage.getItem('clay_oven_timing_sunday') || '10:00 AM - 6:00 PM',
    offset: localStorage.getItem('clay_oven_timing_offset') || 'KITCHEN CLOSES 15 MINS PRIOR'
  });

  const [noticeText, setNoticeText] = React.useState(localStorage.getItem('clay_oven_notice_text') || 'We are Still Working on Website, for online order please contact.');
  const [noticePhone, setNoticePhone] = React.useState(localStorage.getItem('clay_oven_notice_phone') || '089 489 9950');
  const [noticeEnabled, setNoticeEnabled] = React.useState(localStorage.getItem('clay_oven_notice_enabled') === 'true');

  const [businessInfo, setBusinessInfo] = React.useState(parentBusinessInfo);

  React.useEffect(() => {
    setBusinessInfo(parentBusinessInfo);
  }, [parentBusinessInfo]);

  const [showWarningModal, setShowWarningModal] = React.useState(false);

  // Dynamic Festive / Special Offer State
  const getValidImageUrl = (raw: string | null, fallback: string = ''): string => {
    if (!raw) return fallback;
    if (raw.startsWith('http://') || raw.startsWith('https://') || raw.startsWith('/')) return raw;
    if (raw.startsWith('data:image/') && raw.includes(';base64,') && raw.length > 100) return raw;
    return fallback;
  };

  const [festiveEnabled, setFestiveEnabled] = React.useState(localStorage.getItem('clay_oven_festive_enabled') !== 'false');
  const [festiveDisplayMode, setFestiveDisplayMode] = React.useState<'banner' | 'text' | 'card_with_image'>(() => (localStorage.getItem('clay_oven_festive_display_mode') as any) || 'card_with_image');
  const [imageFestiveBanner, setImageFestiveBanner] = React.useState(() => getValidImageUrl(localStorage.getItem('clay_oven_image_festive_banner'), '/christmas-platter.webp'));
  const [festiveTargetDishId, setFestiveTargetDishId] = React.useState(localStorage.getItem('clay_oven_festive_target_dish_id') || 'pk-christmas-platter');
  const [festiveBannerCtaEnabled, setFestiveBannerCtaEnabled] = React.useState(localStorage.getItem('clay_oven_festive_banner_cta_enabled') !== 'false');
  const [festiveBannerCtaText, setFestiveBannerCtaText] = React.useState(localStorage.getItem('clay_oven_festive_banner_cta_text') || 'Order Christmas Platter');
  const [festiveBannerAlt, setFestiveBannerAlt] = React.useState(localStorage.getItem('clay_oven_festive_banner_alt') || 'Christmas Platter for Two');
  const [festiveHeader, setFestiveHeader] = React.useState(localStorage.getItem('clay_oven_festive_header') || "CHRISTMAS PLATTER FOR TWO");
  const [festiveSubheader, setFestiveSubheader] = React.useState(localStorage.getItem('clay_oven_festive_subheader') || 'AVAILABLE FRIDAY 25 – SUNDAY 27');
  const [festiveDescription, setFestiveDescription] = React.useState(localStorage.getItem('clay_oven_festive_description') || `A festive feast made for sharing!

Friday & Saturday: 12pm – 9pm
Sunday: 1pm – 5pm`);
  const [festivePrice, setFestivePrice] = React.useState(localStorage.getItem('clay_oven_festive_price') || '60.00');
  const [festivePriceLabel, setFestivePriceLabel] = React.useState(localStorage.getItem('clay_oven_festive_price_label') || 'FOR TWO:');
  const [festiveItemsRaw, setFestiveItemsRaw] = React.useState(localStorage.getItem('clay_oven_festive_items') || `The Royal Kebab | Four different chicken marinades, grilled together on a skewer.
Chapli Kebab | Traditional spiced minced beef kebab, pan-fried to perfection.
Lamb Rogan Josh | Rich, aromatic lamb curry.
BBQ Lamb Chops | Tender lamb chops, marinated and grilled with smoky barbecue flavour.
Fragrant Pilau Rice | Basmati rice cooked with whole aromatic spices.
2 Fresh Naan | Hot baked in traditional clay oven.
Mango Chutney | Sweet & tangy mango relish.
Green Chutney | Fresh mint & coriander dip.
Mint Yoghurt | Cooling spiced raita dip.
Gajar Ka Halwa | Traditional sweet carrot dessert.`);

  // Self-hosted Gallery Image States
  const [imageHeroBg, setImageHeroBg] = React.useState(() => getValidImageUrl(localStorage.getItem('clay_oven_image_hero_bg'), '/hero-bg.webp'));
  const [imageHeritageLeft, setImageHeritageLeft] = React.useState(() => getValidImageUrl(localStorage.getItem('clay_oven_image_heritage_left'), 'https://images.unsplash.com/photo-1627308595229-7830a5c91f9f?auto=format&fit=crop&w=500&q=70&fm=webp'));
  const [imageHeritageRight, setImageHeritageRight] = React.useState(() => getValidImageUrl(localStorage.getItem('clay_oven_image_heritage_right'), 'https://images.unsplash.com/photo-1603360946369-dc9bb6258143?auto=format&fit=crop&w=500&q=70&fm=webp'));

  // Load settings from props
  React.useEffect(() => {
    if (!storeSettings || Object.keys(storeSettings).length === 0) return;
    const data = storeSettings;
    setWeeklyTimings({
      monday: data.clay_oven_timing_monday || weeklyTimings.monday,
      tuesday: data.clay_oven_timing_tuesday || weeklyTimings.tuesday,
      wednesday: data.clay_oven_timing_wednesday || weeklyTimings.wednesday,
      thursday: data.clay_oven_timing_thursday || weeklyTimings.thursday,
      friday: data.clay_oven_timing_friday || weeklyTimings.friday,
      saturday: data.clay_oven_timing_saturday || weeklyTimings.saturday,
      sunday: data.clay_oven_timing_sunday || weeklyTimings.sunday,
      offset: data.clay_oven_timing_offset || weeklyTimings.offset
    });

    if (data.clay_oven_notice_text) {
      setNoticeText(data.clay_oven_notice_text);
      localStorage.setItem('clay_oven_notice_text', data.clay_oven_notice_text);
    }
    if (data.clay_oven_notice_phone) {
      setNoticePhone(data.clay_oven_notice_phone);
      localStorage.setItem('clay_oven_notice_phone', data.clay_oven_notice_phone);
    }
    if (data.clay_oven_notice_enabled !== undefined) {
      const enabled = data.clay_oven_notice_enabled !== 'false';
      setNoticeEnabled(enabled);
      setShowWarningModal(enabled);
      localStorage.setItem('clay_oven_notice_enabled', String(enabled));
    } else {
      setShowWarningModal(noticeEnabled);
    }

    if (data.clay_oven_festive_enabled !== undefined) setFestiveEnabled(data.clay_oven_festive_enabled !== 'false');
    if (data.clay_oven_festive_display_mode) {
      setFestiveDisplayMode(data.clay_oven_festive_display_mode as 'banner' | 'text');
      localStorage.setItem('clay_oven_festive_display_mode', data.clay_oven_festive_display_mode);
    }
    if (data.clay_oven_festive_target_dish_id !== undefined) {
      setFestiveTargetDishId(data.clay_oven_festive_target_dish_id);
      localStorage.setItem('clay_oven_festive_target_dish_id', data.clay_oven_festive_target_dish_id);
    }
    if (data.clay_oven_festive_banner_cta_enabled !== undefined) {
      const ctaEn = data.clay_oven_festive_banner_cta_enabled !== 'false';
      setFestiveBannerCtaEnabled(ctaEn);
      localStorage.setItem('clay_oven_festive_banner_cta_enabled', String(ctaEn));
    }
    if (data.clay_oven_festive_banner_cta_text) {
      setFestiveBannerCtaText(data.clay_oven_festive_banner_cta_text);
      localStorage.setItem('clay_oven_festive_banner_cta_text', data.clay_oven_festive_banner_cta_text);
    }
    if (data.clay_oven_festive_banner_alt) {
      setFestiveBannerAlt(data.clay_oven_festive_banner_alt);
      localStorage.setItem('clay_oven_festive_banner_alt', data.clay_oven_festive_banner_alt);
    }
    if (data.clay_oven_festive_header) setFestiveHeader(data.clay_oven_festive_header);
    if (data.clay_oven_festive_subheader) setFestiveSubheader(data.clay_oven_festive_subheader);
    if (data.clay_oven_festive_description) setFestiveDescription(data.clay_oven_festive_description);
    if (data.clay_oven_festive_price) setFestivePrice(data.clay_oven_festive_price);
    if (data.clay_oven_festive_price_label) setFestivePriceLabel(data.clay_oven_festive_price_label);
    if (data.clay_oven_festive_items) setFestiveItemsRaw(data.clay_oven_festive_items);
  }, [storeSettings]);

  // Load images individually
  React.useEffect(() => {
    const fetchImage = async (key: string, setter: (val: string) => void) => {
      try {
        const res = await fetch(`/api/settings/images/${key}`);
        if (res.ok) {
          const data = await res.json();
          const valid = getValidImageUrl(data?.value);
          if (valid) {
            setter(valid);
            try {
              localStorage.setItem(key, valid);
            } catch {
              // Ignore quota errors when storing large base64 images
            }
          }
        }
      } catch (err) {
        // Silently use fallback
      }
    };

    fetchImage('clay_oven_image_hero_bg', setImageHeroBg);
    fetchImage('clay_oven_image_heritage_left', setImageHeritageLeft);
    fetchImage('clay_oven_image_heritage_right', setImageHeritageRight);
    fetchImage('clay_oven_image_festive_banner', setImageFestiveBanner);
  }, []);

  // Listen to business info updates
  React.useEffect(() => {
    const handler = async () => {
      try {
        const res = await fetch('/api/business-info');
        if (res.ok) {
          const data = await res.json();
          setBusinessInfo({
            business_name: data.business_name || 'THE ROYAL CLAY OVEN',
            address: data.address || 'Ballycasey Craft and Design Centre, Shannon, County Clare V14 AW71',
            maps_url: data.maps_url || 'https://maps.google.com/?q=The+Royal+Clay+Oven+Ballycasey+Craft+And+Design+Centre+Shannon+County+Clare+V14+AW71',
            phone: data.phone || '061 703 513',
            mobile: data.mobile || '089 489 9950',
            whatsapp: data.whatsapp || '089 489 9950',
            email: data.email || 'sales@clayoven.ie'
          });
        }
      } catch (err) {
        console.error('Failed to reload business info:', err);
      }
    };
    window.addEventListener('business_info_updated', handler);
    return () => window.removeEventListener('business_info_updated', handler);
  }, []);

  const parsedFestiveItems = festiveItemsRaw
    .split('\n')
    .map(line => line.trim())
    .filter(line => line.length > 0)
    .map(line => {
      const parts = line.split('|');
      const name = parts[0]?.trim() || '';
      const description = parts[1]?.trim() || '';
      return { name, description };
    });

  const parsedPrice = parseFloat(festivePrice);
  const hasPrice = festivePrice && !isNaN(parsedPrice) && parsedPrice > 0;

  // Interactive Day & Time selection for event platter (Dine-in booking)
  const [eventDay, setEventDay] = React.useState<'Friday 25th' | 'Saturday 26th' | 'Sunday 27th'>('Friday 25th');
  const [eventTimeSlot, setEventTimeSlot] = React.useState<string>('18:00');
  const [bookingName, setBookingName] = React.useState('');
  const [bookingEmail, setBookingEmail] = React.useState('');
  const [bookingPhone, setBookingPhone] = React.useState('');
  const [bookingGuests, setBookingGuests] = React.useState(2);
  const [isSubmittingBooking, setIsSubmittingBooking] = React.useState(false);
  const [bookingSuccess, setBookingSuccess] = React.useState<{ id: string; day: string; time: string; guests: number; name: string; email: string } | null>(null);
  const [bookingError, setBookingError] = React.useState<string | null>(null);

  // Pre-fill user profile if logged in
  React.useEffect(() => {
    const storedUser = localStorage.getItem('clay_oven_google_user');
    if (storedUser) {
      try {
        const u = JSON.parse(storedUser);
        if (u.name) setBookingName(u.name);
        if (u.email) setBookingEmail(u.email);
        if (u.phone) setBookingPhone(u.phone);
      } catch (e) {
        // ignore
      }
    }
  }, []);

  const availableTimeSlots = React.useMemo(() => {
    if (eventDay === 'Sunday 27th') {
      return [
        { label: '1:00 PM', value: '13:00' },
        { label: '1:30 PM', value: '13:30' },
        { label: '2:00 PM', value: '14:00' },
        { label: '2:30 PM', value: '14:30' },
        { label: '3:00 PM', value: '15:00' },
        { label: '3:30 PM', value: '15:30' },
        { label: '4:00 PM', value: '16:00' },
        { label: '4:30 PM', value: '16:30' },
        { label: '5:00 PM', value: '17:00' },
      ];
    }
    return [
      { label: '12:00 PM', value: '12:00' },
      { label: '1:00 PM', value: '13:00' },
      { label: '2:00 PM', value: '14:00' },
      { label: '3:00 PM', value: '15:00' },
      { label: '4:00 PM', value: '16:00' },
      { label: '5:00 PM', value: '17:00' },
      { label: '6:00 PM', value: '18:00' },
      { label: '7:00 PM', value: '19:00' },
      { label: '8:00 PM', value: '20:00' },
      { label: '8:30 PM', value: '20:30' },
    ];
  }, [eventDay]);

  React.useEffect(() => {
    const isValid = availableTimeSlots.some(s => s.value === eventTimeSlot);
    if (!isValid && availableTimeSlots.length > 0) {
      setEventTimeSlot(availableTimeSlots[0].value);
    }
  }, [availableTimeSlots, eventTimeSlot]);

  const [isFestiveBookingOpen, setIsFestiveBookingOpen] = React.useState(false);

  // Direct Dine-in Table Booking submission
  const handleDirectDineInBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    setBookingError(null);

    if (!bookingName.trim()) {
      setBookingError('Please enter your full name.');
      return;
    }
    if (!bookingEmail.trim() || !bookingEmail.includes('@')) {
      setBookingError('Please enter a valid email address.');
      return;
    }
    if (!bookingPhone.trim() || bookingPhone.replace(/\D/g, '').length < 7) {
      setBookingError('Please enter a valid mobile number.');
      return;
    }

    setIsSubmittingBooking(true);
    try {
      const slotLabel = availableTimeSlots.find(s => s.value === eventTimeSlot)?.label || eventTimeSlot;
      const year = new Date().getFullYear();
      const dateStr = eventDay.includes('25') ? `${year}-12-25` : eventDay.includes('26') ? `${year}-12-26` : `${year}-12-27`;
      const bookingId = `BK-${Date.now().toString().slice(-6)}`;

      const newBooking = {
        id: bookingId,
        name: bookingName.trim(),
        email: bookingEmail.trim(),
        phone: bookingPhone.trim(),
        partySize: bookingGuests,
        date: dateStr,
        time: eventTimeSlot,
        diningArea: 'Indoor',
        specialRequests: `Christmas Platter for Two (Dine-in Feast - ${eventDay} at ${slotLabel})`,
        status: 'Pending',
        createdAt: new Date().toISOString()
      };

      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newBooking)
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Failed to submit booking');
      }

      // Save locally
      const existing = JSON.parse(localStorage.getItem('clay_oven_bookings') || '[]');
      existing.unshift(newBooking);
      localStorage.setItem('clay_oven_bookings', JSON.stringify(existing));
      window.dispatchEvent(new Event('booking_created'));

      setBookingSuccess({
        id: bookingId,
        day: eventDay,
        time: slotLabel,
        guests: bookingGuests,
        name: bookingName.trim(),
        email: bookingEmail.trim()
      });
    } catch (err: any) {
      setBookingError(err.message || 'Something went wrong. Please call us directly at 061 703 513.');
    } finally {
      setIsSubmittingBooking(false);
    }
  };

  const handleFestiveOfferClick = () => {
    const el = document.getElementById('festive-booking-form');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } else {
      setCurrentTab('booking');
    }
  };

  const handleSpaNavClick = (e: React.MouseEvent<HTMLAnchorElement>, tab: string, beforeNav?: () => void) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      if (beforeNav) beforeNav();
      return;
    }
    e.preventDefault();
    if (beforeNav) beforeNav();
    setCurrentTab(tab);
  };

  // Highlight some premium items
  const featuredIds = ['pk-butter-chicken', 'pk-bbq-platter', 'co-lamb-chops', 'bg-smash'];
  const featuredItems = MENU_ITEMS.filter((item) => featuredIds.includes(item.id));

  return (
    <div className="pb-20 animate-fade-in" id="home-view">
      
      {/* Primary Hero: Compact Full-Width Festive Showcase (with Bottom-Sheet Booking) when enabled */}
      {festiveEnabled ? (
        <section
          className="relative w-full bg-gradient-to-br from-brand-dark via-[#1E2420] to-brand-dark text-brand-beige border-b border-brand-dark/20 overflow-hidden animate-fade-in"
          id="festive-event-section"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 lg:py-12">
            <h1 className="sr-only">
              Pakistani Restaurant &amp; Takeaway in Shannon, Co. Clare
            </h1>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-center">
              
              {/* Left Column: Clean Platter Photograph */}
              <div className="lg:col-span-5">
                <div className="relative group overflow-hidden rounded-2xl border border-white/15 bg-black shadow-2xl aspect-[16/10] sm:aspect-[4/3]">
                  <img
                    src={imageFestiveBanner || '/christmas-platter.webp'}
                    alt={festiveHeader || 'Christmas Platter for Two'}
                    width={896}
                    height={504}
                    decoding="async"
                    fetchPriority="high"
                    className="w-full h-full object-cover object-center transition-transform duration-700 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent pointer-events-none" />
                  
                  {hasPrice && (
                    <div className="absolute bottom-3 right-3">
                      <span className="bg-black/80 backdrop-blur-sm border border-amber-400/50 text-amber-300 font-serif font-extrabold text-sm sm:text-base px-3.5 py-1.5 rounded-full tabular-nums shadow-md">
                        &euro;{parsedPrice.toFixed(2)} &bull; For 2
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Right Column: Clean Editorial Copy + Dominant Order CTA & Platter Booking Trigger */}
              <div className="lg:col-span-7 space-y-4 sm:space-y-5">
                <div className="space-y-2">
                  <span className="text-[11px] sm:text-xs tracking-wider text-amber-300 uppercase font-bold inline-flex items-center gap-1.5">
                    <Utensils className="w-3.5 h-3.5 shrink-0" />
                    <span>Seasonal Dine-In Special &bull; {festiveSubheader || 'Fri 25 – Sun 27'}</span>
                  </span>
                  <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-bold text-white tracking-tight leading-[1.1] text-balance">
                    {festiveHeader || 'Christmas Platter for Two'}
                  </h2>
                  <p className="text-sm sm:text-base text-brand-beige/85 leading-relaxed max-w-xl">
                    Signature charcoal tandoor skewers, aromatic curries, fresh naan, and dessert served hot to your table.
                  </p>
                </div>

                {/* Compact Platter Highlights (clean, no heavy nested box) */}
                <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs sm:text-sm text-brand-beige/90 border-y border-white/10 py-3.5">
                  {parsedFestiveItems.map((item, idx) => (
                    <div key={idx} className="flex items-center gap-2 min-w-0">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0" />
                      <span className="truncate font-medium text-white">{item.name}</span>
                    </div>
                  ))}
                </div>

                {/* Clear, Dominant Action Row */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
                  <a
                    href={TAB_TO_PATH.takeaway}
                    id="hero-order-btn"
                    onClick={(e) => handleSpaNavClick(e, 'takeaway')}
                    className="sm:flex-1 bg-brand-accent hover:bg-[#b54e29] text-white px-7 py-3.5 text-sm font-bold uppercase tracking-wider rounded-full shadow-[0_8px_24px_rgba(200,90,50,0.4)] active:scale-[0.98] transition-all flex items-center justify-center gap-2 min-h-[52px] cursor-pointer"
                  >
                    <ShoppingBag className="w-4 h-4 shrink-0" />
                    <span>Order Takeaway / Delivery</span>
                    <ArrowRight className="w-4 h-4 shrink-0" />
                  </a>

                  <button
                    type="button"
                    id="open-festive-booking-btn"
                    onClick={() => setIsFestiveBookingOpen(true)}
                    className="bg-amber-400 hover:bg-amber-300 text-stone-950 px-6 py-3.5 text-sm font-bold uppercase tracking-wider rounded-full shadow-md active:scale-[0.98] transition-all flex items-center justify-center gap-2 min-h-[52px] shrink-0 cursor-pointer"
                  >
                    <Calendar className="w-4 h-4 shrink-0" />
                    <span>Book Platter Table</span>
                  </button>
                </div>

                {/* Subtle Dine-In Timings Footer */}
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] sm:text-xs text-brand-beige/70">
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-amber-400" />
                    Fri &amp; Sat: 12:00 PM – 9:00 PM
                  </span>
                  <span>&bull;</span>
                  <span>Sun: 1:00 PM – 5:00 PM</span>
                  <span>&bull;</span>
                  <span>100% Halal</span>
                </div>
              </div>

            </div>
          </div>

          {/* Platter Table Booking Bottom Sheet (keeps hero compact and booking effortless) */}
          <BottomSheetDialog
            open={isFestiveBookingOpen}
            onClose={() => setIsFestiveBookingOpen(false)}
            titleId="festive-booking-sheet-title"
            eyebrow={`Dine-In Special • €${parsedPrice.toFixed(2)} for 2`}
            title={festiveHeader || 'Christmas Platter for Two'}
            subtitle="Reserve your table for the platter — no deposit required."
            footer={
              bookingSuccess ? (
                <button
                  type="button"
                  onClick={() => {
                    setBookingSuccess(null);
                    setIsFestiveBookingOpen(false);
                  }}
                  className="w-full bg-brand-dark hover:bg-brand-accent text-white py-3.5 px-6 text-sm font-bold uppercase tracking-wider rounded-full min-h-[48px] transition-colors"
                >
                  Done
                </button>
              ) : (
                <button
                  type="submit"
                  form="festive-platter-booking-form"
                  disabled={isSubmittingBooking}
                  className="w-full bg-brand-accent hover:bg-brand-dark disabled:opacity-50 text-white py-3.5 px-6 text-sm font-bold uppercase tracking-wider rounded-full min-h-[48px] shadow-sm active:scale-[0.98] transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Calendar className="w-4 h-4" />
                  <span>{isSubmittingBooking ? 'Submitting Reservation...' : 'Confirm Platter Table'}</span>
                </button>
              )
            }
          >
            {bookingSuccess ? (
              <div className="p-5 bg-emerald-50 border border-emerald-200 rounded-2xl space-y-3 text-center">
                <div className="w-12 h-12 bg-emerald-600 text-white rounded-full flex items-center justify-center mx-auto">
                  <CheckCircle className="w-6 h-6" />
                </div>
                <h2 className="font-serif text-xl font-bold text-brand-dark">
                  Reservation Request Received!
                </h2>
                <p className="font-mono text-xs text-brand-accent font-bold">
                  Reference: {bookingSuccess.id}
                </p>
                <p className="text-sm text-brand-muted leading-relaxed">
                  Thank you, <strong className="text-brand-dark">{bookingSuccess.name}</strong>! Your table for <strong className="text-brand-dark">{bookingSuccess.day} at {bookingSuccess.time}</strong> ({bookingSuccess.guests} Guests) has been received.
                </p>
                <p className="text-xs text-emerald-700 font-medium">
                  Confirmation email sent to {bookingSuccess.email}
                </p>
              </div>
            ) : (
              <form id="festive-platter-booking-form" onSubmit={handleDirectDineInBooking} className="space-y-4">
                {/* Day Picker */}
                <div className="space-y-1.5">
                  <span className="block text-xs font-bold text-brand-dark">
                    1. Select Feast Day
                  </span>
                  <div className="grid grid-cols-3 gap-2">
                    {(['Friday 25th', 'Saturday 26th', 'Sunday 27th'] as const).map((day) => {
                      const isSelected = eventDay === day;
                      return (
                        <button
                          key={day}
                          type="button"
                          onClick={() => setEventDay(day)}
                          className={`py-2.5 px-2 text-center text-xs font-bold transition-all border rounded-xl min-h-[44px] active:scale-95 cursor-pointer ${
                            isSelected
                              ? 'bg-brand-dark text-white border-brand-dark shadow-xs'
                              : 'bg-white text-brand-dark border-brand-dark/15 hover:border-brand-accent'
                          }`}
                        >
                          {day}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Time & Party Size */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label htmlFor="festive-time-slot" className="block text-xs font-bold text-brand-dark">
                      2. Preferred Time
                    </label>
                    <select
                      id="festive-time-slot"
                      name="eventTimeSlot"
                      value={eventTimeSlot}
                      onChange={(e) => setEventTimeSlot(e.target.value)}
                      className="w-full bg-white border border-brand-dark/15 text-brand-dark text-base py-2.5 px-3 rounded-xl min-h-[48px] focus:outline-none focus:border-brand-accent focus:ring-2 focus:ring-brand-accent/15"
                    >
                      {availableTimeSlots.map((slot) => (
                        <option key={slot.value} value={slot.value}>
                          {slot.label} ({eventDay})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="festive-party-size" className="block text-xs font-bold text-brand-dark">
                      3. Guests
                    </label>
                    <select
                      id="festive-party-size"
                      name="bookingGuests"
                      value={bookingGuests}
                      onChange={(e) => setBookingGuests(parseInt(e.target.value) || 2)}
                      className="w-full bg-white border border-brand-dark/15 text-brand-dark text-base py-2.5 px-3 rounded-xl min-h-[48px] focus:outline-none focus:border-brand-accent focus:ring-2 focus:ring-brand-accent/15"
                    >
                      <option value={2}>2 Guests (1 Platter)</option>
                      <option value={3}>3 Guests</option>
                      <option value={4}>4 Guests (2 Platters)</option>
                      <option value={5}>5 Guests</option>
                      <option value={6}>6 Guests (3 Platters)</option>
                      <option value={8}>8+ Guests (Group)</option>
                    </select>
                  </div>
                </div>

                {/* Contact Details */}
                <div className="space-y-3 pt-1">
                  <div className="space-y-1.5">
                    <label htmlFor="festive-name" className="block text-xs font-bold text-brand-dark">
                      Full Name <span className="text-brand-accent">*</span>
                    </label>
                    <input
                      id="festive-name"
                      type="text"
                      name="name"
                      autoComplete="name"
                      enterKeyHint="next"
                      required
                      value={bookingName}
                      onChange={(e) => setBookingName(e.target.value)}
                      placeholder="Your full name"
                      className="w-full bg-white border border-brand-dark/15 text-brand-dark text-base py-2.5 px-3.5 rounded-xl min-h-[48px] focus:outline-none focus:border-brand-accent focus:ring-2 focus:ring-brand-accent/15"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <label htmlFor="festive-email" className="block text-xs font-bold text-brand-dark">
                        Email Address <span className="text-brand-accent">*</span>
                      </label>
                      <input
                        id="festive-email"
                        type="email"
                        name="email"
                        inputMode="email"
                        autoComplete="email"
                        autoCorrect="off"
                        autoCapitalize="none"
                        spellCheck={false}
                        enterKeyHint="next"
                        required
                        value={bookingEmail}
                        onChange={(e) => setBookingEmail(e.target.value)}
                        placeholder="you@example.ie"
                        className="w-full bg-white border border-brand-dark/15 text-brand-dark text-base py-2.5 px-3.5 rounded-xl min-h-[48px] focus:outline-none focus:border-brand-accent focus:ring-2 focus:ring-brand-accent/15"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="festive-phone" className="block text-xs font-bold text-brand-dark">
                        Mobile Number <span className="text-brand-accent">*</span>
                      </label>
                      <input
                        id="festive-phone"
                        type="tel"
                        name="tel"
                        inputMode="tel"
                        autoComplete="tel"
                        enterKeyHint="done"
                        required
                        value={bookingPhone}
                        onChange={(e) => setBookingPhone(e.target.value)}
                        placeholder="087 123 4567"
                        className="w-full bg-white border border-brand-dark/15 text-brand-dark text-base py-2.5 px-3.5 rounded-xl min-h-[48px] focus:outline-none focus:border-brand-accent focus:ring-2 focus:ring-brand-accent/15"
                      />
                    </div>
                  </div>
                </div>

                {bookingError && (
                  <div role="alert" aria-live="assertive" className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs font-semibold">
                    {bookingError}
                  </div>
                )}
              </form>
            )}
          </BottomSheetDialog>
        </section>
      ) : (
        /* Standard Order-First Mobile Hero Section (shown automatically when Festive Offer is OFF) */
        <section className="relative bg-brand-dark text-brand-beige px-4 py-10 sm:px-6 sm:py-16 lg:px-8 lg:py-24 overflow-hidden">
          <div className="absolute inset-0 opacity-25 pointer-events-none mix-blend-overlay">
            <img 
              src={optimizeUnsplashUrl(imageHeroBg, 1200)} 
              alt="The Royal Clay Oven Charcoal Tandoor" 
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
              fetchPriority="high"
            />
          </div>
          <div className="absolute inset-0 bg-gradient-to-t from-brand-dark/95 via-brand-dark/75 to-brand-dark/55" />
          
          {/* Hero Narrative */}
          <div className="relative z-10 max-w-4xl mx-auto text-center space-y-4 sm:space-y-6">
            <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-sm border border-white/15 px-3.5 py-1.5 rounded-full">
              <span className="w-2 h-2 rounded-full bg-brand-accent animate-ping" />
              <span className="text-[11px] sm:text-xs tracking-wider text-brand-beige uppercase font-semibold">
                Shannon, Co. Clare &bull; Charcoal Tandoor
              </span>
            </div>

            <h1 className="font-serif text-3xl sm:text-5xl md:text-6xl font-bold text-white tracking-tight leading-[1.1] text-balance drop-shadow-sm">
              Pakistani Restaurant &amp; Takeaway in Shannon, Co. Clare
            </h1>

            <p className="font-sans text-sm sm:text-base md:text-lg text-brand-beige/90 max-w-2xl mx-auto font-normal leading-relaxed">
              Authentic 100% Halal charcoal clay-oven cuisine. Freshly marinated kebabs, slow-cooked curries, and blistered naan breads fired to order.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 sm:gap-3 pt-2">
              <a
                href={TAB_TO_PATH.takeaway}
                id="hero-order-btn"
                onClick={(e) => handleSpaNavClick(e, 'takeaway')}
                className="w-full sm:w-auto bg-brand-accent text-white px-8 py-3.5 text-sm font-bold tracking-wider uppercase hover:bg-amber-600 transition-all duration-200 rounded-full shadow-lg active:scale-[0.98] flex items-center justify-center group cursor-pointer min-h-[48px]"
              >
                <span>Order Takeaway / Delivery</span>
                <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
              </a>
              <a
                href={TAB_TO_PATH.booking}
                onClick={(e) => handleSpaNavClick(e, 'booking')}
                className="w-full sm:w-auto bg-white/10 hover:bg-white/20 text-white border border-white/20 px-7 py-3.5 text-sm font-bold tracking-wider uppercase transition-all duration-200 rounded-full active:scale-[0.98] flex items-center justify-center cursor-pointer min-h-[48px] backdrop-blur-xs"
              >
                <Calendar className="w-4 h-4 mr-2" />
                <span>Book a Table</span>
              </a>
            </div>

            {/* Compact Trust & Offer Strip */}
            <div className="pt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-[11px] sm:text-xs text-brand-beige/80 font-medium">
              <span>✓ 100% Halal</span>
              <span>&bull;</span>
              <span>~35m Collection</span>
              <span>&bull;</span>
              <span className="text-amber-300 font-semibold">10% OFF €15+ (10CLAYOVEN)</span>
            </div>
          </div>
        </section>
      )}

      {/* Triple Advantage Row */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6 sm:mt-8">
        <div className="grid grid-cols-1 md:grid-cols-3 rounded-2xl border border-brand-dark/[0.08] divide-y md:divide-y-0 md:divide-x divide-brand-dark/[0.08] bg-white shadow-[0_2px_10px_rgba(44,38,33,0.04)] overflow-hidden">
          <div className="p-5 sm:p-7 space-y-2.5">
            <div className="p-2.5 bg-brand-beige inline-flex rounded-xl border border-brand-dark/[0.06]">
              <ChefHat className="w-5 h-5 text-brand-accent stroke-[1.75]" />
            </div>
            <h3 className="font-serif text-lg font-bold tracking-tight">The 400°C Clay Oven</h3>
            <p className="text-sm text-brand-muted leading-relaxed font-normal">
              Our traditional clay tandoor locking in deep smoky oak flavours, producing perfectly charred skewers and fluffy, blistered naan breads.
            </p>
          </div>
          
          <div className="p-5 sm:p-7 space-y-2.5">
            <div className="p-2.5 bg-brand-beige inline-flex rounded-xl border border-brand-dark/[0.06]">
              <Heart className="w-5 h-5 text-brand-accent stroke-[1.75]" />
            </div>
            <h3 className="font-serif text-lg font-bold tracking-tight">Caring Recipe Craft</h3>
            <p className="text-sm text-brand-muted leading-relaxed font-normal">
              Family-owned recipes passed down through generations. Prepared from scratch using locally sourced Irish ingredients and premium Pakistani spices.
            </p>
          </div>

          <div className="p-5 sm:p-7 space-y-2.5">
            <div className="p-2.5 bg-brand-beige inline-flex rounded-xl border border-brand-dark/[0.06]">
              <ShieldCheck className="w-5 h-5 text-brand-accent stroke-[1.75]" />
            </div>
            <h3 className="font-serif text-lg font-bold tracking-tight">Allergens Declared</h3>
            <p className="text-sm text-brand-muted leading-relaxed font-normal">
              We are deeply transparent about our food. Each dish includes specific regulatory allergen lists to keep your dining safe and comfortable.
            </p>
          </div>
        </div>
      </section>

      {/* Two-Column Heritage Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center mt-16 sm:mt-20">
        <div className="lg:col-span-5 space-y-6">
          <span className="font-mono text-sm tracking-widest text-brand-accent uppercase font-bold block">
            OUR STORY
          </span>
          <h2 className="font-serif text-3xl sm:text-4xl font-bold tracking-tight text-brand-dark leading-tight">
            Family Roots, Flame-Grilled Passions.
          </h2>
          <div className="h-0.5 w-16 bg-brand-accent"></div>
          <p className="text-sm sm:text-base text-brand-muted leading-relaxed font-normal">
            The Royal Clay Oven is a proudly family-run restaurant serving high-grade, freshly prepared Pakistani cuisine in Ireland. Every single kebab, chicken thigh, and flatbread is cooked with extreme care and rich, authentic flavor profiles. 
          </p>
          <blockquote className="border-l-2 border-brand-accent pl-4 py-1 italic text-brand-dark font-serif text-base">
            "Authenticity in every grain of rice, smoky char in every bite of meat."
          </blockquote>
          <p className="text-sm text-brand-muted font-normal leading-relaxed">
            Furthermore, we cater for all parties, including special in-house celebrations (accommodating up to 50 guests) and corporate or outdoor events with tailored buffet services.
          </p>
          <div className="pt-2">
            <a
              href={TAB_TO_PATH.booking}
              id="story-catering-btn"
              onClick={(e) => handleSpaNavClick(e, 'booking')}
              className="inline-flex items-center text-sm font-mono text-brand-dark hover:text-brand-accent tracking-widest font-bold uppercase transition-colors"
            >
              Inquire About Catering <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
            </a>
          </div>
        </div>

        <div className="lg:col-span-7 grid grid-cols-2 gap-3 sm:gap-4">
          <div className="space-y-3 sm:space-y-4">
            <div className="h-44 sm:h-64 rounded-2xl overflow-hidden border border-brand-dark/[0.08] bg-white shadow-[0_2px_10px_rgba(44,38,33,0.04)]">
              <img 
                src={optimizeUnsplashUrl(imageHeritageLeft, 440, 65)} 
                alt="Karahi cooking" 
                width={440}
                height={320}
                decoding="async"
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
                loading="lazy"
              />
            </div>
            <div className="p-4 sm:p-6 rounded-2xl border border-brand-dark/[0.08] bg-white shadow-[0_2px_10px_rgba(44,38,33,0.04)] space-y-1">
              <span className="font-serif text-xl sm:text-2xl font-bold block text-brand-dark">100%</span>
              <span className="text-xs sm:text-sm text-brand-muted font-medium block">Hand-Prepared Spices</span>
            </div>
          </div>

          <div className="space-y-3 sm:space-y-4 pt-4 sm:pt-8">
            <div className="p-4 sm:p-6 rounded-2xl border border-brand-dark/[0.08] bg-white shadow-[0_2px_10px_rgba(44,38,33,0.04)] space-y-1">
              <span className="font-serif text-xl sm:text-2xl font-bold block text-brand-dark">50+</span>
              <span className="text-xs sm:text-sm text-brand-muted font-medium block">Guest Capacity Hall</span>
            </div>
            <div className="h-44 sm:h-64 rounded-2xl overflow-hidden border border-brand-dark/[0.08] bg-white shadow-[0_2px_10px_rgba(44,38,33,0.04)]">
              <img 
                src={optimizeUnsplashUrl(imageHeritageRight, 440, 65)} 
                alt="Skewers roasting" 
                width={440}
                height={320}
                decoding="async"
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
                loading="lazy"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Featured Specialties (Swipeable Carousel on Mobile, 4-Col Grid on Desktop) */}
      <section className="bg-white border-y border-brand-dark/[0.08] py-12 sm:py-16 mt-12 sm:mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-6 sm:mb-10 gap-3">
            <div>
              <span className="text-xs tracking-widest text-brand-accent uppercase font-bold block mb-1">
                Popular Favorites
              </span>
              <h2 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight">
                Our Signature Selection
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
              <a
                href={TAB_TO_PATH.menu}
                id="view-menu-booklet-btn"
                onClick={(e) => handleSpaNavClick(e, 'menu')}
                className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand-dark hover:text-brand-accent bg-brand-beige border border-brand-dark/[0.08] px-4 py-2 rounded-full transition-colors"
              >
                <span>View Menu</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </a>
              <a
                href={TAB_TO_PATH.takeaway}
                id="view-all-menu-btn"
                onClick={(e) => handleSpaNavClick(e, 'takeaway')}
                className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand-dark hover:text-brand-accent bg-brand-beige border border-brand-dark/[0.08] px-4 py-2 rounded-full transition-colors"
              >
                <span>Browse Full Menu</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>

          <div className="flex overflow-x-auto snap-x snap-mandatory gap-3 -mx-4 px-4 pb-2 scrollbar-none md:mx-0 md:px-0 md:pb-0 md:grid md:grid-cols-2 lg:grid-cols-4 md:gap-5">
            {featuredItems.map((item) => (
              <div 
                key={item.id} 
                className="min-w-[270px] sm:min-w-[290px] md:min-w-0 snap-start border border-brand-dark/[0.08] bg-brand-beige/70 p-4 sm:p-5 space-y-3.5 flex flex-col justify-between hover:shadow-[0_6px_20px_rgba(44,38,33,0.08)] transition-all duration-200 rounded-2xl relative"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] tracking-wider text-brand-accent uppercase font-bold">
                      {item.category}
                    </span>
                    {item.isVeg && (
                      <span className="bg-emerald-50 text-emerald-700 text-[10px] font-bold border border-emerald-200 px-1.5 py-0.5 rounded-md">
                        Veg
                      </span>
                    )}
                  </div>
                  <h3 className="font-serif text-base sm:text-lg font-bold text-brand-dark leading-snug">
                    {item.name}
                  </h3>
                  <p className="text-xs sm:text-sm text-brand-muted font-normal leading-relaxed line-clamp-2">
                    {item.description}
                  </p>
                </div>

                <div className="pt-3 flex items-center justify-between border-t border-brand-dark/[0.07]">
                  <span className="text-base font-extrabold text-brand-dark tabular-nums">
                    &euro;{item.price.toFixed(2)}
                  </span>
                  <a
                    href={TAB_TO_PATH.takeaway}
                    onClick={(e) =>
                      handleSpaNavClick(e, 'takeaway', () => {
                        localStorage.setItem('clay_oven_pending_order_dish_id', item.id);
                      })
                    }
                    className="inline-flex items-center gap-1 bg-brand-dark hover:bg-brand-accent text-white text-xs font-bold px-4 py-2 rounded-full transition-colors min-h-[36px]"
                  >
                    <span>Order</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Info, Hours, Map Column */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12 sm:mt-16">
        <div className="grid grid-cols-1 lg:grid-cols-3 rounded-2xl border border-brand-dark/[0.08] bg-white divide-y lg:divide-y-0 lg:divide-x divide-brand-dark/[0.08] shadow-[0_2px_10px_rgba(44,38,33,0.04)] overflow-hidden">
          
          {/* Box 1: Address and Contact */}
          <div className="p-8 sm:p-12 space-y-6 flex flex-col justify-between">
            <div className="space-y-4">
              <span className="font-mono text-sm text-brand-accent uppercase font-bold tracking-widest block">
                FIND US
              </span>
              <h3 className="font-serif text-2xl font-bold tracking-tight">Location & Contact</h3>
              
              <div className="space-y-4 pt-2">
                <a
                  href={businessInfo.maps_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-start group hover:text-brand-accent transition-colors"
                >
                  <MapPin className="w-4 h-4 text-brand-accent mr-3 mt-1 shrink-0 group-hover:scale-110 transition-transform" />
                  <span className="text-sm text-brand-muted leading-relaxed font-normal group-hover:text-brand-dark transition-colors whitespace-pre-line">
                    <strong className="text-brand-dark block font-semibold group-hover:text-brand-accent transition-colors">{businessInfo.business_name}</strong>
                    {businessInfo.address}
                  </span>
                </a>

                <div className="flex items-start">
                  <Phone className="w-4 h-4 text-brand-accent mr-3 mt-1 shrink-0" />
                  <div className="flex flex-col text-sm text-brand-muted font-mono space-y-1.5">
                    <span>Phone: <a href={`tel:${businessInfo.phone.replace(/\s+/g, '')}`} className="hover:text-brand-accent transition-colors">{businessInfo.phone}</a></span>
                    <span>Mobile: <a href={`tel:${businessInfo.mobile.replace(/\s+/g, '')}`} className="hover:text-brand-accent transition-colors">{businessInfo.mobile}</a></span>
                    <span>Whatsapp: <a href={businessInfo.whatsapp.replace(/\s+/g, '').startsWith('0') ? `https://wa.me/353${businessInfo.whatsapp.replace(/\s+/g, '').substring(1)}` : `https://wa.me/${businessInfo.whatsapp.replace(/\s+/g, '')}`} target="_blank" rel="noopener noreferrer" className="hover:text-brand-accent transition-colors font-bold underline decoration-brand-accent/30 decoration-2 underline-offset-4">{businessInfo.whatsapp.trim().startsWith('353') ? '0' + businessInfo.whatsapp.trim().substring(3).trim() : businessInfo.whatsapp.trim().startsWith('+353') ? '0' + businessInfo.whatsapp.trim().substring(4).trim() : businessInfo.whatsapp}</a></span>
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-brand-dark/5 text-sm text-brand-muted font-normal">
              Press buttons to book custom functions or home deliveries directly.
            </div>
          </div>

          {/* Box 2: Working Hours */}
          <div className="p-8 sm:p-12 space-y-6 flex flex-col justify-between">
            <div className="space-y-4">
              <span className="font-mono text-sm text-brand-accent uppercase font-bold tracking-widest block">
                TIMINGS
              </span>
              <h3 className="font-serif text-2xl font-bold tracking-tight">Opening Hours</h3>
              
              <div className="space-y-3 pt-2 text-sm">
                <div className="flex justify-between pb-1 border-b border-brand-dark/5 font-mono text-brand-muted">
                  <span>MONDAY</span>
                  <span className="text-brand-dark">{weeklyTimings.monday}</span>
                </div>
                <div className="flex justify-between pb-1 border-b border-brand-dark/5 font-mono text-brand-muted">
                  <span>TUESDAY</span>
                  <span className="text-brand-dark">{weeklyTimings.tuesday}</span>
                </div>
                <div className="flex justify-between pb-1 border-b border-brand-dark/5 font-mono text-brand-muted">
                  <span>WEDNESDAY</span>
                  <span className="text-brand-dark">{weeklyTimings.wednesday}</span>
                </div>
                <div className="flex justify-between pb-1 border-b border-brand-dark/5 font-mono text-brand-muted">
                  <span>THURSDAY</span>
                  <span className="text-brand-dark">{weeklyTimings.thursday}</span>
                </div>
                <div className="flex justify-between pb-1 border-b border-brand-dark/5 font-mono text-brand-muted">
                  <span>FRIDAY</span>
                  <span className="text-brand-dark">{weeklyTimings.friday}</span>
                </div>
                <div className="flex justify-between items-center px-2 py-1.5 -mx-2 bg-brand-accent/10 border border-brand-accent/20 rounded-sm font-mono text-brand-dark">
                  <span className="font-semibold text-brand-accent">SATURDAY</span>
                  <span className="text-brand-dark font-bold">{weeklyTimings.saturday}</span>
                </div>
                <div className="flex justify-between items-center px-2 py-1.5 -mx-2 bg-brand-accent/10 border border-brand-accent/20 rounded-sm font-mono text-brand-dark">
                  <span className="font-semibold text-brand-accent">SUNDAY</span>
                  <span className="text-brand-dark font-bold">{weeklyTimings.sunday}</span>
                </div>
                <div className="mt-3 p-3 bg-emerald-50/70 border border-emerald-700/20 rounded-lg space-y-1.5">
                  <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-emerald-800 block">
                    Christmas Hours (25–27 Dec)
                  </span>
                  {CHRISTMAS_HOURS.map((item) => (
                    <div key={item.label} className="flex justify-between text-xs font-mono text-brand-dark">
                      <span className="text-brand-muted">{item.label}</span>
                      <span className="font-bold">{item.time}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex items-center space-x-2 text-sm text-brand-accent font-semibold font-mono">
              <Clock className="w-4 h-4" />
              <span>{weeklyTimings.offset}</span>
            </div>
          </div>

          {/* Box 3: Outdoor Events */}
          <div className="p-8 sm:p-12 space-y-6 flex flex-col justify-between bg-brand-dark text-brand-beige">
            <div className="space-y-4">
              <span className="font-mono text-sm text-brand-accent uppercase font-bold tracking-widest block">
                EVENTS
              </span>
              <h3 className="font-serif text-2xl font-bold tracking-tight">Outdoor Catering & Private Hall</h3>
              <p className="text-sm text-brand-beige/80 leading-relaxed font-normal">
                Host your family functions, birthdays, active corporate retreats or in-house celebrations of up to 50 guests. We formulate curated buffet plates, authentic grills and customizable dessert lists.
              </p>
            </div>

            <a
              href={TAB_TO_PATH.booking}
              id="direct-book-table-btn"
              onClick={(e) => handleSpaNavClick(e, 'booking')}
              className="w-full block text-center bg-brand-accent text-white py-3.5 text-sm font-mono tracking-wider font-bold uppercase transition-all duration-200 hover:bg-brand-beige hover:text-brand-dark"
            >
              Inquire Event Space
            </a>
          </div>

        </div>
      </section>

      {/* Local Delivery Coverage & Google Reviews Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12 sm:mt-16" aria-labelledby="local-delivery-heading">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white rounded-2xl border border-brand-dark/[0.08] p-6 sm:p-8 space-y-4 shadow-[0_2px_10px_rgba(44,38,33,0.04)]">
            <span className="font-mono text-xs tracking-widest text-brand-accent uppercase font-bold block">
              LOCAL DELIVERY &amp; COLLECTION
            </span>
            <h2 id="local-delivery-heading" className="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-brand-dark">
              Serving Shannon, Shannon Airport &amp; County Clare
            </h2>
            <p className="text-sm sm:text-base text-brand-muted leading-relaxed">
              Located at Ballycasey Craft and Design Centre just 5 minutes from <strong>Shannon Airport</strong> and the N19/M18 corridor between Ennis and Limerick, we offer hot takeaway collection and local delivery across <strong>Shannon Town</strong> (Ballycasey, Drumgeely, Tullyvarraga, Smithstown), <strong>Bunratty</strong>, <strong>Newmarket-on-Fergus</strong>, <strong>Sixmilebridge</strong>, and <strong>Cratloe</strong>.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <a
                href={TAB_TO_PATH.takeaway}
                onClick={(e) => handleSpaNavClick(e, 'takeaway')}
                className="inline-flex items-center gap-2 bg-brand-dark hover:bg-brand-accent text-white text-xs font-bold uppercase tracking-wider px-5 py-2.5 rounded-full transition-colors"
              >
                <span>Order Online</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </a>
              <a
                href={businessInfo.maps_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 bg-brand-beige hover:bg-brand-dark/10 text-brand-dark text-xs font-bold uppercase tracking-wider px-5 py-2.5 rounded-full border border-brand-dark/10 transition-colors"
              >
                <MapPin className="w-3.5 h-3.5 text-brand-accent" />
                <span>Directions on Google Maps</span>
              </a>
            </div>
          </div>

          <div className="lg:col-span-5 bg-white rounded-2xl border border-brand-dark/[0.08] p-6 sm:p-8 space-y-4 flex flex-col justify-between shadow-[0_2px_10px_rgba(44,38,33,0.04)]">
            <div className="space-y-3">
              <span className="font-mono text-xs tracking-widest text-brand-accent uppercase font-bold block">
                DINE-IN &amp; REVIEWS
              </span>
              <h3 className="font-serif text-xl sm:text-2xl font-bold text-brand-dark">
                Visit Us or Order Direct
              </h3>
              <p className="text-sm text-brand-muted leading-relaxed">
                Enjoy 100% Halal charcoal-grilled dishes in our family-friendly dining room or order directly online for fast collection and local delivery without third-party markups.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <a
                href={businessInfo.maps_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-mono font-bold uppercase tracking-wider text-brand-accent hover:text-brand-dark transition-colors"
              >
                <span>Read Our Google Reviews</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </a>
              <a
                href={SOCIAL_LINKS.instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-mono font-bold uppercase tracking-wider text-brand-dark hover:text-brand-accent transition-colors"
              >
                Instagram
              </a>
              <a
                href={SOCIAL_LINKS.facebook}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-mono font-bold uppercase tracking-wider text-brand-dark hover:text-brand-accent transition-colors"
              >
                Facebook
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Visible Frequently Asked Questions (Matches FAQPage JSON-LD) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12 sm:mt-16" aria-labelledby="home-faq-heading">
        <div className="bg-white rounded-2xl border border-brand-dark/[0.08] p-6 sm:p-10 space-y-6 shadow-[0_2px_10px_rgba(44,38,33,0.04)]">
          <div className="space-y-2">
            <span className="font-mono text-xs tracking-widest text-brand-accent uppercase font-bold block">
              FREQUENTLY ASKED QUESTIONS
            </span>
            <h2 id="home-faq-heading" className="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-brand-dark">
              Halal, Allergens, Hours &amp; Delivery Info
            </h2>
          </div>

          <div className="divide-y divide-brand-dark/10">
            {HOME_FAQS.map((faq) => (
              <details key={faq.question} className="group py-4">
                <summary className="list-none flex items-center gap-3 cursor-pointer text-sm sm:text-base font-semibold text-brand-dark hover:text-brand-accent transition-colors [&::-webkit-details-marker]:hidden">
                  <span aria-hidden="true" className="text-brand-accent font-mono text-sm transition-transform duration-200 group-open:rotate-90 shrink-0">
                    &#9656;
                  </span>
                  <span>{faq.question}</span>
                </summary>
                <p className="mt-2.5 pl-6 text-sm text-brand-muted leading-relaxed">
                  {faq.answer}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Custom Warning Modal Dialog */}
      {showWarningModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-brand-dark/70 backdrop-blur-sm animate-fade-in">
          <div className="relative w-full max-w-sm sm:max-w-md bg-white border border-brand-dark p-5 sm:p-6 space-y-4 sm:space-y-5 shadow-[0_20px_50px_rgba(0,0,0,0.3)] animate-slide-up">
            
            {/* Close Button X */}
            <button
              type="button"
              onClick={() => setShowWarningModal(false)}
              className="absolute top-3 right-3 p-1 text-brand-muted hover:text-brand-dark hover:bg-brand-dark/5 transition-colors border border-transparent hover:border-brand-dark/10"
              aria-label="Close warning"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Warning Content */}
            <div className="text-center space-y-3 pt-1">
              <div className="w-10 h-10 bg-brand-accent/10 text-brand-accent flex items-center justify-center mx-auto">
                <Sparkles className="w-5 h-5 animate-pulse" />
              </div>
              <h3 className="font-sans text-lg sm:text-xl font-bold tracking-tight text-brand-dark">
                Online Ordering Notice
              </h3>
              <p className="font-sans text-xs sm:text-sm text-brand-muted leading-relaxed font-medium text-center">
                {noticeText}
              </p>
              <p className="font-sans text-2xl sm:text-3xl font-extrabold text-brand-dark tracking-tight">
                {noticePhone}
              </p>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-2 pt-1">
              <a
                href={`tel:${noticePhone.replace(/\s+/g, '')}`}
                className="flex-1 bg-brand-accent hover:bg-brand-dark text-white py-2.5 sm:py-3 text-xs sm:text-sm font-sans font-bold uppercase tracking-wider text-center transition-colors flex items-center justify-center space-x-2"
              >
                <Phone className="w-3.5 h-3.5" />
                <span>Call Now</span>
              </a>
              <button
                type="button"
                onClick={() => setShowWarningModal(false)}
                className="flex-1 border border-brand-dark/15 hover:border-brand-dark text-brand-dark py-2.5 sm:py-3 text-xs sm:text-sm font-sans font-bold uppercase tracking-wider text-center transition-colors"
              >
                Dismiss
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};
