import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { 
  Play, Check, X, ShieldAlert, ShoppingBag, Calendar, ListFilter, Search, RefreshCw, 
  Volume2, ShieldCheck, Clock, Settings, Sparkles, Mail, KeyRound, Loader2, Ban, 
  XCircle, AlertTriangle, Trash2, Filter, CheckCircle2, HelpCircle, Info, Save,
  Plus, Edit3, ArrowUpDown, ChevronUp, ChevronDown, Layers, Tag, Eye, EyeOff,
  Sliders, CookingPot, UtensilsCrossed, AlertCircle, CheckSquare, Square, MapPin,
  Image as ImageIcon, Upload, MousePointerClick
} from 'lucide-react';
import { Order, Reservation, MenuCategory, MenuItem, OptionGroup, OptionItem, MenuDeal } from '../types';
import { AdminVouchersTab } from './AdminVouchersTab';
import { ALLERGENS, MENU_ITEMS, CATEGORIES } from '../data/menu';
import {
  DeliverySchedule,
  DayOfWeek,
  getDefaultDeliverySchedule,
  parseDeliverySchedule,
  getTodayDeliveryStatus,
  DAY_NAMES,
  DeliveryZone,
  getDefaultDeliveryZones,
  parseDeliveryZones
} from '../utils/deliveryScheduler';
import { compressImage } from '../utils/imageCompressor';
import { computeVoucherDiscount } from '../utils/promoCodes';

// Helper to get stored admin token
const getAdminToken = (): string | null => localStorage.getItem('clay_oven_admin_token');
const setAdminToken = (token: string) => localStorage.setItem('clay_oven_admin_token', token);
const clearAdminToken = () => localStorage.removeItem('clay_oven_admin_token');

// Helper to build auth headers for admin API calls
const adminHeaders = (extra: Record<string, string> = {}): Record<string, string> => {
  const token = getAdminToken();
  return {
    'Content-Type': 'application/json',
    ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
    ...extra
  };
};

const OPEN_TIME_OPTIONS = [
  '9:00 AM', '9:30 AM', '10:00 AM', '10:30 AM', '11:00 AM', '11:30 AM',
  '12:00 PM', '12:30 PM', '1:00 PM', '1:30 PM', '2:00 PM', '2:30 PM',
  '3:00 PM', '3:30 PM', '4:00 PM', '4:30 PM', '5:00 PM', '5:30 PM', '6:00 PM'
];

const CLOSE_TIME_OPTIONS = [
  '3:00 PM', '3:30 PM', '4:00 PM', '4:30 PM', '5:00 PM', '5:30 PM', '6:00 PM',
  '6:30 PM', '7:00 PM', '7:30 PM', '8:00 PM', '8:30 PM', '9:00 PM', '9:30 PM',
  '10:00 PM', '10:30 PM', '11:00 PM', '11:30 PM', '12:00 AM'
];

export const AdminDashboard: React.FC = () => {
  // Authentication states
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authStep, setAuthStep] = useState<'email' | 'otp'>('email');
  const [authEmail, setAuthEmail] = useState('');
  const [authOtp, setAuthOtp] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authMessage, setAuthMessage] = useState('');
  const [authChecking, setAuthChecking] = useState(true); // checking existing token on mount

  // Console active sub-tabs
  const [adminTab, setAdminTab] = useState<'orders' | 'bookings' | 'functions' | 'catalog' | 'vouchers' | 'settings'>('orders');

  // Form states for creating a new Function booking
  const [funcName, setFuncName] = useState('');
  const [funcEmail, setFuncEmail] = useState('');
  const [funcPhone, setFuncPhone] = useState('');
  const [funcGuests, setFuncGuests] = useState(15);
  const [funcDate, setFuncDate] = useState('');
  const [funcTime, setFuncTime] = useState('18:00');
  const [funcArea, setFuncArea] = useState('Private Hall (Up to 50)');
  const [funcRequests, setFuncRequests] = useState('');
  const [funcPackage, setFuncPackage] = useState('Custom Karahi Feast');
  const [funcSuccess, setFuncSuccess] = useState(false);
  const [funcError, setFuncError] = useState('');

  // Custom Timings & Notice Settings states
  const [timingMonday, setTimingMonday] = useState('4:00 PM - 9:00 PM');
  const [timingTuesday, setTimingTuesday] = useState('4:00 PM - 9:00 PM');
  const [timingWednesday, setTimingWednesday] = useState('4:00 PM - 9:00 PM');
  const [timingThursday, setTimingThursday] = useState('4:00 PM - 9:00 PM');
  const [timingFriday, setTimingFriday] = useState('4:00 PM - 9:00 PM');
  const [timingSaturday, setTimingSaturday] = useState('12:00 PM - 9:00 PM');
  const [timingSunday, setTimingSunday] = useState('10:00 AM - 6:00 PM');
  const [timingOffset, setTimingOffset] = useState('KITCHEN CLOSES 15 MINS PRIOR');

  const [noticeText, setNoticeText] = useState('We are Still Working on Website, for online order please contact.');
  const [noticePhone, setNoticePhone] = useState('089 489 9950');
  const [noticeEnabled, setNoticeEnabled] = useState(true);

  const [bookingNoticeText, setBookingNoticeText] = useState(`Assalamu Alaikum, dear friends and valued guests,

We are incredibly grateful for the wonderful love and support you show us every single day!

While we would love nothing more than to celebrate Eid with all of you, we want to share that our restaurant is now completely fully booked for Eid this Wednesday.

To ensure that everyone dining with us has a fantastic experience, we are unfortunately unable to accept any further bookings or walk-ins for that day.

While we truly wish we could host every one of you on Wednesday, we would be absolutely delighted to welcome you, your family, and your friends on Thursday instead! Please do book a table with us so we can celebrate together then.

To bring a little extra joy to your week, we have some exciting news!

Due to popular demand, we are extending our special Pakistani breakfast service. You can now come and enjoy it with us on both Saturday and Sunday, rather than just on Sundays!

Thank you from the bottom of our hearts for your understanding and continuous support. We cannot wait to see your smiling faces soon!

Warmest regards,

The Royal Clay Oven`);
  const [bookingNoticeEnabled, setBookingNoticeEnabled] = useState(true);

  // Takeaway Online Order Enable/Disable controls
  const [takeawayEnabled, setTakeawayEnabled] = useState(true);
  const [takeawayNoticeText, setTakeawayNoticeText] = useState('We are temporarily not taking online orders. Please phone us to order directly!');
  const [takeawayCharges, setTakeawayCharges] = useState('0.95');
  const [deliveryCharges, setDeliveryCharges] = useState('3.00');
  const [deliveryZones, setDeliveryZones] = useState<DeliveryZone[]>(() => {
    const saved = localStorage.getItem('clay_oven_delivery_zones');
    return parseDeliveryZones(saved);
  });
  const [deliverySchedule, setDeliverySchedule] = useState<DeliverySchedule>(getDefaultDeliverySchedule);

  // Reservation Enable/Disable controls
  const [reservationsEnabled, setReservationsEnabled] = useState(true);
  const [reservationsNoticeText, setReservationsNoticeText] = useState('Table reservations are temporarily closed. Please telephone us to book a table!');

  // Notice Sub-tabs settings pane navigation: 'takeaway' | 'reservations' | 'announcements' | 'festive' | 'gallery' | 'business' | 'notifications' | 'smtp' | 'sound'
  const [settingsSubTab, setSettingsSubTab] = useState<'takeaway' | 'reservations' | 'announcements' | 'festive' | 'gallery' | 'business' | 'notifications' | 'smtp' | 'sound'>('takeaway');

  // Sound customizable states
  const [notificationTone, setNotificationTone] = useState<'chime' | 'melody' | 'alarm' | 'beep'>(() => {
    const saved = localStorage.getItem('admin_notification_tone');
    return (saved as any) || 'chime';
  });
  const [activeNewOrderNotification, setActiveNewOrderNotification] = useState<Order | null>(null);

  // Cancellation & Rejection states
  const [rejectModalOrder, setRejectModalOrder] = useState<Order | null>(null);
  const [rejectItemTarget, setRejectItemTarget] = useState<{ order: Order; itemIndex: number } | null>(null);
  const [cancellationReasonOption, setCancellationReasonOption] = useState<string>('Kitchen at maximum capacity');
  const [cancellationCustomNote, setCancellationCustomNote] = useState<string>('');
  const [sendCancellationEmail, setSendCancellationEmail] = useState<boolean>(true);
  const [cancellationSubmitting, setCancellationSubmitting] = useState<boolean>(false);
  const [orderViewFilter, setOrderViewFilter] = useState<'active' | 'cancelled' | 'all'>('active');
  const [historyDateFilter, setHistoryDateFilter] = useState<'today' | 'last7days' | 'month' | 'all'>('last7days');
  const [historySearchQuery, setHistorySearchQuery] = useState<string>('');
  const [historyStatusFilter, setHistoryStatusFilter] = useState<'all' | 'Completed' | 'Cancelled' | 'Active'>('all');

  // Sync tone changes to localStorage
  useEffect(() => {
    localStorage.setItem('admin_notification_tone', notificationTone);
  }, [notificationTone]);

  // --- MENU CATALOG, MODIFIERS & DEALS STUDIO STATES ---
  const [catalogSubTab, setCatalogSubTab] = useState<'dishes' | 'categories' | 'modifiers' | 'deals'>('dishes');
  const [catalogCategories, setCatalogCategories] = useState<MenuCategory[]>([]);
  const [catalogProducts, setCatalogProducts] = useState<MenuItem[]>([]);
  const [catalogOptionGroups, setCatalogOptionGroups] = useState<OptionGroup[]>([]);
  const [catalogDeals, setCatalogDeals] = useState<MenuDeal[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(false);

  // Search & Filter in Dish manager
  const [dishSearch, setDishSearch] = useState('');
  const [dishCategoryFilter, setDishCategoryFilter] = useState<string>('ALL');
  const [dishStockFilter, setDishStockFilter] = useState<'ALL' | 'IN_STOCK' | 'SOLD_OUT'>('ALL');

  // Dish Modal States
  const [editingDish, setEditingDish] = useState<MenuItem | null>(null);
  const [isDishModalOpen, setIsDishModalOpen] = useState(false);
  const [dishFormId, setDishFormId] = useState('');
  const [dishFormName, setDishFormName] = useState('');
  const [dishFormCategoryId, setDishFormCategoryId] = useState<number | string>('');
  const [dishFormPrice, setDishFormPrice] = useState('14.95');
  const [dishFormDescription, setDishFormDescription] = useState('');
  const [dishFormIsVeg, setDishFormIsVeg] = useState(false);
  const [dishFormAllergens, setDishFormAllergens] = useState<number[]>([]);
  const [dishFormSizes, setDishFormSizes] = useState<{ name: string; price: number }[]>([]);
  const [dishFormOptionGroupIds, setDishFormOptionGroupIds] = useState<(number | string)[]>([]);
  const [dishFormImageUrl, setDishFormImageUrl] = useState('');
  const [dishImageUploading, setDishImageUploading] = useState(false);
  const [dishFormSubmitting, setDishFormSubmitting] = useState(false);

  // Category Modal States
  const [editingCategory, setEditingCategory] = useState<MenuCategory | null>(null);
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [categoryFormName, setCategoryFormName] = useState('');
  const [categoryFormDescription, setCategoryFormDescription] = useState('');
  const [categoryFormOptionGroupIds, setCategoryFormOptionGroupIds] = useState<(number | string)[]>([]);
  const [categoryFormSubmitting, setCategoryFormSubmitting] = useState(false);

  // Option Group Modal States
  const [editingOptionGroup, setEditingOptionGroup] = useState<OptionGroup | null>(null);
  const [isOptionGroupModalOpen, setIsOptionGroupModalOpen] = useState(false);
  const [optionGroupFormTitle, setOptionGroupFormTitle] = useState('');
  const [optionGroupFormMin, setOptionGroupFormMin] = useState(0);
  const [optionGroupFormMax, setOptionGroupFormMax] = useState(1);
  const [optionGroupFormItems, setOptionGroupFormItems] = useState<{ id?: number | string; name: string; priceModifier: number; isDefault: boolean }[]>([
    { name: '', priceModifier: 0, isDefault: false }
  ]);
  const [optionGroupFormSubmitting, setOptionGroupFormSubmitting] = useState(false);

  // Deal Modal States
  const [editingDeal, setEditingDeal] = useState<MenuDeal | null>(null);
  const [isDealModalOpen, setIsDealModalOpen] = useState(false);
  const [dealFormTitle, setDealFormTitle] = useState('');
  const [dealFormDescription, setDealFormDescription] = useState('');
  const [dealFormBundlePrice, setDealFormBundlePrice] = useState('19.95');
  const [dealFormBadge, setDealFormBadge] = useState('POPULAR');
  const [dealFormSteps, setDealFormSteps] = useState<{ stepName: string; categoryId: number | string; count: number }[]>([]);
  const [dealFormSubmitting, setDealFormSubmitting] = useState(false);

  // Order Notification Email States
  const [notificationEmails, setNotificationEmails] = useState<string[]>([]);
  const [newNotificationEmail, setNewNotificationEmail] = useState('');

  // SMTP Settings States
  const [smtpHost, setSmtpHost] = useState('');
  const [smtpPort, setSmtpPort] = useState('465');
  const [smtpSecure, setSmtpSecure] = useState(true);
  const [smtpUser, setSmtpUser] = useState('');
  const [smtpPassword, setSmtpPassword] = useState('');
  const [smtpHasPassword, setSmtpHasPassword] = useState(false);
  const [smtpLoading, setSmtpLoading] = useState(false);
  const [smtpSuccess, setSmtpSuccess] = useState(false);

  const fetchNotificationEmails = async () => {
    try {
      const response = await fetch('/api/admin/notification-emails', { headers: adminHeaders() });
      if (response.status === 401) { handleUnauthorized(); return; }
      if (response.ok) {
        const data = await response.json();
        setNotificationEmails(data);
      }
    } catch (err) {
      console.error('Failed to retrieve notification emails:', err);
    }
  };

  const fetchSmtpSettings = async () => {
    try {
      const response = await fetch('/api/admin/smtp', { headers: adminHeaders() });
      if (response.status === 401) { handleUnauthorized(); return; }
      if (response.ok) {
        const data = await response.json();
        setSmtpHost(data.host || '');
        setSmtpPort(String(data.port || '465'));
        setSmtpSecure(data.secure !== false);
        setSmtpUser(data.user || '');
        setSmtpHasPassword(data.hasPassword === true);
        if (data.hasPassword) {
          setSmtpPassword('********');
        } else {
          setSmtpPassword('');
        }
      }
    } catch (err) {
      console.error('Failed to retrieve SMTP settings:', err);
    }
  };

  const executeSaveSmtpSettings = async () => {
    setSmtpLoading(true);
    setSmtpSuccess(false);

    try {
      const response = await fetch('/api/admin/smtp', {
        method: 'POST',
        headers: { ...adminHeaders(), 'Content-Type': 'application/json' },
        body: JSON.stringify({
          host: smtpHost,
          port: parseInt(smtpPort),
          secure: smtpSecure,
          user: smtpUser,
          password: smtpPassword
        })
      });

      if (response.status === 401) {
        handleUnauthorized();
        return;
      }

      if (response.ok) {
        setSmtpSuccess(true);
        setNotificationBox({
          isOpen: true,
          type: 'success',
          title: 'SMTP Server Updated',
          message: 'Mail server credentials have been verified and saved successfully.'
        });
        setTimeout(() => setSmtpSuccess(false), 5000);
        await fetchSmtpSettings();
      } else {
        const data = await response.json();
        setNotificationBox({
          isOpen: true,
          type: 'error',
          title: 'SMTP Update Failed',
          message: data.error || 'Failed to update SMTP configurations.'
        });
      }
    } catch (err) {
      console.error('Failed to update SMTP settings:', err);
      setNotificationBox({
        isOpen: true,
        type: 'error',
        title: 'Connection Error',
        message: 'Network error while attempting to update SMTP server settings.'
      });
    } finally {
      setSmtpLoading(false);
    }
  };

  const handleSaveSmtpSettings = (e: React.FormEvent) => {
    e.preventDefault();
    setConfirmModal({
      isOpen: true,
      title: 'Save SMTP Configuration',
      message: 'Are you sure you want to update the mail server settings?',
      detail: `Host: ${smtpHost || 'Not set'} · Port: ${smtpPort} · User: ${smtpUser || 'Not set'}`,
      confirmText: 'Yes, Save SMTP',
      cancelText: 'Cancel',
      isDanger: false,
      onConfirm: executeSaveSmtpSettings
    });
  };

  const handleAddNotificationEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = newNotificationEmail.trim().toLowerCase();
    if (!cleanEmail) return;
    try {
      const response = await fetch('/api/admin/notification-emails', {
        method: 'POST',
        headers: { ...adminHeaders(), 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail })
      });
      if (response.status === 401) { handleUnauthorized(); return; }
      if (response.ok) {
        setNewNotificationEmail('');
        fetchNotificationEmails();
        setNotificationBox({
          isOpen: true,
          type: 'success',
          title: 'Recipient Email Added',
          message: `"${cleanEmail}" will now receive automated alerts for new online orders.`
        });
      } else {
        const data = await response.json();
        setNotificationBox({
          isOpen: true,
          type: 'error',
          title: 'Failed to Add Email',
          message: data.error || 'Could not register notification email.'
        });
      }
    } catch (err) {
      console.error('Failed to add notification email:', err);
    }
  };

  const handleDeleteNotificationEmail = (email: string) => {
    setConfirmModal({
      isOpen: true,
      title: 'Remove Alert Recipient',
      message: `Are you sure you want to remove "${email}" from order notification emails?`,
      detail: 'This email will no longer receive real-time order alerts from the kitchen.',
      confirmText: 'Yes, Remove Email',
      cancelText: 'Keep Email',
      isDanger: true,
      onConfirm: async () => {
        try {
          const response = await fetch(`/api/admin/notification-emails/${encodeURIComponent(email)}`, {
            method: 'DELETE',
            headers: adminHeaders()
          });
          if (response.status === 401) { handleUnauthorized(); return; }
          if (response.ok) {
            fetchNotificationEmails();
            setNotificationBox({
              isOpen: true,
              type: 'info',
              title: 'Email Removed',
              message: `"${email}" was successfully removed from alert recipients.`
            });
          }
        } catch (err) {
          console.error('Failed to delete notification email:', err);
        }
      }
    });
  };

  // Self-hosted Gallery Image States
  const [imageHeroBg, setImageHeroBg] = useState('https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=1600&q=80');
  const [imageHeritageLeft, setImageHeritageLeft] = useState('https://images.unsplash.com/photo-1627308595229-7830a5c91f9f?auto=format&fit=crop&w=600&q=80');
  const [imageHeritageRight, setImageHeritageRight] = useState('https://images.unsplash.com/photo-1603360946369-dc9bb6258143?auto=format&fit=crop&w=600&q=80');

  // Business Basic Information States
  const [businessName, setBusinessName] = useState('THE ROYAL CLAY OVEN');
  const [businessAddress, setBusinessAddress] = useState('Ballycasey Craft And Design Center, Shannon, County Clare V14 AW71');
  const [businessMapsUrl, setBusinessMapsUrl] = useState('https://maps.google.com/?q=The+Royal+Clay+Oven+Ballycasey+Craft+And+Design+Center+Shannon+County+Clare+V14+AW71');
  const [businessPhone, setBusinessPhone] = useState('086 020 3720');
  const [businessMobile, setBusinessMobile] = useState('089 489 9950');
  const [businessWhatsapp, setBusinessWhatsapp] = useState('089 489 9950');
  const [businessEmail, setBusinessEmail] = useState('sales@clayoven.ie');

  // Database settings raw data state
  const [settingsData, setSettingsData] = useState<any>({});

  // Festive / Special Offer states
  const [festiveEnabled, setFestiveEnabled] = useState(true);
  const [festiveDisplayMode, setFestiveDisplayMode] = useState<'banner' | 'text'>('banner');
  const [imageFestiveBanner, setImageFestiveBanner] = useState<string>('');
  const [festiveTargetDishId, setFestiveTargetDishId] = useState<string>('');
  const [festiveBannerCtaEnabled, setFestiveBannerCtaEnabled] = useState<boolean>(true);
  const [festiveBannerCtaText, setFestiveBannerCtaText] = useState<string>('Order Special Offer Online');
  const [festiveBannerAlt, setFestiveBannerAlt] = useState<string>('Special Offer Announcement');
  const [festiveHeader, setFestiveHeader] = useState("FATHER'S DAY DINNER");
  const [festiveSubheader, setFestiveSubheader] = useState('Sunday, 21st June');
  const [festiveDescription, setFestiveDescription] = useState(`Hello to all our Royal customers!

We are excited to announce our exclusive 4-Course Father’s Day Dinner Menu.

From our signature Peri-Peri Chicken Strips and mouth-watering Smash Burgers to premium upgrades like Prime Sirloin Steak and a perfectly Pan-Seared Sea Bass, we have something spectacular for every dad.

Top it all off with our delicious Milk Cake and freshly brewed tea or coffee.

Booking is highly recommended. Spaces are filling up fast, so make sure you secure your table early to avoid disappointment.

Please note a 10% service charge applies. Location: The Royal Clay Oven, V14 AW71. Call us now at 061 703 513 to book!`);
  const [festivePrice, setFestivePrice] = useState('39.95');
  const [festivePriceLabel, setFestivePriceLabel] = useState('FOR 2 PEOPLE:');
  const [festiveItems, setFestiveItems] = useState(`Starters | Peri-Peri Chicken Strips & Springrolls (Veg or Chicken)
Mains | Grilled Peppercorn Chicken, Smash Burger, Sirloin Steak (+€5 supplement) & Pan-seared Fish (+€5 supplement)
Dessert | Milk Cake
Beverages | Tea or Coffee`);

  const [saveSuccess, setSaveSuccess] = useState(false);
  const [saveLoading, setSaveLoading] = useState(false);

  // Standard Confirmation Modal & Alert Box States
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    detail?: string;
    confirmText?: string;
    cancelText?: string;
    isDanger?: boolean;
    loading?: boolean;
    onConfirm: () => Promise<void> | void;
  } | null>(null);

  const [notificationBox, setNotificationBox] = useState<{
    isOpen: boolean;
    type: 'success' | 'error' | 'info';
    title: string;
    message: string;
  } | null>(null);

  // Auto-dismiss floating notification box after 4.5 seconds
  useEffect(() => {
    if (notificationBox?.isOpen) {
      const timer = setTimeout(() => {
        setNotificationBox((prev) => (prev ? { ...prev, isOpen: false } : null));
      }, 4500);
      return () => clearTimeout(timer);
    }
  }, [notificationBox]);

  // Handle 401 responses globally — clear token and force re-login
  const handleUnauthorized = () => {
    clearAdminToken();
    setIsAuthenticated(false);
    setAuthStep('email');
    setAuthOtp('');
    setAuthError('Session expired. Please log in again.');
  };

  // --- MENU CATALOG STUDIO API HANDLERS ---
  const fetchMenuCatalog = async () => {
    setCatalogLoading(true);
    try {
      const response = await fetch('/api/menu/full');
      if (response.ok) {
        const data = await response.json();
        setCatalogCategories(data.categories || []);
        setCatalogProducts(data.products || []);
        setCatalogOptionGroups(data.optionGroups || []);
        setCatalogDeals(data.deals || []);
      }
    } catch (err) {
      console.error('Failed to load menu catalog:', err);
    } finally {
      setCatalogLoading(false);
    }
  };

  // Dish Handlers
  const handleOpenCreateDishModal = () => {
    setEditingDish(null);
    setDishFormId('');
    setDishFormName('');
    setDishFormCategoryId(catalogCategories[0]?.id || '');
    setDishFormPrice('14.95');
    setDishFormDescription('');
    setDishFormIsVeg(false);
    setDishFormAllergens([]);
    setDishFormSizes([]);
    setDishFormOptionGroupIds([]);
    setDishFormImageUrl('');
    setIsDishModalOpen(true);
  };

  const handleOpenEditDishModal = (dish: MenuItem) => {
    setEditingDish(dish);
    setDishFormId(dish.id);
    setDishFormName(dish.name);
    setDishFormCategoryId(dish.categoryId || catalogCategories.find(c => c.name === dish.category)?.id || '');
    setDishFormPrice(String(dish.price));
    setDishFormDescription(dish.description || '');
    setDishFormIsVeg(Boolean(dish.isVeg));
    setDishFormAllergens(dish.allergens || []);
    setDishFormSizes(dish.sizeOptions || []);
    setDishFormOptionGroupIds(dish.optionGroupIds || []);
    setDishFormImageUrl(dish.imageUrl || settingsData[`clay_oven_dish_image_${dish.id}`] || '');
    setIsDishModalOpen(true);
  };

  const handleSaveDish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dishFormName.trim() || !dishFormCategoryId) return;
    setDishFormSubmitting(true);

    const payload = {
      id: editingDish ? editingDish.id : (dishFormId.trim() || undefined),
      category_id: dishFormCategoryId,
      name: dishFormName.trim(),
      description: dishFormDescription.trim(),
      base_price: parseFloat(dishFormPrice) || 0,
      is_veg: dishFormIsVeg,
      allergens: dishFormAllergens,
      size_options: dishFormSizes.filter(s => s.name.trim() && s.price > 0),
      display_order: editingDish ? editingDish.displayOrder : undefined,
      option_group_ids: dishFormOptionGroupIds,
      image_url: dishFormImageUrl.trim() || undefined
    };

    try {
      const isEditing = Boolean(editingDish && editingDish.id && String(editingDish.id).trim());
      const cleanId = isEditing ? String(editingDish!.id).trim() : '';
      const url = isEditing ? `/api/admin/products/${encodeURIComponent(cleanId)}` : '/api/admin/products';
      const method = isEditing ? 'PUT' : 'POST';
      const response = await fetch(url, {
        method,
        headers: adminHeaders(),
        body: JSON.stringify(payload)
      });

      if (response.status === 401) { handleUnauthorized(); return; }

      let data: any = null;
      const text = await response.text();
      try {
        data = text ? JSON.parse(text) : {};
      } catch {
        data = { error: `Server error (${response.status}): ${response.statusText || 'Unexpected response format'}` };
      }

      if (response.ok) {
        setIsDishModalOpen(false);
        const finalDishId = cleanId || (data?.product?.id || payload.id);
        if (finalDishId && dishFormImageUrl.trim()) {
          const imgVal = dishFormImageUrl.trim();
          setSettingsData((prev: any) => ({ ...prev, [`clay_oven_dish_image_${finalDishId}`]: imgVal }));
          try {
            await fetch('/api/settings', {
              method: 'POST',
              headers: { ...adminHeaders(), 'Content-Type': 'application/json' },
              body: JSON.stringify({ [`clay_oven_dish_image_${finalDishId}`]: imgVal })
            });
          } catch {}
        }
        await fetchMenuCatalog();
        setNotificationBox({
          isOpen: true,
          type: 'success',
          title: isEditing ? 'Dish Updated' : 'Dish Created',
          message: `"${dishFormName}" has been successfully saved.`
        });
      } else {
        setNotificationBox({
          isOpen: true,
          type: 'error',
          title: 'Failed to Save Dish',
          message: data?.error || `Server error (${response.status}). Please try again.`
        });
      }
    } catch (err: any) {
      console.error('Error saving dish:', err);
      setNotificationBox({
        isOpen: true,
        type: 'error',
        title: 'Connection Error',
        message: err?.message || 'Could not communicate with the server. Please check your network.'
      });
    } finally {
      setDishFormSubmitting(false);
    }
  };

  const handleToggleDishStock = async (dishId: string, currentSoldOut: boolean) => {
    try {
      const response = await fetch(`/api/admin/products/${dishId}/toggle-stock`, {
        method: 'PATCH',
        headers: adminHeaders(),
        body: JSON.stringify({ is_sold_out: !currentSoldOut })
      });
      if (response.status === 401) { handleUnauthorized(); return; }
      if (response.ok) {
        setCatalogProducts(prev => prev.map(p => p.id === dishId ? { ...p, isSoldOut: !currentSoldOut } : p));
        setNotificationBox({
          isOpen: true,
          type: 'info',
          title: !currentSoldOut ? 'Marked as Sold Out' : 'Marked as In Stock',
          message: `Item availability updated successfully.`
        });
      }
    } catch (err) {
      console.error('Error toggling dish stock:', err);
    }
  };

  const handleToggleDishActive = async (dishId: string, currentActive: boolean) => {
    try {
      const response = await fetch(`/api/admin/products/${dishId}/toggle-active`, {
        method: 'PATCH',
        headers: adminHeaders(),
        body: JSON.stringify({ is_active: !currentActive })
      });
      if (response.status === 401) { handleUnauthorized(); return; }
      if (response.ok) {
        setCatalogProducts(prev => prev.map(p => p.id === dishId ? { ...p, isActive: !currentActive } : p));
        setNotificationBox({
          isOpen: true,
          type: 'info',
          title: !currentActive ? 'Dish Published' : 'Dish Hidden',
          message: `Storefront visibility updated.`
        });
      }
    } catch (err) {
      console.error('Error toggling dish active:', err);
    }
  };

  const handleDeleteDish = (dishId: string, dishName: string) => {
    setConfirmModal({
      isOpen: true,
      title: 'Delete Dish',
      message: `Are you sure you want to permanently delete "${dishName}"?`,
      detail: 'This will remove the item from online ordering and customer menus.',
      confirmText: 'Yes, Delete Dish',
      cancelText: 'Cancel',
      isDanger: true,
      onConfirm: async () => {
        try {
          const response = await fetch(`/api/admin/products/${dishId}`, {
            method: 'DELETE',
            headers: adminHeaders()
          });
          if (response.status === 401) { handleUnauthorized(); return; }
          if (response.ok) {
            await fetchMenuCatalog();
            setNotificationBox({
              isOpen: true,
              type: 'success',
              title: 'Dish Deleted',
              message: `"${dishName}" was deleted.`
            });
          }
        } catch (err) {
          console.error('Failed to delete dish:', err);
        }
      }
    });
  };

  // Category Handlers
  const handleOpenCreateCategoryModal = () => {
    setEditingCategory(null);
    setCategoryFormName('');
    setCategoryFormDescription('');
    setCategoryFormOptionGroupIds([]);
    setIsCategoryModalOpen(true);
  };

  const handleOpenEditCategoryModal = (cat: MenuCategory) => {
    setEditingCategory(cat);
    setCategoryFormName(cat.name);
    setCategoryFormDescription(cat.description || '');
    setCategoryFormOptionGroupIds(cat.optionGroupIds || []);
    setIsCategoryModalOpen(true);
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!categoryFormName.trim()) return;
    setCategoryFormSubmitting(true);

    const payload = {
      name: categoryFormName.trim(),
      description: categoryFormDescription.trim(),
      display_order: editingCategory ? editingCategory.displayOrder : undefined,
      option_group_ids: categoryFormOptionGroupIds
    };

    try {
      const isEditing = Boolean(editingCategory && editingCategory.id && String(editingCategory.id).trim());
      const cleanId = isEditing ? String(editingCategory!.id).trim() : '';
      const url = isEditing ? `/api/admin/categories/${encodeURIComponent(cleanId)}` : '/api/admin/categories';
      const method = isEditing ? 'PUT' : 'POST';
      const response = await fetch(url, {
        method,
        headers: adminHeaders(),
        body: JSON.stringify(payload)
      });
      if (response.status === 401) { handleUnauthorized(); return; }

      let data: any = null;
      const text = await response.text();
      try { data = text ? JSON.parse(text) : {}; } catch { data = { error: `Server error (${response.status})` }; }

      if (response.ok) {
        setIsCategoryModalOpen(false);
        await fetchMenuCatalog();
        setNotificationBox({
          isOpen: true,
          type: 'success',
          title: isEditing ? 'Category Updated' : 'Category Created',
          message: `Category "${categoryFormName}" saved successfully.`
        });
      } else {
        setNotificationBox({
          isOpen: true,
          type: 'error',
          title: 'Failed to Save Category',
          message: data?.error || `Server error (${response.status}).`
        });
      }
    } catch (err: any) {
      console.error('Failed to save category:', err);
      setNotificationBox({
        isOpen: true,
        type: 'error',
        title: 'Connection Error',
        message: err?.message || 'Could not communicate with the server.'
      });
    } finally {
      setCategoryFormSubmitting(false);
    }
  };

  const handleDeleteCategory = (catId: number | string, catName: string) => {
    setConfirmModal({
      isOpen: true,
      title: 'Delete Category',
      message: `Are you sure you want to delete category "${catName}"?`,
      detail: 'Any dishes assigned to this category will also be removed.',
      confirmText: 'Yes, Delete Category',
      cancelText: 'Cancel',
      isDanger: true,
      onConfirm: async () => {
        try {
          const response = await fetch(`/api/admin/categories/${catId}`, {
            method: 'DELETE',
            headers: adminHeaders()
          });
          if (response.status === 401) { handleUnauthorized(); return; }
          if (response.ok) {
            await fetchMenuCatalog();
            setNotificationBox({
              isOpen: true,
              type: 'success',
              title: 'Category Deleted',
              message: `Category "${catName}" was removed.`
            });
          }
        } catch (err) {
          console.error('Failed to delete category:', err);
        }
      }
    });
  };

  const handleReorderCategory = async (catId: number | string, direction: 'up' | 'down') => {
    const idx = catalogCategories.findIndex(c => String(c.id) === String(catId));
    if (idx === -1) return;
    if (direction === 'up' && idx === 0) return;
    if (direction === 'down' && idx === catalogCategories.length - 1) return;

    const newCats = [...catalogCategories];
    const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
    const temp = newCats[idx];
    newCats[idx] = newCats[targetIdx];
    newCats[targetIdx] = temp;

    setCatalogCategories(newCats);

    try {
      await fetch('/api/admin/categories/reorder', {
        method: 'POST',
        headers: adminHeaders(),
        body: JSON.stringify({ orderedIds: newCats.map(c => c.id) })
      });
    } catch (err) {
      console.error('Error reordering categories:', err);
    }
  };

  // Option Group Handlers
  const handleOpenCreateOptionGroupModal = () => {
    setEditingOptionGroup(null);
    setOptionGroupFormTitle('');
    setOptionGroupFormMin(0);
    setOptionGroupFormMax(1);
    setOptionGroupFormItems([
      { name: '', priceModifier: 0, isDefault: false },
      { name: '', priceModifier: 0, isDefault: false }
    ]);
    setIsOptionGroupModalOpen(true);
  };

  const handleOpenEditOptionGroupModal = (grp: OptionGroup) => {
    setEditingOptionGroup(grp);
    setOptionGroupFormTitle(grp.title);
    setOptionGroupFormMin(grp.minSelection);
    setOptionGroupFormMax(grp.maxSelection);
    setOptionGroupFormItems(
      grp.options && grp.options.length > 0
        ? grp.options.map(o => ({ id: o.id, name: o.name, priceModifier: o.priceModifier, isDefault: Boolean(o.isDefault) }))
        : [{ name: '', priceModifier: 0, isDefault: false }]
    );
    setIsOptionGroupModalOpen(true);
  };

  const handleSaveOptionGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!optionGroupFormTitle.trim()) return;
    setOptionGroupFormSubmitting(true);

    const validOptions = optionGroupFormItems.filter(it => it.name.trim().length > 0);
    const payload = {
      title: optionGroupFormTitle.trim(),
      min_selection: parseInt(String(optionGroupFormMin)),
      max_selection: parseInt(String(optionGroupFormMax)),
      options: validOptions
    };

    try {
      const isEditing = Boolean(editingOptionGroup && editingOptionGroup.id && String(editingOptionGroup.id).trim());
      const cleanId = isEditing ? String(editingOptionGroup!.id).trim() : '';
      const url = isEditing ? `/api/admin/option-groups/${encodeURIComponent(cleanId)}` : '/api/admin/option-groups';
      const method = isEditing ? 'PUT' : 'POST';
      const response = await fetch(url, {
        method,
        headers: adminHeaders(),
        body: JSON.stringify(payload)
      });
      if (response.status === 401) { handleUnauthorized(); return; }

      let data: any = null;
      const text = await response.text();
      try { data = text ? JSON.parse(text) : {}; } catch { data = { error: `Server error (${response.status})` }; }

      if (response.ok) {
        setIsOptionGroupModalOpen(false);
        await fetchMenuCatalog();
        setNotificationBox({
          isOpen: true,
          type: 'success',
          title: isEditing ? 'Modifier Group Updated' : 'Modifier Group Created',
          message: `Modifier group "${optionGroupFormTitle}" saved successfully.`
        });
      } else {
        setNotificationBox({
          isOpen: true,
          type: 'error',
          title: 'Failed to Save Modifier Group',
          message: data?.error || `Server error (${response.status}).`
        });
      }
    } catch (err: any) {
      console.error('Failed to save modifier group:', err);
      setNotificationBox({
        isOpen: true,
        type: 'error',
        title: 'Connection Error',
        message: err?.message || 'Could not communicate with the server.'
      });
    } finally {
      setOptionGroupFormSubmitting(false);
    }
  };

  const handleDeleteOptionGroup = (groupId: number | string, groupTitle: string) => {
    setConfirmModal({
      isOpen: true,
      title: 'Delete Modifier Group',
      message: `Are you sure you want to delete "${groupTitle}"?`,
      detail: 'This option group will be unlinked from all categories and dishes.',
      confirmText: 'Yes, Delete Group',
      cancelText: 'Cancel',
      isDanger: true,
      onConfirm: async () => {
        try {
          const response = await fetch(`/api/admin/option-groups/${groupId}`, {
            method: 'DELETE',
            headers: adminHeaders()
          });
          if (response.status === 401) { handleUnauthorized(); return; }
          if (response.ok) {
            await fetchMenuCatalog();
            setNotificationBox({
              isOpen: true,
              type: 'success',
              title: 'Modifier Group Deleted',
              message: `"${groupTitle}" was removed.`
            });
          }
        } catch (err) {
          console.error('Failed to delete option group:', err);
        }
      }
    });
  };

  // Deals Handlers
  const handleOpenCreateDealModal = () => {
    setEditingDeal(null);
    setDealFormTitle('');
    setDealFormDescription('');
    setDealFormBundlePrice('19.95');
    setDealFormBadge('POPULAR');
    setDealFormSteps([
      { stepName: 'Choose Main Dish', categoryId: catalogCategories[0]?.id || '', count: 1 }
    ]);
    setIsDealModalOpen(true);
  };

  const handleOpenEditDealModal = (deal: MenuDeal) => {
    setEditingDeal(deal);
    setDealFormTitle(deal.title);
    setDealFormDescription(deal.description || '');
    setDealFormBundlePrice(String(deal.bundlePrice));
    setDealFormBadge(deal.badgeText || '');
    setDealFormSteps(deal.steps || []);
    setIsDealModalOpen(true);
  };

  const handleSaveDeal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dealFormTitle.trim() || !dealFormBundlePrice) return;
    setDealFormSubmitting(true);

    const payload = {
      title: dealFormTitle.trim(),
      description: dealFormDescription.trim(),
      bundle_price: parseFloat(dealFormBundlePrice) || 0,
      badge_text: dealFormBadge.trim() || undefined,
      steps: dealFormSteps.filter(s => s.stepName.trim())
    };

    try {
      const isEditing = Boolean(editingDeal && editingDeal.id && String(editingDeal.id).trim());
      const cleanId = isEditing ? String(editingDeal!.id).trim() : '';
      const url = isEditing ? `/api/admin/deals/${encodeURIComponent(cleanId)}` : '/api/admin/deals';
      const method = isEditing ? 'PUT' : 'POST';
      const response = await fetch(url, {
        method,
        headers: adminHeaders(),
        body: JSON.stringify(payload)
      });
      if (response.status === 401) { handleUnauthorized(); return; }

      let data: any = null;
      const text = await response.text();
      try { data = text ? JSON.parse(text) : {}; } catch { data = { error: `Server error (${response.status})` }; }

      if (response.ok) {
        setIsDealModalOpen(false);
        await fetchMenuCatalog();
        setNotificationBox({
          isOpen: true,
          type: 'success',
          title: isEditing ? 'Deal Updated' : 'Deal Created',
          message: `Deal "${dealFormTitle}" saved successfully.`
        });
      } else {
        setNotificationBox({
          isOpen: true,
          type: 'error',
          title: 'Failed to Save Deal',
          message: data?.error || `Server error (${response.status}).`
        });
      }
    } catch (err: any) {
      console.error('Failed to save deal:', err);
      setNotificationBox({
        isOpen: true,
        type: 'error',
        title: 'Connection Error',
        message: err?.message || 'Could not communicate with the server.'
      });
    } finally {
      setDealFormSubmitting(false);
    }
  };

  const handleDeleteDeal = (dealId: string, dealTitle: string) => {
    setConfirmModal({
      isOpen: true,
      title: 'Delete Deal Package',
      message: `Are you sure you want to delete deal "${dealTitle}"?`,
      detail: 'This combo offer will be removed from customer ordering.',
      confirmText: 'Yes, Delete Deal',
      cancelText: 'Cancel',
      isDanger: true,
      onConfirm: async () => {
        try {
          const response = await fetch(`/api/admin/deals/${dealId}`, {
            method: 'DELETE',
            headers: adminHeaders()
          });
          if (response.status === 401) { handleUnauthorized(); return; }
          if (response.ok) {
            await fetchMenuCatalog();
            setNotificationBox({
              isOpen: true,
              type: 'success',
              title: 'Deal Deleted',
              message: `"${dealTitle}" was deleted.`
            });
          }
        } catch (err) {
          console.error('Failed to delete deal:', err);
        }
      }
    });
  };

  // Auto-verify existing token on component mount
  useEffect(() => {
    const verifyExistingToken = async () => {
      const token = getAdminToken();
      if (!token) {
        setAuthChecking(false);
        setIsAuthenticated(false);
        return;
      }
      try {
        const response = await fetch('/api/admin/verify', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (response.ok) {
          const data = await response.json();
          if (data.valid) {
            setIsAuthenticated(true);
            setAuthEmail(data.email);
          } else {
            clearAdminToken();
            setIsAuthenticated(false);
          }
        } else {
          clearAdminToken();
          setIsAuthenticated(false);
        }
      } catch {
        clearAdminToken();
        setIsAuthenticated(false);
      } finally {
        setAuthChecking(false);
      }
    };
    verifyExistingToken();
    window.addEventListener('admin_session_updated', verifyExistingToken);
    return () => {
      window.removeEventListener('admin_session_updated', verifyExistingToken);
    };
  }, []);

  // Request OTP handler
  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthMessage('');
    setAuthLoading(true);
    try {
      const response = await fetch('/api/admin/request-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: authEmail.trim() })
      });
      const data = await response.json();
      if (response.ok && data.success) {
        setAuthStep('otp');
        setAuthMessage(data.message || 'Access code sent to your email.');
      } else {
        setAuthError(data.error || 'Failed to send access code.');
      }
    } catch {
      setAuthError('Network error. Please check your connection.');
    } finally {
      setAuthLoading(false);
    }
  };

  // Verify OTP handler
  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthMessage('');
    setAuthLoading(true);
    try {
      const response = await fetch('/api/admin/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: authEmail.trim(), otp: authOtp.trim() })
      });
      const data = await response.json();
      if (response.ok && data.success && data.token) {
        setAdminToken(data.token);
        setIsAuthenticated(true);
        setAuthOtp('');
        setAuthError('');
      } else {
        setAuthError(data.error || 'Verification failed.');
      }
    } catch {
      setAuthError('Network error. Please check your connection.');
    } finally {
      setAuthLoading(false);
    }
  };

  const fetchBusinessInfo = async () => {
    try {
      const response = await fetch('/api/business-info');
      if (response.ok) {
        const data = await response.json();
        if (data.business_name) setBusinessName(data.business_name);
        if (data.address) setBusinessAddress(data.address);
        if (data.maps_url) setBusinessMapsUrl(data.maps_url);
        if (data.phone) setBusinessPhone(data.phone);
        if (data.mobile) setBusinessMobile(data.mobile);
        if (data.whatsapp) setBusinessWhatsapp(data.whatsapp);
        if (data.email) setBusinessEmail(data.email);
      }
    } catch (err) {
      console.error('Failed to retrieve business information:', err);
    }
  };

  const fetchSettings = async () => {
    try {
      await fetchBusinessInfo();
      const response = await fetch('/api/settings');
      if (response.ok) {
        const data = await response.json();
        if (data.clay_oven_timing_monday) setTimingMonday(data.clay_oven_timing_monday);
        if (data.clay_oven_timing_tuesday) setTimingTuesday(data.clay_oven_timing_tuesday);
        if (data.clay_oven_timing_wednesday) setTimingWednesday(data.clay_oven_timing_wednesday);
        if (data.clay_oven_timing_thursday) setTimingThursday(data.clay_oven_timing_thursday);
        if (data.clay_oven_timing_friday) setTimingFriday(data.clay_oven_timing_friday);
        if (data.clay_oven_timing_saturday) setTimingSaturday(data.clay_oven_timing_saturday);
        if (data.clay_oven_timing_sunday) setTimingSunday(data.clay_oven_timing_sunday);
        if (data.clay_oven_timing_offset) setTimingOffset(data.clay_oven_timing_offset);

        if (data.clay_oven_notice_text) setNoticeText(data.clay_oven_notice_text);
        if (data.clay_oven_notice_phone) setNoticePhone(data.clay_oven_notice_phone);
        if (data.clay_oven_notice_enabled !== undefined) setNoticeEnabled(data.clay_oven_notice_enabled !== 'false');

        if (data.clay_oven_booking_notice_text) setBookingNoticeText(data.clay_oven_booking_notice_text);
        if (data.clay_oven_booking_notice_enabled !== undefined) setBookingNoticeEnabled(data.clay_oven_booking_notice_enabled !== 'false');

        if (data.clay_oven_takeaway_enabled !== undefined) setTakeawayEnabled(data.clay_oven_takeaway_enabled !== 'false');
        if (data.clay_oven_takeaway_notice) setTakeawayNoticeText(data.clay_oven_takeaway_notice);
        if (data.clay_oven_takeaway_charges !== undefined) setTakeawayCharges(data.clay_oven_takeaway_charges);
        if (data.clay_oven_delivery_charges !== undefined) setDeliveryCharges(data.clay_oven_delivery_charges);
        if (data.clay_oven_delivery_zones) setDeliveryZones(parseDeliveryZones(data.clay_oven_delivery_zones));
        if (data.clay_oven_delivery_schedule) setDeliverySchedule(parseDeliverySchedule(data.clay_oven_delivery_schedule));

        if (data.clay_oven_reservations_enabled !== undefined) setReservationsEnabled(data.clay_oven_reservations_enabled !== 'false');
        if (data.clay_oven_reservations_notice) setReservationsNoticeText(data.clay_oven_reservations_notice);

        if (data.clay_oven_festive_enabled !== undefined) setFestiveEnabled(data.clay_oven_festive_enabled !== 'false');
        if (data.clay_oven_festive_display_mode) setFestiveDisplayMode(data.clay_oven_festive_display_mode as 'banner' | 'text');
        if (data.clay_oven_festive_target_dish_id !== undefined) setFestiveTargetDishId(data.clay_oven_festive_target_dish_id);
        if (data.clay_oven_festive_banner_cta_enabled !== undefined) setFestiveBannerCtaEnabled(data.clay_oven_festive_banner_cta_enabled !== 'false');
        if (data.clay_oven_festive_banner_cta_text) setFestiveBannerCtaText(data.clay_oven_festive_banner_cta_text);
        if (data.clay_oven_festive_banner_alt) setFestiveBannerAlt(data.clay_oven_festive_banner_alt);
        if (data.clay_oven_festive_header) setFestiveHeader(data.clay_oven_festive_header);
        if (data.clay_oven_festive_subheader) setFestiveSubheader(data.clay_oven_festive_subheader);
        if (data.clay_oven_festive_description) setFestiveDescription(data.clay_oven_festive_description);
        if (data.clay_oven_festive_price) setFestivePrice(data.clay_oven_festive_price);
        if (data.clay_oven_festive_price_label) setFestivePriceLabel(data.clay_oven_festive_price_label);
        if (data.clay_oven_festive_items) setFestiveItems(data.clay_oven_festive_items);

        // Fetch images individually as they are filtered out in server.js response for performance
        const fetchImageHelper = async (key: string, setter: (val: string) => void) => {
          try {
            const imgRes = await fetch(`/api/settings/images/${key}`);
            if (imgRes.ok) {
              const imgData = await imgRes.ok ? await imgRes.json() : null;
              if (imgData && imgData.value) setter(imgData.value);
            }
          } catch (e) {
            console.error("Failed to load image " + key, e);
          }
        };
        fetchImageHelper('clay_oven_image_hero_bg', setImageHeroBg);
        fetchImageHelper('clay_oven_image_heritage_left', setImageHeritageLeft);
        fetchImageHelper('clay_oven_image_heritage_right', setImageHeritageRight);
        fetchImageHelper('clay_oven_image_festive_banner', setImageFestiveBanner);
        
        setSettingsData(data);
      }
    } catch (err) {
      console.error('Failed to fetch storefront settings:', err);
    }
  };

  const executeSaveSettings = async () => {
    setSaveLoading(true);

    const subTabNames: Record<string, string> = {
      takeaway: 'Takeaway, Delivery & Schedule Settings',
      reservations: 'Table Reservations & Guest Rules',
      announcements: 'Operating Hours & Restaurant Announcements',
      festive: 'Special Offers & Platter Details',
      gallery: 'Homepage Banners & Gallery',
      business: 'Business Profile & Contact Information'
    };
    const activeSection = subTabNames[settingsSubTab] || 'Store Settings';
    
    const settingsPayload = {
      'clay_oven_timing_monday': timingMonday,
      'clay_oven_timing_tuesday': timingTuesday,
      'clay_oven_timing_wednesday': timingWednesday,
      'clay_oven_timing_thursday': timingThursday,
      'clay_oven_timing_friday': timingFriday,
      'clay_oven_timing_saturday': timingSaturday,
      'clay_oven_timing_sunday': timingSunday,
      'clay_oven_timing_offset': timingOffset,
      'clay_oven_notice_text': noticeText,
      'clay_oven_notice_phone': noticePhone,
      'clay_oven_notice_enabled': String(noticeEnabled),
      'clay_oven_booking_notice_text': bookingNoticeText,
      'clay_oven_booking_notice_enabled': String(bookingNoticeEnabled),
      'clay_oven_takeaway_enabled': String(takeawayEnabled),
      'clay_oven_takeaway_notice': takeawayNoticeText,
      'clay_oven_takeaway_charges': takeawayCharges,
      'clay_oven_delivery_charges': deliveryCharges,
      'clay_oven_delivery_zones': JSON.stringify(deliveryZones),
      'clay_oven_delivery_schedule': JSON.stringify(deliverySchedule),
      'clay_oven_reservations_enabled': String(reservationsEnabled),
      'clay_oven_reservations_notice': reservationsNoticeText,
      'clay_oven_festive_enabled': String(festiveEnabled),
      'clay_oven_festive_display_mode': festiveDisplayMode,
      'clay_oven_festive_target_dish_id': festiveTargetDishId,
      'clay_oven_festive_banner_cta_enabled': String(festiveBannerCtaEnabled),
      'clay_oven_festive_banner_cta_text': festiveBannerCtaText,
      'clay_oven_festive_banner_alt': festiveBannerAlt,
      'clay_oven_festive_header': festiveHeader,
      'clay_oven_festive_subheader': festiveSubheader,
      'clay_oven_festive_description': festiveDescription,
      'clay_oven_festive_price': festivePrice,
      'clay_oven_festive_price_label': festivePriceLabel,
      'clay_oven_festive_items': festiveItems
    };

    const businessPayload = {
      business_name: businessName,
      address: businessAddress,
      maps_url: businessMapsUrl,
      phone: businessPhone,
      mobile: businessMobile,
      whatsapp: businessWhatsapp,
      email: businessEmail
    };

    try {
      const response = await fetch('/api/settings', {
        method: 'POST',
        headers: adminHeaders(),
        body: JSON.stringify(settingsPayload)
      });
      if (response.status === 401) { handleUnauthorized(); return; }

      const bizResponse = await fetch('/api/business-info', {
        method: 'POST',
        headers: adminHeaders(),
        body: JSON.stringify(businessPayload)
      });
      if (bizResponse.status === 401) { handleUnauthorized(); return; }

      if (response.ok && bizResponse.ok) {
        setSaveSuccess(true);
        window.dispatchEvent(new Event('business_info_updated'));
        setNotificationBox({
          isOpen: true,
          type: 'success',
          title: 'Settings Saved Successfully',
          message: `Your configurations for "${activeSection}" have been saved and applied to the live storefront.`
        });
        setTimeout(() => setSaveSuccess(false), 4000);
      } else {
        throw new Error('Server responded with an error');
      }
    } catch (err) {
      console.error('Failed to save settings:', err);
      // Fallback: save to localStorage anyway
      Object.entries(settingsPayload).forEach(([key, val]) => {
        localStorage.setItem(key, val);
      });
      setSaveSuccess(true);
      setNotificationBox({
        isOpen: true,
        type: 'info',
        title: 'Settings Saved Locally',
        message: `Changes to "${activeSection}" were saved to local storage.`
      });
      setTimeout(() => setSaveSuccess(false), 4000);
    } finally {
      setSaveLoading(false);
    }
  };

  const promptSaveSettings = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const subTabNames: Record<string, string> = {
      takeaway: 'Takeaway, Delivery & Schedule Settings',
      reservations: 'Table Reservations & Guest Rules',
      announcements: 'Operating Hours & Restaurant Announcements',
      festive: 'Special Offers & Platter Details',
      gallery: 'Homepage Banners & Gallery',
      business: 'Business Profile & Contact Information'
    };
    const activeSection = subTabNames[settingsSubTab] || 'Store Settings';

    setConfirmModal({
      isOpen: true,
      title: 'Confirm Settings Update',
      message: `Are you sure you want to save all changes to ${activeSection}?`,
      detail: 'These updates will be published immediately and take effect across the live website.',
      confirmText: 'Yes, Save Changes',
      cancelText: 'Cancel',
      isDanger: false,
      onConfirm: async () => {
        await executeSaveSettings();
      }
    });
  };

  const [imageUploadLoading, setImageUploadLoading] = useState<string | null>(null);

  const handleImageFileChange = async (e: React.ChangeEvent<HTMLInputElement>, imageType: 'hero_bg' | 'heritage_left' | 'heritage_right' | 'festive_banner') => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImageUploadLoading(imageType);
    try {
      const base64Data = await compressImage(file, 1600, 1200, 0.85);
      const response = await fetch('/api/admin/upload-image', {
        method: 'POST',
        headers: adminHeaders(),
        body: JSON.stringify({
          imageType,
          imageBytes: base64Data
        })
      });
        if (response.status === 401) { handleUnauthorized(); return; }

        if (response.ok) {
          const data = await response.json();
          if (imageType === 'hero_bg') setImageHeroBg(data.imageUrl);
          else if (imageType === 'heritage_left') setImageHeritageLeft(data.imageUrl);
          else if (imageType === 'heritage_right') setImageHeritageRight(data.imageUrl);
          else if (imageType === 'festive_banner') setImageFestiveBanner(data.imageUrl);
          
          setSaveSuccess(true);
          setNotificationBox({
            isOpen: true,
            type: 'success',
            title: 'Image Uploaded Successfully',
            message: 'New banner image was uploaded and updated on the storefront.'
          });
          setTimeout(() => setSaveSuccess(false), 4000);
        } else {
          throw new Error('Image upload failed');
        }
      } catch (err) {
        console.error(err);
        setNotificationBox({
          isOpen: true,
          type: 'error',
          title: 'Image Upload Failed',
          message: 'Failed to upload image file. Please verify file size or network connection.'
        });
      } finally {
        setImageUploadLoading(null);
      }
    };

  const handleDeleteImage = async (imageType: 'hero_bg' | 'heritage_left' | 'heritage_right' | 'festive_banner') => {
    setImageUploadLoading(imageType);
    try {
      const response = await fetch('/api/admin/delete-image', {
        method: 'POST',
        headers: adminHeaders(),
        body: JSON.stringify({ imageType })
      });
      if (response.status === 401) { handleUnauthorized(); return; }

      if (response.ok) {
        if (imageType === 'hero_bg') setImageHeroBg('');
        else if (imageType === 'heritage_left') setImageHeritageLeft('');
        else if (imageType === 'heritage_right') setImageHeritageRight('');
        else if (imageType === 'festive_banner') setImageFestiveBanner('');

        setNotificationBox({
          isOpen: true,
          type: 'info',
          title: 'Image Removed',
          message: 'Image was successfully removed from the storefront.'
        });
      } else {
        throw new Error('Delete failed');
      }
    } catch (err) {
      console.error(err);
      setNotificationBox({
        isOpen: true,
        type: 'error',
        title: 'Error Removing Image',
        message: 'Failed to remove image. Please try again.'
      });
    } finally {
      setImageUploadLoading(null);
    }
  };

  const handleCreateFunction = async (e: React.FormEvent) => {
    e.preventDefault();
    setFuncError('');
    setFuncSuccess(false);

    if (!funcName || !funcEmail || !funcPhone || !funcDate) {
      setFuncError('Please fill in all required fields.');
      return;
    }

    const newFunctionBooking = {
      id: 'FUNC-' + Math.floor(100000 + Math.random() * 900000),
      name: funcName,
      email: funcEmail,
      phone: funcPhone,
      partySize: funcGuests,
      date: funcDate,
      time: funcTime,
      diningArea: funcArea,
      specialRequests: `Package: ${funcPackage}${funcRequests ? ` | Requests: ${funcRequests}` : ''}`,
      status: 'Confirmed',
      createdAt: new Date().toISOString()
    };

    try {
      const response = await fetch('/api/bookings', {
        method: 'POST',
        headers: adminHeaders(),
        body: JSON.stringify(newFunctionBooking)
      });
      if (response.status === 401) { handleUnauthorized(); return; }
      if (response.ok) {
        setFuncSuccess(true);
        setFuncName('');
        setFuncEmail('');
        setFuncPhone('');
        setFuncGuests(15);
        setFuncDate('');
        setFuncTime('18:00');
        setFuncRequests('');
        setFuncPackage('Custom Karahi Feast');
        
        // Refresh bookings
        fetchData();
      } else {
        throw new Error('Server response was not ok');
      }
    } catch (err) {
      console.error(err);
      setFuncError('Failed to save function booking to server. Saving locally instead.');
      
      // Save locally as backup
      const stored = localStorage.getItem('clay_oven_bookings');
      const existing = stored ? JSON.parse(stored) : [];
      existing.unshift(newFunctionBooking);
      localStorage.setItem('clay_oven_bookings', JSON.stringify(existing));
      
      setFuncSuccess(true);
      fetchData();
    }
  };

  // Database states
  const [orders, setOrders] = useState<Order[]>([]);
  const [bookings, setBookings] = useState<Reservation[]>([]);
  
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [muteSound, setMuteSound] = useState(false);

  // Keep track of order count to play audio alert on increment
  const seenReceivedOrderIdsRef = useRef<Set<string>>(new Set());
  const hasInitializedOrdersRef = useRef<boolean>(false);
  const lastOrdersSyncModifiedRef = useRef<string | null>(null);
  const lastBookingsSyncModifiedRef = useRef<string | null>(null);

  // Logout handler — clear token and reset auth state
  const handleLogout = () => {
    clearAdminToken();
    setIsAuthenticated(false);
    setAuthStep('email');
    setAuthEmail('');
    setAuthOtp('');
    setAuthError('');
    setAuthMessage('');
  };

  // Synthesize dynamic clean notification chime using Web Audio API (zero external files required)
  const playNewOrderChime = (toneOverride?: 'chime' | 'melody' | 'alarm' | 'beep') => {
    if (muteSound && !toneOverride) return;
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const audioCtx = new AudioCtx();
      
      const playTone = (frequency: number, startTime: number, duration: number, type: OscillatorType = 'sine') => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(frequency, startTime);
        gain.gain.setValueAtTime(0.3, startTime);
        gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(startTime);
        osc.stop(startTime + duration);
      };

      const selected = toneOverride || notificationTone;

      if (selected === 'chime') {
        // High-low-high pleasant doorbell chime
        playTone(587.33, audioCtx.currentTime, 0.25); // D5
        playTone(880.00, audioCtx.currentTime + 0.15, 0.40); // A5
      } else if (selected === 'melody') {
        // 4-note welcoming hospitality ascending melody (C5 -> E5 -> G5 -> C6)
        playTone(523.25, audioCtx.currentTime, 0.15); // C5
        playTone(659.25, audioCtx.currentTime + 0.12, 0.15); // E5
        playTone(783.99, audioCtx.currentTime + 0.24, 0.15); // G5
        playTone(1046.50, audioCtx.currentTime + 0.36, 0.45); // C6
      } else if (selected === 'alarm') {
        // Crisp dual alert pulses
        playTone(600, audioCtx.currentTime, 0.15, 'triangle');
        playTone(600, audioCtx.currentTime + 0.20, 0.15, 'triangle');
        playTone(600, audioCtx.currentTime + 0.40, 0.30, 'triangle');
      } else if (selected === 'beep') {
        // Short digital chirps
        playTone(1000, audioCtx.currentTime, 0.08);
        playTone(1500, audioCtx.currentTime + 0.06, 0.08);
        playTone(2000, audioCtx.currentTime + 0.12, 0.18);
      }
    } catch (e) {
      console.warn('Web Audio synthesis blocked or not supported by browser:', e);
    }
  };

  // Fetch dynamic orders & bookings data only (Uses 304 change detection to avoid unnecessary DB load)
  const fetchOrdersAndBookings = async () => {
    if (!isAuthenticated) return;
    try {
      const orderHeaders = adminHeaders();
      if (lastOrdersSyncModifiedRef.current) {
        orderHeaders['If-Modified-Since'] = lastOrdersSyncModifiedRef.current;
      }

      const bookingHeaders = adminHeaders();
      if (lastBookingsSyncModifiedRef.current) {
        bookingHeaders['If-Modified-Since'] = lastBookingsSyncModifiedRef.current;
      }

      const [ordersRes, bookingsRes] = await Promise.all([
        fetch('/api/admin/orders', { headers: orderHeaders }),
        fetch('/api/admin/bookings', { headers: bookingHeaders })
      ]);

      // Handle 401 on either response
      if (ordersRes.status === 401 || bookingsRes.status === 401) {
        handleUnauthorized();
        return;
      }

      // If orders updated
      if (ordersRes.status === 200) {
        const ordersData: Order[] = await ordersRes.json();
        const lastMod = ordersRes.headers.get('Last-Modified');
        if (lastMod) lastOrdersSyncModifiedRef.current = lastMod;

        // Sound Notification Logic: Detect any newly received orders by ID (independent of stale count or closures)
        const receivedOrders = ordersData.filter(o => o.status === 'Received');
        if (!hasInitializedOrdersRef.current) {
          receivedOrders.forEach(o => seenReceivedOrderIdsRef.current.add(o.id));
          hasInitializedOrdersRef.current = true;
        } else {
          const brandNewOrders = receivedOrders.filter(o => !seenReceivedOrderIdsRef.current.has(o.id));
          receivedOrders.forEach(o => seenReceivedOrderIdsRef.current.add(o.id));
          if (brandNewOrders.length > 0) {
            playNewOrderChime();
            setActiveNewOrderNotification(brandNewOrders[0]);
          }
        }
        setOrders(ordersData);
      }

      // If bookings updated
      if (bookingsRes.status === 200) {
        const bookingsData: Reservation[] = await bookingsRes.json();
        const lastMod = bookingsRes.headers.get('Last-Modified');
        if (lastMod) lastBookingsSyncModifiedRef.current = lastMod;
        setBookings(bookingsData);
      }
    } catch (err) {
      console.error('Failed to sync orders & bookings', err);
    }
  };

  // Fetch admin orders & bookings data + storefront settings
  const fetchData = async () => {
    if (!isAuthenticated) return;
    setLoading(true);
    try {
      await Promise.all([
        fetchOrdersAndBookings(),
        fetchSettings()
      ]);
    } catch (err) {
      console.error('Failed to sync admin data', err);
    } finally {
      setLoading(false);
    }
  };

  // Fetch settings once when authenticated
  useEffect(() => {
    if (isAuthenticated) {
      fetchSettings();
      fetchNotificationEmails();
      fetchSmtpSettings();
      fetchMenuCatalog();
    }
  }, [isAuthenticated]);

  // Adaptive Polling: high-frequency (15s) only during active delivery/operating hours, throttled outside or when tab is backgrounded
  useEffect(() => {
    if (!isAuthenticated) return;

    fetchOrdersAndBookings();

    const getPollInterval = () => {
      // Background tab throttle
      if (document.hidden) {
        return 60000; // 60 seconds when tab is hidden
      }
      return 10000; // 10 seconds while kitchen console is open
    };

    let timer: any = null;
    const scheduleNextPoll = () => {
      const interval = getPollInterval();
      timer = setTimeout(async () => {
        await fetchOrdersAndBookings();
        scheduleNextPoll();
      }, interval);
    };

    scheduleNextPoll();

    // Instant refresh when admin switches back to the dashboard tab
    const handleVisibilityChange = () => {
      if (!document.hidden) {
        fetchOrdersAndBookings();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      if (timer) clearTimeout(timer);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [isAuthenticated, deliverySchedule, muteSound]);

  // Update Takeaway Order Status
  const handleUpdateOrderStatus = async (orderId: string, nextStatus: Order['status']) => {
    try {
      const response = await fetch(`/api/admin/orders/${orderId}/status`, {
        method: 'PUT',
        headers: adminHeaders(),
        body: JSON.stringify({ status: nextStatus })
      });
      if (response.status === 401) { handleUnauthorized(); return; }
      if (response.ok) {
        // Optimistically update frontend state
        setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: nextStatus } : o));
      }
    } catch (err) {
      console.error('Failed to update order status', err);
    }
  };

  const handleAcceptOrder = async (orderId: string) => {
    await handleUpdateOrderStatus(orderId, 'Preparing');
    setActiveNewOrderNotification(null);
  };

  const handleOpenRejectOrderModal = (order: Order) => {
    setRejectModalOrder(order);
    setRejectItemTarget(null);
    setCancellationReasonOption('Kitchen at maximum capacity');
    setCancellationCustomNote('');
    setSendCancellationEmail(true);
  };

  const handleOpenCancelItemModal = (order: Order, itemIndex: number) => {
    setRejectItemTarget({ order, itemIndex });
    setRejectModalOrder(null);
    setCancellationReasonOption('Item out of stock / sold out');
    setCancellationCustomNote('');
    setSendCancellationEmail(false);
  };

  const handleConfirmOrderCancellation = async () => {
    if (!rejectModalOrder) return;
    const targetOrder = rejectModalOrder;
    const targetOrderId = targetOrder.id;

    const finalReason = cancellationCustomNote.trim()
      ? `${cancellationReasonOption}: ${cancellationCustomNote.trim()}`
      : cancellationReasonOption;

    // 1. Optimistically update local state immediately
    setOrders(prev => prev.map(o => o.id === targetOrderId ? {
      ...o,
      status: 'Cancelled',
      cancellationReason: finalReason
    } : o));

    if (activeNewOrderNotification?.id === targetOrderId) {
      setActiveNewOrderNotification(null);
    }
    setRejectModalOrder(null);
    setCancellationSubmitting(false);

    // 2. Persist update to database
    try {
      const response = await fetch(`/api/admin/orders/${targetOrderId}/status`, {
        method: 'PUT',
        headers: adminHeaders(),
        body: JSON.stringify({
          status: 'Cancelled',
          cancellationReason: finalReason,
          sendEmail: sendCancellationEmail
        })
      });

      if (response.status === 401) { handleUnauthorized(); return; }

      if (!response.ok) {
        const data = await response.json();
        console.error('Server rejected cancellation update:', data.error);
      }
    } catch (err) {
      console.error('Error rejecting order on backend:', err);
    }
  };

  const handleConfirmItemCancellation = async () => {
    if (!rejectItemTarget) return;
    const { order, itemIndex } = rejectItemTarget;
    const targetItem = order.items[itemIndex];
    if (!targetItem) return;

    const itemReason = cancellationCustomNote.trim()
      ? `${cancellationReasonOption}: ${cancellationCustomNote.trim()}`
      : cancellationReasonOption;

    const updatedItems = order.items.map((it, idx) => {
      if (idx === itemIndex) {
        return {
          ...it,
          cancelled: true,
          cancelReason: itemReason
        };
      }
      return it;
    });

    const newSubtotal = Number(
      updatedItems
        .filter(it => !it.cancelled)
        .reduce((sum, it) => sum + (it.price * it.quantity), 0)
        .toFixed(2)
    );
    const packagingFee = newSubtotal > 0 ? (order.packagingFee || 0) : 0;
    const deliveryFee = newSubtotal > 0 && order.serviceType === 'delivery' ? (order.deliveryFee || 0) : 0;

    let newDiscountAmount = 0;
    if (newSubtotal > 0 && (order.discountAmount || 0) > 0) {
      if (order.discountTiers && order.discountTiers.length > 0) {
        const tiered = computeVoucherDiscount({
          subtotal: newSubtotal,
          discountType: order.discountType || 'fixed',
          discountValue: order.discountValue || 0,
          discountTiers: order.discountTiers,
        });
        newDiscountAmount = tiered.valid ? tiered.discountAmount : 0;
      } else if (order.discountType === 'percent' && order.discountValue != null) {
        newDiscountAmount = Number(((newSubtotal * order.discountValue) / 100).toFixed(2));
      } else if (order.discountType === 'fixed' && order.discountValue != null) {
        newDiscountAmount = Number(Math.min(newSubtotal, order.discountValue).toFixed(2));
      } else if (order.subtotal > 0) {
        // Fallback: preserve proportional discount when type is unknown
        const ratio = Math.min(1, (order.discountAmount || 0) / order.subtotal);
        newDiscountAmount = Number((newSubtotal * ratio).toFixed(2));
      }
    }

    const newTotal = Number((Math.max(0, newSubtotal - newDiscountAmount) + packagingFee + deliveryFee).toFixed(2));

    // Optimistically update frontend state
    setOrders(prev => prev.map(o => o.id === order.id ? {
      ...o,
      items: updatedItems,
      subtotal: newSubtotal,
      discountAmount: newDiscountAmount,
      total: newTotal
    } : o));

    setRejectItemTarget(null);
    setCancellationSubmitting(false);

    try {
      const response = await fetch(`/api/admin/orders/${order.id}/items`, {
        method: 'PUT',
        headers: adminHeaders(),
        body: JSON.stringify({
          items: updatedItems,
          subtotal: newSubtotal,
          discountAmount: newDiscountAmount,
          total: newTotal,
          adminNotes: `Item "${targetItem.name}" cancelled: ${itemReason}`
        })
      });

      if (response.status === 401) { handleUnauthorized(); return; }

      if (!response.ok) {
        const data = await response.json();
        console.error('Failed to update cancelled item on backend:', data.error);
      }
    } catch (err) {
      console.error('Error cancelling item on backend:', err);
    }
  };

  // Update Booking Status
  const handleUpdateBookingStatus = async (bookingId: string, nextStatus: Reservation['status'], sendEmail: boolean = false) => {
    try {
      const response = await fetch(`/api/bookings/${bookingId}/status`, {
        method: 'PUT',
        headers: adminHeaders(),
        body: JSON.stringify({ status: nextStatus, sendEmail })
      });
      if (response.status === 401) { handleUnauthorized(); return; }
      if (response.ok) {
        setBookings(prev => prev.map(b => b.id === bookingId ? { ...b, status: nextStatus } : b));
      }
    } catch (err) {
      console.error('Failed to update booking status', err);
    }
  };

  // Render Timing dropdown helper with structured Open, Close, and Closed controls
  const renderTimingField = (id: string, value: string, setValue: (val: string) => void, label: string) => {
    // Parse combined string
    const isClosed = !value || value.trim().toUpperCase() === 'CLOSED';
    let currentOpen = '12:00 PM';
    let currentClose = '9:00 PM';
    
    if (!isClosed) {
      const parts = value.split(' - ');
      if (parts.length === 2) {
        currentOpen = parts[0].trim();
        currentClose = parts[1].trim();
      }
    }

    const handleToggleClosed = () => {
      if (isClosed) {
        // Re-open with current defaults
        setValue(`${currentOpen} - ${currentClose}`);
      } else {
        setValue('CLOSED');
      }
    };

    const handleOpenChange = (newOpen: string) => {
      setValue(`${newOpen} - ${currentClose}`);
    };

    const handleCloseChange = (newClose: string) => {
      setValue(`${currentOpen} - ${newClose}`);
    };

    // Ensure custom/saved values are present in options lists
    const openChoices = OPEN_TIME_OPTIONS.includes(currentOpen) 
      ? OPEN_TIME_OPTIONS 
      : [currentOpen, ...OPEN_TIME_OPTIONS];
      
    const closeChoices = CLOSE_TIME_OPTIONS.includes(currentClose) 
      ? CLOSE_TIME_OPTIONS 
      : [currentClose, ...CLOSE_TIME_OPTIONS];

    return (
      <div className="border border-brand-dark/10 p-3 bg-white space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="font-mono text-[10px] text-brand-dark uppercase font-bold tracking-wider">{label}</span>
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input 
              type="checkbox"
              checked={isClosed}
              onChange={handleToggleClosed}
              className="accent-brand-accent w-3.5 h-3.5"
            />
            <span className="font-mono text-[10px] font-bold text-red-700 uppercase tracking-widest bg-red-50 px-1.5 py-0.5 border border-red-200">CLOSED</span>
          </label>
        </div>

        {!isClosed && (
          <div className="grid grid-cols-2 gap-2 animate-fade-in">
            <div className="space-y-0.5">
              <span className="block font-sans text-[9px] text-brand-muted uppercase font-bold tracking-wider">OPEN TIME</span>
              <select
                id={`${id}-open`}
                value={currentOpen}
                onChange={(e) => handleOpenChange(e.target.value)}
                className="w-full border border-brand-dark/10 p-1.5 text-xs font-mono focus:border-brand-dark outline-none bg-brand-beige/20 cursor-pointer"
              >
                {openChoices.map((opt) => (
                  <option key={opt} value={opt}>{opt}</option>
                ))}
              </select>
            </div>
            <div className="space-y-0.5">
              <span className="block font-sans text-[9px] text-brand-muted uppercase font-bold tracking-wider">CLOSE TIME</span>
              <select
                id={`${id}-close`}
                value={currentClose}
                onChange={(e) => handleCloseChange(e.target.value)}
                className="w-full border border-brand-dark/10 p-1.5 text-xs font-mono focus:border-brand-dark outline-none bg-brand-beige/20 cursor-pointer"
              >
                {closeChoices.map((opt) => (
                  <option key={opt} value={opt}>{opt}</option>
                ))}
              </select>
            </div>
          </div>
        )}
      </div>
    );
  };

  /* --- AUTHENTICATION: EMAIL OTP LOGIN SCREEN --- */
  if (authChecking) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 animate-fade-in flex flex-col items-center justify-center min-h-[70vh]">
        <div className="w-full bg-white border border-brand-dark/15 p-8 text-center space-y-6 shadow-[0_8px_30px_rgba(44,38,33,0.04)]">
          <Loader2 className="w-8 h-8 text-brand-accent animate-spin mx-auto" />
          <p className="font-mono text-xs uppercase tracking-widest text-brand-muted">Verifying Session...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 animate-fade-in flex flex-col items-center justify-center min-h-[70vh]">
        <div className="w-full bg-white border border-brand-dark/15 p-8 text-center space-y-6 shadow-[0_8px_30px_rgba(44,38,33,0.04)]">
          <div className="w-14 h-14 bg-brand-accent/5 border border-brand-accent/35 text-brand-accent flex items-center justify-center rounded-none mx-auto">
            {authStep === 'email' ? <ShieldAlert className="w-6 h-6 stroke-[1.5]" /> : <KeyRound className="w-6 h-6 stroke-[1.5]" />}
          </div>
          
          <div className="space-y-1">
            <h2 className="font-serif text-2xl font-bold text-brand-dark">Staff Portal Access</h2>
            <p className="font-mono text-xs uppercase tracking-widest text-brand-muted">
              {authStep === 'email' ? 'Enter Your Authorized Email' : 'Enter Access Code From Email'}
            </p>
          </div>

          {authError && (
            <div className="bg-red-50 border border-red-200 p-3 text-left">
              <p className="text-xs font-mono text-red-600 font-bold">
                ✕ {authError}
              </p>
            </div>
          )}

          {authMessage && (
            <div className="bg-emerald-50 border border-emerald-200 p-3 text-left">
              <p className="text-xs font-mono text-emerald-700 font-bold">
                ✓ {authMessage}
              </p>
            </div>
          )}

          {authStep === 'email' ? (
            <form onSubmit={handleRequestOtp} className="space-y-4">
              <div className="text-left space-y-1.5">
                <label className="font-mono text-[10px] text-brand-dark uppercase font-bold tracking-wider block">Admin Email Address</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-brand-muted" />
                  <input
                    type="email"
                    value={authEmail}
                    onChange={(e) => { setAuthEmail(e.target.value); setAuthError(''); }}
                    placeholder="your@email.com"
                    required
                    autoFocus
                    className="w-full border border-brand-dark/15 p-3 pl-10 text-sm font-mono focus:border-brand-dark outline-none bg-brand-beige/20 placeholder:text-brand-muted/40"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={authLoading || !authEmail.trim()}
                className="w-full bg-brand-dark text-white py-3 font-mono text-xs font-bold uppercase tracking-widest hover:bg-brand-dark/90 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {authLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Mail className="w-4 h-4" />}
                {authLoading ? 'SENDING CODE...' : 'SEND ACCESS CODE'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div className="text-left space-y-1">
                <p className="font-mono text-[10px] text-brand-muted uppercase tracking-wider">
                  Code sent to: <span className="text-brand-dark font-bold">{authEmail}</span>
                </p>
              </div>
              <div className="text-left space-y-1.5">
                <label className="font-mono text-[10px] text-brand-dark uppercase font-bold tracking-wider block">6-Digit Access Code</label>
                <div className="relative">
                  <KeyRound className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-brand-muted" />
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={authOtp}
                    onChange={(e) => { setAuthOtp(e.target.value.replace(/\D/g, '').slice(0, 6)); setAuthError(''); }}
                    placeholder="000000"
                    required
                    autoFocus
                    className="w-full border border-brand-dark/15 p-3 pl-10 text-lg font-mono tracking-[0.3em] text-center focus:border-brand-dark outline-none bg-brand-beige/20 placeholder:text-brand-muted/20"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={authLoading || authOtp.length !== 6}
                className="w-full bg-brand-accent text-white py-3 font-mono text-xs font-bold uppercase tracking-widest hover:bg-brand-accent/90 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {authLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
                {authLoading ? 'VERIFYING...' : 'VERIFY & LOGIN'}
              </button>
              <div className="flex items-center justify-between pt-1">
                <button
                  type="button"
                  onClick={() => { setAuthStep('email'); setAuthOtp(''); setAuthError(''); setAuthMessage(''); }}
                  className="font-mono text-[10px] text-brand-muted hover:text-brand-dark uppercase tracking-wider transition-colors"
                >
                  ← Change Email
                </button>
                <button
                  type="button"
                  onClick={handleRequestOtp}
                  disabled={authLoading}
                  className="font-mono text-[10px] text-brand-accent hover:text-brand-accent/80 uppercase tracking-wider font-bold transition-colors disabled:opacity-50"
                >
                  Resend Code
                </button>
              </div>
            </form>
          )}

          <div className="pt-2 border-t border-brand-dark/5">
            <p className="text-[10px] font-mono text-brand-muted/50 uppercase tracking-wider">
              Authorized email accounts only • Access code expires in 1 hour
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Filter Bookings by Search Query
  const filteredBookings = bookings.filter(b => 
    b.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    b.phone.includes(searchQuery) ||
    b.id.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="max-w-7xl mx-auto px-2.5 sm:px-6 lg:px-8 py-3 sm:py-6 space-y-4 sm:space-y-6 animate-fade-in" id="admin-console-view">
      
      {/* Console Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-brand-dark/10 pb-4 pt-1">
        <div className="space-y-1 text-left">
          <div className="flex items-center space-x-2">
            <span className="text-[10px] font-mono font-bold tracking-widest text-emerald-700 bg-emerald-50 border border-emerald-300/40 px-2 py-0.5 uppercase">
              Authenticated Admin Session
            </span>
            <button 
              onClick={playNewOrderChime}
              className="p-1 text-brand-muted hover:text-brand-dark transition-colors"
              title="Test Sound Chime"
            >
              <Volume2 className="w-3.5 h-3.5" />
            </button>
          </div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-brand-dark">
            Management &amp; Kitchen Console
          </h1>
        </div>

        {/* Global Controls Panel */}
        <div className="flex flex-wrap gap-2 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => setMuteSound(!muteSound)}
            className={`px-3 py-1.5 border font-mono text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all ${
              muteSound
                ? 'bg-amber-50 text-amber-700 border-amber-300'
                : 'bg-white hover:bg-brand-dark/5 border-brand-dark/10 text-brand-muted'
            }`}
          >
            <Volume2 className="w-3.5 h-3.5" />
            <span>{muteSound ? 'MUTED' : 'ALERTS ON'}</span>
          </button>
          <button
            type="button"
            onClick={fetchData}
            disabled={loading}
            className="bg-white border border-brand-dark/10 hover:border-brand-dark text-brand-dark px-3 py-1.5 font-mono text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 active:bg-brand-dark/5 disabled:opacity-50 transition-all rounded-none"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>{loading ? 'SYNCING...' : 'SYNC'}</span>
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="border border-red-200 hover:border-red-600 text-red-600 bg-white px-3 py-1.5 font-mono text-xs font-bold uppercase tracking-wider rounded-none text-center transition-colors"
          >
            LOGOUT
          </button>
        </div>
      </div>

      {/* Main Console Subtabs Navigation */}
      <div className="flex space-x-2 sm:space-x-4 border-b border-brand-dark/10 overflow-x-auto whitespace-nowrap scrollbar-none pb-0.5">
        <button
          onClick={() => setAdminTab('orders')}
          className={`pb-2.5 px-1 sm:px-2 font-mono text-xs font-bold uppercase tracking-wider border-b-2 flex items-center gap-1.5 transition-all shrink-0 ${
            adminTab === 'orders'
              ? 'border-brand-dark text-brand-dark'
              : 'border-transparent text-brand-muted hover:text-brand-dark'
          }`}
        >
          <ShoppingBag className="w-3.5 h-3.5" />
          <span>Active Takeaways ({orders.filter(o => o.status !== 'Completed').length})</span>
        </button>
        <button
          onClick={() => setAdminTab('bookings')}
          className={`pb-2.5 px-1 sm:px-2 font-mono text-xs font-bold uppercase tracking-wider border-b-2 flex items-center gap-1.5 transition-all shrink-0 ${
            adminTab === 'bookings'
              ? 'border-brand-dark text-brand-dark'
              : 'border-transparent text-brand-muted hover:text-brand-dark'
          }`}
        >
          <Calendar className="w-3.5 h-3.5" />
          <span>Table Bookings ({bookings.filter(b => b.status === 'Confirmed').length})</span>
        </button>
        <button
          onClick={() => setAdminTab('functions')}
          className={`pb-2.5 px-1 sm:px-2 font-mono text-xs font-bold uppercase tracking-wider border-b-2 flex items-center gap-1.5 transition-all shrink-0 ${
            adminTab === 'functions'
              ? 'border-brand-dark text-brand-dark'
              : 'border-transparent text-brand-muted hover:text-brand-dark'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Functions ({bookings.filter(b => (b.id.startsWith('FUNC') || b.diningArea.includes('Private Hall') || b.partySize >= 12) && b.status === 'Confirmed').length})</span>
        </button>
        <button
          onClick={() => setAdminTab('catalog')}
          className={`pb-2.5 px-1 sm:px-2 font-mono text-xs font-bold uppercase tracking-wider border-b-2 flex items-center gap-1.5 transition-all shrink-0 ${
            adminTab === 'catalog'
              ? 'border-brand-dark text-brand-dark'
              : 'border-transparent text-brand-muted hover:text-brand-dark'
          }`}
        >
          <ListFilter className="w-3.5 h-3.5" />
          <span>Catalog Directory</span>
        </button>
        <button
          onClick={() => setAdminTab('vouchers')}
          className={`pb-2.5 px-1 sm:px-2 font-mono text-xs font-bold uppercase tracking-wider border-b-2 flex items-center gap-1.5 transition-all shrink-0 ${
            adminTab === 'vouchers'
              ? 'border-brand-dark text-brand-dark'
              : 'border-transparent text-brand-muted hover:text-brand-dark'
          }`}
        >
          <Tag className="w-3.5 h-3.5" />
          <span>Vouchers</span>
        </button>
        <button
          onClick={() => setAdminTab('settings')}
          className={`pb-2.5 px-1 sm:px-2 font-mono text-xs font-bold uppercase tracking-wider border-b-2 flex items-center gap-1.5 transition-all shrink-0 ${
            adminTab === 'settings'
              ? 'border-brand-dark text-brand-dark'
              : 'border-transparent text-brand-muted hover:text-brand-dark'
          }`}
        >
          <Clock className="w-3.5 h-3.5" />
          <span>Notice &amp; Timings</span>
        </button>
      </div>

      {/* --- CONTENT TABS SWITCH BOARD --- */}

      {/* Helper to render kitchen modifiers (Free choices, paid add-ons, quantities) */}
      {(() => {
        return null;
      })()}

      {/* 1. TAB: ACTIVE TAKEAWAY ORDERS */}
      {adminTab === 'orders' && (
        <div className="space-y-4 sm:space-y-5 animate-fade-in" id="admin-orders-board">
          
          {/* Sub-Filter Toolbar: Active vs Cancelled vs All */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-white border border-brand-dark/10 p-2.5 sm:p-3">
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <span className="font-mono text-xs font-bold uppercase text-brand-muted flex items-center gap-1 pl-1">
                <Filter className="w-3.5 h-3.5" /> Filter:
              </span>
              <button
                type="button"
                onClick={() => setOrderViewFilter('active')}
                className={`px-2.5 py-1 font-mono text-xs font-bold uppercase tracking-wider border transition-all ${
                  orderViewFilter === 'active'
                    ? 'bg-brand-dark text-white border-brand-dark'
                    : 'bg-[#FDFBF7] text-brand-dark border-brand-dark/10 hover:border-brand-dark/30'
                }`}
              >
                Active Kitchen ({orders.filter(o => o.status !== 'Completed' && o.status !== 'Cancelled').length})
              </button>
              <button
                type="button"
                onClick={() => setOrderViewFilter('cancelled')}
                className={`px-2.5 py-1 font-mono text-xs font-bold uppercase tracking-wider border transition-all ${
                  orderViewFilter === 'cancelled'
                    ? 'bg-rose-700 text-white border-rose-700'
                    : 'bg-[#FDFBF7] text-rose-700 border-rose-200 hover:bg-rose-50'
                }`}
              >
                Cancelled ({orders.filter(o => o.status === 'Cancelled').length})
              </button>
              <button
                type="button"
                onClick={() => setOrderViewFilter('all')}
                className={`px-2.5 py-1 font-mono text-xs font-bold uppercase tracking-wider border transition-all ${
                  orderViewFilter === 'all'
                    ? 'bg-brand-dark text-white border-brand-dark'
                    : 'bg-[#FDFBF7] text-brand-dark border-brand-dark/10 hover:border-brand-dark/30'
                }`}
              >
                All ({orders.length})
              </button>
            </div>

            <div className="text-[11px] font-mono text-brand-muted sm:pr-1">
              Live sync active
            </div>
          </div>

          {/* ACTIVE 3-COLUMN KANBAN BOARD */}
          {orderViewFilter === 'active' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
              
              {/* COLUMN 1: NEW/RECEIVED */}
              <div className="bg-white border border-brand-dark/10 p-3 sm:p-4 space-y-3">
                <div className="flex justify-between items-center border-b border-brand-dark/10 pb-2.5">
                  <span className="font-mono text-xs font-bold uppercase tracking-wider text-brand-accent flex items-center gap-1.5">
                    <span className="w-2 h-2 bg-brand-accent animate-ping inline-block"></span>
                    RECEIVED (NEW)
                  </span>
                  <span className="font-mono text-xs bg-brand-accent/5 text-brand-accent font-bold px-2 py-0.5 border border-brand-accent/15">
                    {orders.filter(o => o.status === 'Received').length} Active
                  </span>
                </div>

                <div className="space-y-3 overflow-y-auto max-h-[65vh] pr-0.5">
                  {orders.filter(o => o.status === 'Received').length === 0 ? (
                    <p className="text-xs text-brand-muted font-mono italic text-center py-8">No new orders placed.</p>
                  ) : (
                    orders.filter(o => o.status === 'Received').map(order => (
                      <div key={order.id} className="p-3 sm:p-3.5 border border-brand-dark/15 hover:border-brand-dark/30 bg-[#FDFBF7]/50 space-y-2.5 relative transition-all">
                        <div className="flex justify-between items-start font-mono text-xs sm:text-sm">
                          <div>
                            <span className="font-bold text-brand-dark block">ORDER: {order.id}</span>
                            <span className="text-[11px] text-brand-muted">Placed: {new Date(order.createdAt).toLocaleTimeString()}</span>
                          </div>
                          <span className="text-brand-accent font-bold text-sm sm:text-base">&euro;{order.total.toFixed(2)}</span>
                        </div>

                        <div className="text-xs font-mono border-t border-b border-brand-dark/5 py-1.5 space-y-0.5 text-brand-muted">
                          <div>Customer: <span className="font-bold text-brand-dark">{order.customerInfo.name}</span></div>
                          <div>Contact: <span className="underline">{order.customerInfo.phone}</span></div>
                          <div>Time: <span className="font-bold text-brand-dark uppercase">{order.customerInfo.preferredTime}</span></div>
                          <div>Type: <span className="font-bold uppercase text-brand-accent">{order.serviceType}</span>{order.deliveryZone && <span className="ml-1.5 font-sans font-bold text-brand-dark bg-brand-accent/10 px-1.5 py-0.5 rounded text-[10px]">Zone: {order.deliveryZone}</span>}</div>
                          {order.customerInfo.address && (
                            <div className="pt-1 font-sans text-brand-dark border-t border-dashed border-brand-dark/5 mt-1 font-medium text-xs">
                              Deliver: {order.customerInfo.address}
                            </div>
                          )}
                        </div>

                        <div className="space-y-1">
                          <span className="font-mono text-[11px] font-bold text-brand-dark uppercase block">Items:</span>
                          <ul className="text-xs font-mono text-brand-muted space-y-1.5 list-none">
                            {order.items.map((it, i) => (
                              <li key={i} className={`space-y-0.5 pb-1 border-b border-brand-dark/5 last:border-0 ${it.cancelled ? 'opacity-50 line-through' : ''}`}>
                                <div className="flex items-start justify-between gap-2">
                                  <div className="flex-1 min-w-0">
                                    <span className={`font-bold block text-xs ${it.cancelled ? 'text-rose-700' : 'text-brand-dark'}`}>
                                      {it.quantity}x {it.name} {it.size ? `(${it.size})` : ''}
                                    </span>
                                    {it.cancelled && (
                                      <span className="inline-block text-[9px] uppercase font-bold text-rose-600 bg-rose-50 border border-rose-200 px-1 py-0.2 not-italic">
                                        Cancelled {it.cancelReason ? `— ${it.cancelReason}` : ''}
                                      </span>
                                    )}
                                    {it.notes && <span className="text-brand-accent block font-sans italic text-[11px] pl-1">&ldquo;{it.notes}&rdquo;</span>}
                                  </div>
                                  {!it.cancelled && (
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleOpenCancelItemModal(order, i);
                                      }}
                                      title="Cancel this item from order"
                                      className="text-rose-500 hover:text-rose-700 hover:bg-rose-50 p-1 border border-rose-200/60 rounded-none transition-colors shrink-0"
                                    >
                                      <X className="w-3 h-3" />
                                    </button>
                                  )}
                                </div>
                                {it.modifiers && it.modifiers.length > 0 && (
                                  <div className="space-y-0.5 bg-brand-beige/20 p-1.5 border-l-2 border-brand-accent/50 text-[10px] font-mono">
                                    {it.modifiers.map((m, mIdx) => {
                                      const qty = m.quantity || 1;
                                      const isFree = !m.price || m.price === 0;
                                      const totalModPrice = (m.price || 0) * qty;
                                      return (
                                        <div key={mIdx} className="flex items-center justify-between gap-1">
                                          <span className="flex items-center gap-1 flex-wrap">
                                            <span className={`text-[8px] px-1 py-0.2 uppercase font-bold tracking-wider ${
                                              isFree ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-900'
                                            }`}>
                                              {isFree ? 'FREE' : 'EXTRA'}
                                            </span>
                                            <span className="text-brand-dark font-medium">
                                              {m.groupTitle ? `${m.groupTitle}: ` : ''}
                                              {qty > 1 ? <strong className="text-brand-accent font-bold">{qty}x </strong> : ''}
                                              {m.optionName}
                                            </span>
                                          </span>
                                          <span className={`font-bold shrink-0 ${isFree ? 'text-emerald-700' : 'text-brand-dark'}`}>
                                            {isFree ? 'FREE' : `+€${totalModPrice.toFixed(2)}`}
                                          </span>
                                        </div>
                                      );
                                    })}
                                  </div>
                                )}
                              </li>
                            ))}
                          </ul>
                        </div>

                        {order.customerInfo.notes && (
                          <div className="p-1.5 bg-amber-50/50 border border-amber-100 text-[11px] font-sans text-amber-800 italic leading-relaxed">
                            ★ "{order.customerInfo.notes}"
                          </div>
                        )}

                        <div className="pt-1.5 border-t border-brand-dark/5 flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => handleOpenRejectOrderModal(order)}
                            className="border border-rose-300 text-rose-700 hover:bg-rose-50 px-2.5 py-1.5 font-mono text-xs font-bold uppercase tracking-wider flex items-center gap-1 rounded-none active:scale-95 transition-all"
                          >
                            <Ban className="w-3.5 h-3.5" />
                            <span>REJECT</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleUpdateOrderStatus(order.id, 'Preparing')}
                            className="bg-brand-dark text-white hover:bg-brand-accent px-3 py-1.5 font-mono text-xs font-bold uppercase tracking-wider flex items-center gap-1 rounded-none active:scale-95 transition-all"
                          >
                            <Play className="w-3 h-3 fill-current" />
                            <span>PREPARE</span>
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* COLUMN 2: IN PREPARATION */}
              <div className="bg-white border border-brand-dark/10 p-3 sm:p-4 space-y-3">
                <div className="flex justify-between items-center border-b border-brand-dark/10 pb-2.5">
                  <span className="font-mono text-xs font-bold uppercase tracking-wider text-brand-dark flex items-center gap-1.5">
                    <span className="w-2 h-2 bg-amber-500 inline-block"></span>
                    PREPARING (COOKING)
                  </span>
                  <span className="font-mono text-xs bg-brand-dark/5 text-brand-dark font-bold px-2 py-0.5 border border-brand-dark/10">
                    {orders.filter(o => o.status === 'Preparing').length} Active
                  </span>
                </div>

                <div className="space-y-3 overflow-y-auto max-h-[65vh] pr-0.5">
                  {orders.filter(o => o.status === 'Preparing').length === 0 ? (
                    <p className="text-xs text-brand-muted font-mono italic text-center py-8">No orders actively cooking.</p>
                  ) : (
                    orders.filter(o => o.status === 'Preparing').map(order => (
                      <div key={order.id} className="p-3 sm:p-3.5 border border-brand-dark/15 hover:border-brand-dark/30 bg-[#FDFBF7]/50 space-y-2.5 relative transition-all">
                        <div className="flex justify-between items-start font-mono text-xs sm:text-sm">
                          <div>
                            <span className="font-bold text-brand-dark block">ORDER: {order.id}</span>
                            <span className="text-[11px] text-brand-muted">Placed: {new Date(order.createdAt).toLocaleTimeString()}</span>
                          </div>
                          <span className="text-brand-dark font-bold text-sm sm:text-base">&euro;{order.total.toFixed(2)}</span>
                        </div>

                        <div className="text-xs font-mono border-t border-b border-brand-dark/5 py-1.5 space-y-0.5 text-brand-muted">
                          <div>Customer: <span className="font-bold text-brand-dark">{order.customerInfo.name}</span></div>
                          <div>Contact: <span className="underline">{order.customerInfo.phone}</span></div>
                          <div>Time: <span className="font-bold text-brand-dark uppercase">{order.customerInfo.preferredTime}</span></div>
                          <div>Type: <span className="font-bold uppercase text-brand-accent">{order.serviceType}</span>{order.deliveryZone && <span className="ml-1.5 font-sans font-bold text-brand-dark bg-brand-accent/10 px-1.5 py-0.5 rounded text-[10px]">Zone: {order.deliveryZone}</span>}</div>
                          {order.customerInfo.address && (
                            <div className="pt-1 font-sans text-brand-dark border-t border-dashed border-brand-dark/5 mt-1 font-medium text-xs">
                              Deliver: {order.customerInfo.address}
                            </div>
                          )}
                        </div>

                        <div className="space-y-1">
                          <span className="font-mono text-[11px] font-bold text-brand-dark uppercase block">Items:</span>
                          <ul className="text-xs font-mono text-brand-muted space-y-1.5 list-none">
                            {order.items.map((it, i) => (
                              <li key={i} className={`space-y-0.5 pb-1 border-b border-brand-dark/5 last:border-0 ${it.cancelled ? 'opacity-50 line-through' : ''}`}>
                                <div className="flex items-start justify-between gap-2">
                                  <div className="flex-1 min-w-0">
                                    <span className={`font-bold block text-xs ${it.cancelled ? 'text-rose-700' : 'text-brand-dark'}`}>
                                      {it.quantity}x {it.name} {it.size ? `(${it.size})` : ''}
                                    </span>
                                    {it.cancelled && (
                                      <span className="inline-block text-[9px] uppercase font-bold text-rose-600 bg-rose-50 border border-rose-200 px-1 py-0.2 not-italic">
                                        Cancelled {it.cancelReason ? `— ${it.cancelReason}` : ''}
                                      </span>
                                    )}
                                    {it.notes && <span className="text-brand-accent block font-sans italic text-[11px] pl-1">&ldquo;{it.notes}&rdquo;</span>}
                                  </div>
                                  {!it.cancelled && (
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleOpenCancelItemModal(order, i);
                                      }}
                                      title="Cancel this item from order"
                                      className="text-rose-500 hover:text-rose-700 hover:bg-rose-50 p-1 border border-rose-200/60 rounded-none transition-colors shrink-0"
                                    >
                                      <X className="w-3 h-3" />
                                    </button>
                                  )}
                                </div>
                                {it.modifiers && it.modifiers.length > 0 && (
                                  <div className="space-y-0.5 bg-brand-beige/20 p-1.5 border-l-2 border-brand-accent/50 text-[10px] font-mono">
                                    {it.modifiers.map((m, mIdx) => {
                                      const qty = m.quantity || 1;
                                      const isFree = !m.price || m.price === 0;
                                      const totalModPrice = (m.price || 0) * qty;
                                      return (
                                        <div key={mIdx} className="flex items-center justify-between gap-1">
                                          <span className="flex items-center gap-1 flex-wrap">
                                            <span className={`text-[8px] px-1 py-0.2 uppercase font-bold tracking-wider ${
                                              isFree ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-900'
                                            }`}>
                                              {isFree ? 'FREE' : 'EXTRA'}
                                            </span>
                                            <span className="text-brand-dark font-medium">
                                              {m.groupTitle ? `${m.groupTitle}: ` : ''}
                                              {qty > 1 ? <strong className="text-brand-accent font-bold">{qty}x </strong> : ''}
                                              {m.optionName}
                                            </span>
                                          </span>
                                          <span className={`font-bold shrink-0 ${isFree ? 'text-emerald-700' : 'text-brand-dark'}`}>
                                            {isFree ? 'FREE' : `+€${totalModPrice.toFixed(2)}`}
                                          </span>
                                        </div>
                                      );
                                    })}
                                  </div>
                                )}
                              </li>
                            ))}
                          </ul>
                        </div>

                        {order.customerInfo.notes && (
                          <div className="p-1.5 bg-amber-50/50 border border-amber-100 text-[11px] font-sans text-amber-800 italic leading-relaxed">
                            ★ "{order.customerInfo.notes}"
                          </div>
                        )}

                        <div className="pt-1.5 border-t border-brand-dark/5 flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => handleOpenRejectOrderModal(order)}
                            className="border border-rose-300 text-rose-700 hover:bg-rose-50 px-2.5 py-1.5 font-mono text-[11px] font-bold uppercase tracking-wider rounded-none active:scale-95 transition-all"
                          >
                            CANCEL
                          </button>
                          <button
                            type="button"
                            onClick={() => handleUpdateOrderStatus(order.id, 'Ready for Collection')}
                            className="bg-emerald-700 text-white hover:bg-emerald-800 px-3 py-1.5 font-mono text-xs font-bold uppercase tracking-wider flex items-center gap-1 rounded-none active:scale-95 transition-all"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>READY</span>
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* COLUMN 3: READY / DELIVERING */}
              <div className="bg-white border border-brand-dark/10 p-3 sm:p-4 space-y-3">
                <div className="flex justify-between items-center border-b border-brand-dark/10 pb-2.5">
                  <span className="font-mono text-xs font-bold uppercase tracking-wider text-emerald-700 flex items-center gap-1.5">
                    <span className="w-2 h-2 bg-emerald-500 inline-block"></span>
                    READY FOR DISPATCH
                  </span>
                  <span className="font-mono text-xs bg-emerald-50 text-emerald-700 font-bold px-2 py-0.5 border border-emerald-200">
                    {orders.filter(o => o.status === 'Ready for Collection' || o.status === 'Out for Delivery').length} Active
                  </span>
                </div>

                <div className="space-y-3 overflow-y-auto max-h-[65vh] pr-0.5">
                  {orders.filter(o => o.status === 'Ready for Collection' || o.status === 'Out for Delivery').length === 0 ? (
                    <p className="text-xs text-brand-muted font-mono italic text-center py-8">No orders waiting on dispatch.</p>
                  ) : (
                    orders.filter(o => o.status === 'Ready for Collection' || o.status === 'Out for Delivery').map(order => (
                      <div key={order.id} className="p-3 sm:p-3.5 border border-emerald-600/20 hover:border-emerald-600/40 bg-emerald-50/5 space-y-2.5 relative transition-all">
                        <div className="flex justify-between items-start font-mono text-xs sm:text-sm">
                          <div>
                            <span className="font-bold text-brand-dark block">ORDER: {order.id}</span>
                            <span className="text-[11px] text-brand-muted">Placed: {new Date(order.createdAt).toLocaleTimeString()}</span>
                          </div>
                          <span className="text-emerald-800 font-bold text-sm sm:text-base">&euro;{order.total.toFixed(2)}</span>
                        </div>

                        <div className="text-xs font-mono border-t border-b border-brand-dark/5 py-1.5 space-y-0.5 text-brand-muted">
                          <div>Customer: <span className="font-bold text-brand-dark">{order.customerInfo.name}</span></div>
                          <div>Contact: <span className="underline">{order.customerInfo.phone}</span></div>
                          <div>Time: <span className="font-bold text-brand-dark uppercase">{order.customerInfo.preferredTime}</span></div>
                          <div>Type: <span className="font-bold uppercase text-brand-accent">{order.serviceType}</span>{order.deliveryZone && <span className="ml-1.5 font-sans font-bold text-brand-dark bg-brand-accent/10 px-1.5 py-0.5 rounded text-[10px]">Zone: {order.deliveryZone}</span>}</div>
                          {order.customerInfo.address && (
                            <div className="pt-1 font-sans text-brand-dark border-t border-dashed border-brand-dark/5 mt-1 font-medium text-xs">
                              Deliver: {order.customerInfo.address}
                            </div>
                          )}
                        </div>

                        <div className="space-y-1">
                          <span className="font-mono text-[11px] font-bold text-brand-dark uppercase block">Items:</span>
                          <ul className="text-xs font-mono text-brand-muted space-y-1.5 list-none">
                            {order.items.map((it, i) => (
                              <li key={i} className={`space-y-0.5 pb-1 border-b border-brand-dark/5 last:border-0 ${it.cancelled ? 'opacity-50 line-through' : ''}`}>
                                <div className="flex items-start justify-between gap-2">
                                  <div className="flex-1 min-w-0">
                                    <span className={`font-bold block text-xs ${it.cancelled ? 'text-rose-700' : 'text-brand-dark'}`}>
                                      {it.quantity}x {it.name} {it.size ? `(${it.size})` : ''}
                                    </span>
                                    {it.cancelled && (
                                      <span className="inline-block text-[9px] uppercase font-bold text-rose-600 bg-rose-50 border border-rose-200 px-1 py-0.2 not-italic">
                                        Cancelled {it.cancelReason ? `— ${it.cancelReason}` : ''}
                                      </span>
                                    )}
                                    {it.notes && <span className="text-brand-accent block font-sans italic text-[11px] pl-1">&ldquo;{it.notes}&rdquo;</span>}
                                  </div>
                                  {!it.cancelled && (
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleOpenCancelItemModal(order, i);
                                      }}
                                      title="Cancel this item from order"
                                      className="text-rose-500 hover:text-rose-700 hover:bg-rose-50 p-1 border border-rose-200/60 rounded-none transition-colors shrink-0"
                                    >
                                      <X className="w-3 h-3" />
                                    </button>
                                  )}
                                </div>
                                {it.modifiers && it.modifiers.length > 0 && (
                                  <div className="space-y-0.5 bg-brand-beige/20 p-1.5 border-l-2 border-brand-accent/50 text-[10px] font-mono">
                                    {it.modifiers.map((m, mIdx) => {
                                      const qty = m.quantity || 1;
                                      const isFree = !m.price || m.price === 0;
                                      const totalModPrice = (m.price || 0) * qty;
                                      return (
                                        <div key={mIdx} className="flex items-center justify-between gap-1">
                                          <span className="flex items-center gap-1 flex-wrap">
                                            <span className={`text-[8px] px-1 py-0.2 uppercase font-bold tracking-wider ${
                                              isFree ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-900'
                                            }`}>
                                              {isFree ? 'FREE' : 'EXTRA'}
                                            </span>
                                            <span className="text-brand-dark font-medium">
                                              {m.groupTitle ? `${m.groupTitle}: ` : ''}
                                              {qty > 1 ? <strong className="text-brand-accent font-bold">{qty}x </strong> : ''}
                                              {m.optionName}
                                            </span>
                                          </span>
                                          <span className={`font-bold shrink-0 ${isFree ? 'text-emerald-700' : 'text-brand-dark'}`}>
                                            {isFree ? 'FREE' : `+€${totalModPrice.toFixed(2)}`}
                                          </span>
                                        </div>
                                      );
                                    })}
                                  </div>
                                )}
                              </li>
                            ))}
                          </ul>
                        </div>

                        <div className="pt-1.5 border-t border-brand-dark/5 flex flex-wrap gap-1.5 justify-end">
                          {order.serviceType === 'delivery' && order.status === 'Ready for Collection' && (
                            <button
                              type="button"
                              onClick={() => handleUpdateOrderStatus(order.id, 'Out for Delivery')}
                              className="bg-brand-dark text-white hover:bg-brand-accent px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider rounded-none active:scale-95 transition-all"
                            >
                              DISPATCH
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleUpdateOrderStatus(order.id, 'Completed')}
                            className="bg-emerald-700 text-white hover:bg-emerald-800 px-3 py-1 font-mono text-xs font-bold uppercase tracking-wider flex items-center gap-1 rounded-none active:scale-95 transition-all"
                          >
                            <Check className="w-3 h-3" />
                            <span>COMPLETE</span>
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

            </div>
          )}

          {/* CANCELLED ORDERS VIEW */}
          {orderViewFilter === 'cancelled' && (() => {
            const isWithinDate = (dateString?: string) => {
              if (historyDateFilter === 'all' || !dateString) return true;
              const itemDate = new Date(dateString);
              const now = new Date();
              if (historyDateFilter === 'today') {
                return itemDate.getFullYear() === now.getFullYear() &&
                  itemDate.getMonth() === now.getMonth() &&
                  itemDate.getDate() === now.getDate();
              }
              if (historyDateFilter === 'last7days') {
                const sevenDaysAgo = new Date();
                sevenDaysAgo.setDate(now.getDate() - 7);
                sevenDaysAgo.setHours(0, 0, 0, 0);
                return itemDate >= sevenDaysAgo;
              }
              if (historyDateFilter === 'month') {
                return itemDate.getFullYear() === now.getFullYear() &&
                  itemDate.getMonth() === now.getMonth();
              }
              return true;
            };

            const filteredCancelledOrders = orders
              .filter(o => o.status === 'Cancelled')
              .filter(o => isWithinDate(o.createdAt))
              .filter(o => {
                if (!historySearchQuery.trim()) return true;
                const q = historySearchQuery.toLowerCase().trim();
                return (
                  o.id.toLowerCase().includes(q) ||
                  o.customerInfo.name.toLowerCase().includes(q) ||
                  o.customerInfo.phone.toLowerCase().includes(q) ||
                  (o.cancellationReason && o.cancellationReason.toLowerCase().includes(q))
                );
              });

            return (
              <div className="bg-white border border-brand-dark/10 p-3 sm:p-5 space-y-4">
                
                {/* Header & Date Range Filter Toolbar */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-brand-dark/10 pb-3">
                  <div className="space-y-0.5">
                    <span className="font-mono text-xs sm:text-sm font-bold uppercase tracking-wider text-rose-800 flex items-center gap-1.5">
                      <Ban className="w-4 h-4 text-rose-700 shrink-0" />
                      Cancelled Orders Audit Log
                    </span>
                    <p className="text-[11px] font-mono text-brand-muted">
                      Showing: <strong className="text-brand-dark uppercase">{historyDateFilter === 'last7days' ? 'Last 7 Days' : historyDateFilter === 'today' ? 'Today' : historyDateFilter === 'month' ? 'This Month' : 'All Time'}</strong> ({filteredCancelledOrders.length} orders found)
                    </p>
                  </div>

                  {/* Date Range Chips */}
                  <div className="flex flex-wrap items-center gap-1 bg-[#FDFBF7] p-1 border border-brand-dark/10">
                    <button
                      type="button"
                      onClick={() => setHistoryDateFilter('today')}
                      className={`px-2.5 py-1 font-mono text-[11px] font-bold uppercase tracking-wider transition-all ${
                        historyDateFilter === 'today'
                          ? 'bg-rose-700 text-white shadow-sm'
                          : 'text-brand-dark hover:bg-white'
                      }`}
                    >
                      Today
                    </button>
                    <button
                      type="button"
                      onClick={() => setHistoryDateFilter('last7days')}
                      className={`px-2.5 py-1 font-mono text-[11px] font-bold uppercase tracking-wider transition-all ${
                        historyDateFilter === 'last7days'
                          ? 'bg-rose-700 text-white shadow-sm'
                          : 'text-brand-dark hover:bg-white'
                      }`}
                    >
                      Last 7 Days
                    </button>
                    <button
                      type="button"
                      onClick={() => setHistoryDateFilter('month')}
                      className={`px-2.5 py-1 font-mono text-[11px] font-bold uppercase tracking-wider transition-all ${
                        historyDateFilter === 'month'
                          ? 'bg-rose-700 text-white shadow-sm'
                          : 'text-brand-dark hover:bg-white'
                      }`}
                    >
                      This Month
                    </button>
                    <button
                      type="button"
                      onClick={() => setHistoryDateFilter('all')}
                      className={`px-2.5 py-1 font-mono text-[11px] font-bold uppercase tracking-wider transition-all ${
                        historyDateFilter === 'all'
                          ? 'bg-rose-700 text-white shadow-sm'
                          : 'text-brand-dark hover:bg-white'
                      }`}
                    >
                      All
                    </button>
                  </div>
                </div>

                {/* Search & Filter Bar */}
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <Search className="w-3.5 h-3.5 text-brand-muted absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Search cancelled orders by ID, customer name, phone, or reason..."
                      value={historySearchQuery}
                      onChange={(e) => setHistorySearchQuery(e.target.value)}
                      className="w-full pl-8 pr-3 py-1.5 border border-brand-dark/15 text-xs font-mono focus:border-rose-600 outline-none bg-brand-beige/5"
                    />
                  </div>
                  {historySearchQuery && (
                    <button
                      type="button"
                      onClick={() => setHistorySearchQuery('')}
                      className="px-2.5 py-1.5 border border-brand-dark/15 font-mono text-xs text-brand-dark hover:bg-brand-dark/5 shrink-0"
                    >
                      Clear
                    </button>
                  )}
                </div>

                {filteredCancelledOrders.length === 0 ? (
                  <div className="text-center py-10 sm:py-14 border border-dashed border-brand-dark/15 space-y-1.5 bg-[#FDFBF7]/50 p-4">
                    <CheckCircle2 className="w-7 h-7 mx-auto text-emerald-600" />
                    <p className="font-serif text-sm font-bold text-brand-dark">No cancelled orders in this timeframe.</p>
                    <p className="font-mono text-[11px] text-brand-muted">
                      {historyDateFilter === 'last7days' ? 'No cancellations occurred in the last 7 days.' : 'Try changing your date filter or search criteria above.'}
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-4">
                    {filteredCancelledOrders.map(order => (
                      <div key={order.id} className="p-3 sm:p-3.5 border border-rose-300 bg-rose-50/20 space-y-2.5 shadow-sm">
                        <div className="flex justify-between items-start font-mono text-xs gap-2">
                          <div className="min-w-0">
                            <span className="font-bold text-brand-dark block truncate">ORDER: {order.id}</span>
                            <span className="text-[10px] text-brand-muted">{new Date(order.createdAt).toLocaleString()}</span>
                          </div>
                          <span className="font-mono text-[10px] font-bold uppercase px-1.5 py-0.5 bg-rose-100 text-rose-800 border border-rose-300 shrink-0">
                            Cancelled
                          </span>
                        </div>

                        {/* Reason Description Card */}
                        <div className="p-2 bg-rose-50 border-l-2 border-rose-600 text-xs font-sans text-rose-900 space-y-0.5">
                          <span className="font-mono font-bold text-[9px] uppercase tracking-wider text-rose-800 block">
                            Reason for Cancellation:
                          </span>
                          <p className="leading-relaxed text-[11px] font-medium">
                            {order.cancellationReason || 'No specific cancellation description recorded.'}
                          </p>
                        </div>

                        <div className="text-[11px] font-mono border-t border-b border-brand-dark/5 py-1.5 space-y-0.5 text-brand-muted">
                          <div>Customer: <span className="font-bold text-brand-dark">{order.customerInfo.name}</span></div>
                          <div>Contact: <span className="underline">{order.customerInfo.phone}</span></div>
                          <div>Time: <span className="font-bold text-brand-dark uppercase">{order.customerInfo.preferredTime}</span></div>
                          <div>Fulfillment: <span className="font-bold uppercase text-brand-accent">{order.serviceType}</span>{order.deliveryZone && <span className="ml-1 font-sans font-bold text-brand-dark bg-brand-accent/10 px-1 py-0.5 text-[9px]">Zone: {order.deliveryZone}</span>}</div>
                          {order.customerInfo.address && (
                            <div className="pt-0.5 font-sans text-brand-dark text-xs">Address: {order.customerInfo.address}</div>
                          )}
                        </div>

                        <div className="space-y-1 text-xs font-mono text-brand-muted">
                          <span className="font-bold text-brand-dark text-[11px] block">Items:</span>
                          <ul className="space-y-1.5 list-none max-h-36 overflow-y-auto pr-1">
                            {order.items.map((it, idx) => (
                              <li key={idx} className="space-y-0.5 pb-1 border-b border-brand-dark/5 last:border-0">
                                <div className="flex justify-between items-start gap-1 text-[11px]">
                                  <span className="font-bold text-brand-dark truncate">{it.quantity}x {it.name} {it.size ? `(${it.size})` : ''}</span>
                                </div>
                                {it.modifiers && it.modifiers.length > 0 && (
                                  <div className="space-y-0.5 bg-brand-beige/20 p-1.5 border-l-2 border-brand-accent/50 text-[10px] font-mono">
                                    {it.modifiers.map((m, mIdx) => {
                                      const qty = m.quantity || 1;
                                      const isFree = !m.price || m.price === 0;
                                      const totalModPrice = (m.price || 0) * qty;
                                      return (
                                        <div key={mIdx} className="flex items-center justify-between gap-1">
                                          <span className="flex items-center gap-1 flex-wrap">
                                            <span className={`text-[8px] px-1 py-0.2 uppercase font-bold tracking-wider ${
                                              isFree ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-900'
                                            }`}>
                                              {isFree ? 'FREE' : 'EXTRA'}
                                            </span>
                                            <span className="text-brand-dark font-medium">
                                              {m.groupTitle ? `${m.groupTitle}: ` : ''}
                                              {qty > 1 ? <strong className="text-brand-accent font-bold">{qty}x </strong> : ''}
                                              {m.optionName}
                                            </span>
                                          </span>
                                          <span className={`font-bold shrink-0 text-[10px] ${isFree ? 'text-emerald-700' : 'text-brand-dark'}`}>
                                            {isFree ? 'FREE' : `+€${totalModPrice.toFixed(2)}`}
                                          </span>
                                        </div>
                                      );
                                    })}
                                  </div>
                                )}
                              </li>
                            ))}
                          </ul>
                        </div>

                        <div className="pt-1.5 border-t border-brand-dark/5 flex justify-between font-mono text-xs font-bold text-brand-dark">
                          <span>Original Total:</span>
                          <span className="line-through text-brand-muted">€{order.total.toFixed(2)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })()}

          {/* COMPLETE ORDERS HISTORY VIEW */}
          {orderViewFilter === 'all' && (() => {
            const isWithinDate = (dateString?: string) => {
              if (historyDateFilter === 'all' || !dateString) return true;
              const itemDate = new Date(dateString);
              const now = new Date();
              if (historyDateFilter === 'today') {
                return itemDate.getFullYear() === now.getFullYear() &&
                  itemDate.getMonth() === now.getMonth() &&
                  itemDate.getDate() === now.getDate();
              }
              if (historyDateFilter === 'last7days') {
                const sevenDaysAgo = new Date();
                sevenDaysAgo.setDate(now.getDate() - 7);
                sevenDaysAgo.setHours(0, 0, 0, 0);
                return itemDate >= sevenDaysAgo;
              }
              if (historyDateFilter === 'month') {
                return itemDate.getFullYear() === now.getFullYear() &&
                  itemDate.getMonth() === now.getMonth();
              }
              return true;
            };

            const filteredOrders = orders
              .filter(o => isWithinDate(o.createdAt))
              .filter(o => {
                if (historyStatusFilter === 'all') return true;
                if (historyStatusFilter === 'Active') return o.status !== 'Completed' && o.status !== 'Cancelled';
                return o.status === historyStatusFilter;
              })
              .filter(o => {
                if (!historySearchQuery.trim()) return true;
                const q = historySearchQuery.toLowerCase().trim();
                return (
                  o.id.toLowerCase().includes(q) ||
                  o.customerInfo.name.toLowerCase().includes(q) ||
                  o.customerInfo.phone.toLowerCase().includes(q) ||
                  (o.customerInfo.address && o.customerInfo.address.toLowerCase().includes(q)) ||
                  o.items.some(it => it.name.toLowerCase().includes(q))
                );
              });

            // Calculate Period Metrics
            const totalOrdersInRange = filteredOrders.length;
            const completedCount = filteredOrders.filter(o => o.status === 'Completed').length;
            const cancelledCount = filteredOrders.filter(o => o.status === 'Cancelled').length;
            const activeCount = filteredOrders.filter(o => o.status !== 'Completed' && o.status !== 'Cancelled').length;
            const totalRevenue = filteredOrders
              .filter(o => o.status !== 'Cancelled')
              .reduce((sum, o) => sum + (o.total || 0), 0);

            return (
              <div className="bg-white border border-brand-dark/10 p-3 sm:p-5 space-y-4">
                
                {/* Header & Date Range Toolbar */}
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-brand-dark/10 pb-3">
                  <div className="space-y-0.5">
                    <span className="font-mono text-xs sm:text-sm font-bold uppercase tracking-wider text-brand-dark flex items-center gap-1.5">
                      <Clock className="w-4 h-4 text-brand-accent shrink-0" />
                      Complete Orders History
                    </span>
                    <p className="text-[11px] font-mono text-brand-muted">
                      Filtered: <strong className="text-brand-dark uppercase">{historyDateFilter === 'last7days' ? 'Last 7 Days' : historyDateFilter === 'today' ? 'Today' : historyDateFilter === 'month' ? 'This Month' : 'All Time'}</strong> &bull; Showing {filteredOrders.length} of {orders.length} total
                    </p>
                  </div>

                  {/* Date Filter Buttons */}
                  <div className="flex flex-wrap items-center gap-1 bg-[#FDFBF7] p-1 border border-brand-dark/10">
                    <button
                      type="button"
                      onClick={() => setHistoryDateFilter('today')}
                      className={`px-2.5 py-1 font-mono text-[11px] font-bold uppercase tracking-wider transition-all ${
                        historyDateFilter === 'today'
                          ? 'bg-brand-dark text-white shadow-sm'
                          : 'text-brand-dark hover:bg-white'
                      }`}
                    >
                      Today
                    </button>
                    <button
                      type="button"
                      onClick={() => setHistoryDateFilter('last7days')}
                      className={`px-2.5 py-1 font-mono text-[11px] font-bold uppercase tracking-wider transition-all ${
                        historyDateFilter === 'last7days'
                          ? 'bg-brand-dark text-white shadow-sm'
                          : 'text-brand-dark hover:bg-white'
                      }`}
                    >
                      Last 7 Days
                    </button>
                    <button
                      type="button"
                      onClick={() => setHistoryDateFilter('month')}
                      className={`px-2.5 py-1 font-mono text-[11px] font-bold uppercase tracking-wider transition-all ${
                        historyDateFilter === 'month'
                          ? 'bg-brand-dark text-white shadow-sm'
                          : 'text-brand-dark hover:bg-white'
                      }`}
                    >
                      This Month
                    </button>
                    <button
                      type="button"
                      onClick={() => setHistoryDateFilter('all')}
                      className={`px-2.5 py-1 font-mono text-[11px] font-bold uppercase tracking-wider transition-all ${
                        historyDateFilter === 'all'
                          ? 'bg-brand-dark text-white shadow-sm'
                          : 'text-brand-dark hover:bg-white'
                      }`}
                    >
                      All History
                    </button>
                  </div>
                </div>

                {/* Period KPI Summary Cards */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3 bg-[#FDFBF7] p-3 border border-brand-dark/10">
                  <div className="space-y-0.5">
                    <span className="font-mono text-[10px] text-brand-muted uppercase font-semibold">Total Orders</span>
                    <p className="font-mono text-base sm:text-lg font-bold text-brand-dark">{totalOrdersInRange}</p>
                  </div>
                  <div className="space-y-0.5">
                    <span className="font-mono text-[10px] text-brand-muted uppercase font-semibold">Total Sales</span>
                    <p className="font-mono text-base sm:text-lg font-bold text-emerald-800">€{totalRevenue.toFixed(2)}</p>
                  </div>
                  <div className="space-y-0.5">
                    <span className="font-mono text-[10px] text-brand-muted uppercase font-semibold">Completed</span>
                    <p className="font-mono text-base sm:text-lg font-bold text-emerald-700">{completedCount}</p>
                  </div>
                  <div className="space-y-0.5">
                    <span className="font-mono text-[10px] text-brand-muted uppercase font-semibold">Cancelled</span>
                    <p className="font-mono text-base sm:text-lg font-bold text-rose-700">{cancelledCount}</p>
                  </div>
                </div>

                {/* Status & Search Sub-bar */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                  <div className="relative flex-1">
                    <Search className="w-3.5 h-3.5 text-brand-muted absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Search orders by ID, name, phone, address..."
                      value={historySearchQuery}
                      onChange={(e) => setHistorySearchQuery(e.target.value)}
                      className="w-full pl-8 pr-3 py-1.5 border border-brand-dark/15 text-xs font-mono focus:border-brand-accent outline-none bg-brand-beige/5"
                    />
                  </div>

                  <div className="flex items-center gap-1 overflow-x-auto pb-0.5 shrink-0">
                    <span className="font-mono text-[10px] text-brand-muted uppercase font-bold pr-0.5">Status:</span>
                    {(['all', 'Completed', 'Cancelled', 'Active'] as const).map(statusTab => (
                      <button
                        key={statusTab}
                        type="button"
                        onClick={() => setHistoryStatusFilter(statusTab)}
                        className={`px-2 py-1 font-mono text-[11px] font-bold uppercase border transition-all ${
                          historyStatusFilter === statusTab
                            ? 'bg-brand-dark text-white border-brand-dark'
                            : 'bg-white text-brand-dark border-brand-dark/15 hover:bg-brand-dark/5'
                        }`}
                      >
                        {statusTab === 'all' ? 'All' : statusTab}
                      </button>
                    ))}
                    {historySearchQuery && (
                      <button
                        type="button"
                        onClick={() => setHistorySearchQuery('')}
                        className="px-2 py-1 font-mono text-[11px] text-brand-muted hover:text-brand-dark underline shrink-0"
                      >
                        Reset
                      </button>
                    )}
                  </div>
                </div>

                {/* Orders Grid */}
                {filteredOrders.length === 0 ? (
                  <div className="text-center py-10 sm:py-14 border border-dashed border-brand-dark/15 space-y-1.5 bg-[#FDFBF7]/50 p-4">
                    <Clock className="w-7 h-7 mx-auto text-brand-muted/50" />
                    <p className="font-serif text-sm font-bold text-brand-dark">No orders found matching the filter.</p>
                    <p className="font-mono text-[11px] text-brand-muted">
                      {historyDateFilter === 'last7days' ? 'No orders recorded in the last 7 days.' : 'Try changing your date filter or search query above.'}
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-4">
                    {filteredOrders.map(order => (
                      <div key={order.id} className="p-3 sm:p-3.5 border border-brand-dark/15 bg-white space-y-2.5 relative hover:border-brand-dark/30 transition-all shadow-sm">
                        <div className="flex justify-between items-start font-mono text-xs gap-2">
                          <div className="min-w-0">
                            <span className="font-bold text-brand-dark block truncate">ORDER: {order.id}</span>
                            <span className="text-[10px] text-brand-muted">{new Date(order.createdAt).toLocaleString()}</span>
                          </div>
                          <span className={`font-mono text-[10px] font-bold uppercase px-1.5 py-0.5 border shrink-0 ${
                            order.status === 'Cancelled'
                              ? 'bg-rose-50 text-rose-800 border-rose-200'
                              : order.status === 'Completed'
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : order.status === 'Ready for Collection' || order.status === 'Out for Delivery'
                              ? 'bg-blue-50 text-blue-800 border-blue-200'
                              : 'bg-amber-50 text-amber-800 border-amber-200'
                          }`}>
                            {order.status}
                          </span>
                        </div>

                        {order.cancellationReason && (
                          <div className="p-2 bg-rose-50 border-l-2 border-rose-600 text-xs font-sans text-rose-900 space-y-0.5">
                            <span className="font-mono font-bold text-[9px] uppercase tracking-wider text-rose-800 block">
                              Cancellation Reason:
                            </span>
                            <p className="text-[11px] font-medium">{order.cancellationReason}</p>
                          </div>
                        )}

                        <div className="text-[11px] font-mono border-t border-b border-brand-dark/5 py-1.5 space-y-0.5 text-brand-muted">
                          <div>Customer: <span className="font-bold text-brand-dark">{order.customerInfo.name}</span></div>
                          <div>Contact: <span className="underline">{order.customerInfo.phone}</span></div>
                          <div>Fulfillment: <span className="font-bold uppercase text-brand-accent">{order.serviceType}</span>{order.deliveryZone && <span className="ml-1 font-sans font-bold text-brand-dark bg-brand-accent/10 px-1 py-0.5 text-[9px]">Zone: {order.deliveryZone}</span>} &bull; Time: <span className="font-bold text-brand-dark uppercase">{order.customerInfo.preferredTime}</span></div>
                          {order.customerInfo.address && (
                            <div className="pt-0.5 font-sans text-brand-dark font-medium text-xs">Deliver to: {order.customerInfo.address}</div>
                          )}
                          {order.customerInfo.notes && (
                            <div className="font-sans italic text-amber-800 pt-0.5 text-[11px]">Note: "{order.customerInfo.notes}"</div>
                          )}
                        </div>

                        <div className="space-y-1 text-xs font-mono text-brand-muted">
                          <span className="font-bold text-brand-dark text-[11px] block">Items:</span>
                          <ul className="space-y-1 list-none max-h-36 overflow-y-auto pr-1">
                            {order.items.map((it, idx) => (
                              <li key={idx} className={`space-y-0.5 pb-1 border-b border-brand-dark/5 last:border-0 ${it.cancelled ? 'line-through text-rose-700 opacity-60' : ''}`}>
                                <div className="flex justify-between items-start gap-1 text-[11px]">
                                  <span className="truncate pr-1 font-bold text-brand-dark">{it.quantity}x {it.name} {it.size ? `(${it.size})` : ''}</span>
                                  <span className="font-bold text-brand-dark shrink-0">€{(it.price * it.quantity).toFixed(2)}</span>
                                </div>
                                {it.modifiers && it.modifiers.length > 0 && (
                                  <div className="space-y-0.5 bg-brand-beige/20 p-1.5 border-l-2 border-brand-accent/50 text-[10px] font-mono">
                                    {it.modifiers.map((m, mIdx) => {
                                      const qty = m.quantity || 1;
                                      const isFree = !m.price || m.price === 0;
                                      const totalModPrice = (m.price || 0) * qty;
                                      return (
                                        <div key={mIdx} className="flex items-center justify-between gap-1">
                                          <span className="flex items-center gap-1 flex-wrap">
                                            <span className={`text-[8px] px-1 py-0.2 uppercase font-bold tracking-wider ${
                                              isFree ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-900'
                                            }`}>
                                              {isFree ? 'FREE' : 'EXTRA'}
                                            </span>
                                            <span className="text-brand-dark font-medium">
                                              {m.groupTitle ? `${m.groupTitle}: ` : ''}
                                              {qty > 1 ? <strong className="text-brand-accent font-bold">{qty}x </strong> : ''}
                                              {m.optionName}
                                            </span>
                                          </span>
                                          <span className={`font-bold shrink-0 text-[10px] ${isFree ? 'text-emerald-700' : 'text-brand-dark'}`}>
                                            {isFree ? 'FREE' : `+€${totalModPrice.toFixed(2)}`}
                                          </span>
                                        </div>
                                      );
                                    })}
                                  </div>
                                )}
                              </li>
                            ))}
                          </ul>
                        </div>

                        <div className="pt-1.5 border-t border-brand-dark/5 flex justify-between font-mono text-xs font-bold text-brand-dark">
                          <span>Total Amount:</span>
                          <span className={order.status === 'Cancelled' ? 'line-through text-brand-muted' : 'text-brand-accent text-sm'}>
                            €{order.total.toFixed(2)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })()}

        </div>
      )}

      {/* 2. TAB: DINING RESERVATIONS PLANNER */}
      {adminTab === 'bookings' && (
        <div className="bg-white border border-brand-dark/10 p-3 sm:p-5 space-y-4 animate-fade-in" id="admin-bookings-tab">
          
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-brand-dark/10 pb-3">
            <div className="space-y-0.5">
              <h2 className="font-serif text-lg sm:text-xl font-bold text-brand-dark flex items-center">
                <Calendar className="w-4 h-4 sm:w-5 sm:h-5 mr-2 text-brand-accent shrink-0" />
                Dining Reservations Log
              </h2>
              <p className="text-[11px] font-mono text-brand-muted">
                Showing {filteredBookings.length} total active reservations
              </p>
            </div>
            
            {/* Search Input Filter */}
            <div className="relative w-full sm:w-72">
              <span className="absolute inset-y-0 left-0 pl-2.5 flex items-center text-brand-muted">
                <Search className="w-3.5 h-3.5" />
              </span>
              <input
                type="text"
                placeholder="Search by name, phone or ID..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 border border-brand-dark/15 font-mono text-xs focus:border-brand-dark focus:outline-none bg-brand-beige/5 rounded-none"
              />
            </div>
          </div>

          <div>
            {filteredBookings.length === 0 ? (
              <div className="text-center py-12 border border-dashed border-brand-dark/15 space-y-1.5 bg-[#FDFBF7]/50 p-4">
                <Calendar className="w-7 h-7 mx-auto text-brand-muted/50" />
                <p className="font-serif text-sm font-bold text-brand-dark">No matching reservations found.</p>
                <p className="font-mono text-[11px] text-brand-muted italic">
                  {searchQuery ? 'Try adjusting your search keyword.' : 'No reservations have been recorded yet.'}
                </p>
              </div>
            ) : (
              <>
                {/* Desktop View Table */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full border-collapse font-mono text-xs text-left">
                    <thead>
                      <tr className="border-b border-brand-dark/15 text-brand-muted uppercase text-[10px] tracking-wider bg-brand-beige/10">
                        <th className="py-2.5 px-3">REF ID</th>
                        <th className="py-2.5 px-3">CUSTOMER</th>
                        <th className="py-2.5 px-3">GUESTS</th>
                        <th className="py-2.5 px-3">TIMINGS</th>
                        <th className="py-2.5 px-3">ZONE</th>
                        <th className="py-2.5 px-3">SPECIAL REQUESTS</th>
                        <th className="py-2.5 px-3">STATUS</th>
                        <th className="py-2.5 px-3 text-right">ACTIONS</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-brand-dark/5">
                      {filteredBookings.map((b) => {
                        const isCancelled = b.status === 'Cancelled';
                        return (
                          <tr key={b.id} className={`hover:bg-brand-beige/20 transition-colors ${isCancelled ? 'opacity-50' : ''}`}>
                            <td className="py-3 px-3 font-bold text-brand-dark">{b.id}</td>
                            <td className="py-3 px-3 font-sans text-xs">
                              <div className="font-bold text-brand-dark font-mono">{b.name}</div>
                              <div className="text-[11px] text-brand-muted truncate max-w-[160px]">{b.email}</div>
                              <div className="text-[11px] text-brand-muted font-mono">{b.phone}</div>
                            </td>
                            <td className="py-3 px-3 font-bold text-brand-dark">{b.partySize} Pax</td>
                            <td className="py-3 px-3">
                              <div className="font-bold text-brand-dark">{b.date}</div>
                              <div className="text-brand-muted text-[11px]">{b.time}</div>
                            </td>
                            <td className="py-3 px-3">
                              <span className="bg-brand-dark/5 px-2 py-0.5 border border-brand-dark/5 font-semibold text-brand-dark text-[11px]">
                                {b.diningArea}
                              </span>
                            </td>
                            <td className="py-3 px-3 max-w-xs font-sans text-brand-muted text-[11px] leading-relaxed italic">
                              {b.specialRequests || <span className="text-brand-muted/30 font-mono">&mdash; None</span>}
                            </td>
                            <td className="py-3 px-3">
                              <span className={`px-2 py-0.5 border text-[10px] font-bold uppercase ${
                                isCancelled
                                  ? 'bg-red-50 text-red-700 border-red-200'
                                  : b.status === 'Pending'
                                  ? 'bg-amber-50 text-amber-800 border-amber-200'
                                  : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              }`}>
                                {b.status}
                              </span>
                            </td>
                            <td className="py-3 px-3 text-right">
                              <div className="flex gap-1.5 justify-end items-center">
                                {b.status === 'Pending' && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => handleUpdateBookingStatus(b.id, 'Confirmed', true)}
                                      className="bg-emerald-700 hover:bg-emerald-800 text-white px-2 py-1 font-bold uppercase rounded-none transition-all active:scale-95 border border-emerald-800 text-[10px]"
                                      title="Confirm booking and send receipt"
                                    >
                                      CONFIRM
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleUpdateBookingStatus(b.id, 'Cancelled')}
                                      className="border border-red-200 hover:border-red-600 text-red-600 px-2 py-1 font-bold uppercase rounded-none transition-all active:scale-95 text-[10px]"
                                    >
                                      CANCEL
                                    </button>
                                  </>
                                )}
                                {b.status === 'Confirmed' && (
                                  <>
                                    <span className="text-[10px] font-bold text-emerald-800 bg-emerald-50 px-1.5 py-0.5 border border-emerald-300 uppercase">
                                      ✓ CONFIRMED
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => handleUpdateBookingStatus(b.id, 'Confirmed', true)}
                                      className="border border-brand-dark/15 hover:border-brand-dark text-brand-dark px-2 py-0.5 font-bold uppercase rounded-none transition-all active:scale-95 text-[10px]"
                                      title="Resend confirmation email"
                                    >
                                      RESEND
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleUpdateBookingStatus(b.id, 'Cancelled')}
                                      className="border border-red-200 hover:border-red-600 text-red-600 px-2 py-0.5 font-bold uppercase rounded-none transition-all active:scale-95 text-[10px]"
                                    >
                                      CANCEL
                                    </button>
                                  </>
                                )}
                                {b.status === 'Cancelled' && (
                                  <button
                                    type="button"
                                    onClick={() => handleUpdateBookingStatus(b.id, 'Confirmed')}
                                    className="border border-brand-dark/15 hover:border-brand-dark text-brand-dark px-2 py-1 font-bold uppercase rounded-none transition-all active:scale-95 text-[10px]"
                                  >
                                    RESTORE
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Mobile View Cards */}
                <div className="block md:hidden space-y-3">
                  {filteredBookings.map((b) => {
                    const isCancelled = b.status === 'Cancelled';
                    return (
                      <div key={b.id} className={`p-3 border border-brand-dark/10 bg-[#FDFBF7]/40 space-y-2.5 font-mono text-xs text-left ${isCancelled ? 'opacity-50' : ''}`}>
                        <div className="flex justify-between items-center border-b border-brand-dark/5 pb-1.5">
                          <span className="font-bold text-brand-dark">{b.id}</span>
                          <span className={`px-1.5 py-0.5 border text-[9px] font-bold uppercase ${
                            isCancelled
                              ? 'bg-red-50 text-red-700 border-red-200'
                              : b.status === 'Pending'
                              ? 'bg-amber-50 text-amber-800 border-amber-200'
                              : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          }`}>
                            {b.status}
                          </span>
                        </div>
                        <div className="space-y-0.5">
                          <div className="font-sans font-bold text-brand-dark text-sm">{b.name}</div>
                          <div className="text-brand-muted text-[11px] truncate">{b.email}</div>
                          <div className="underline text-brand-muted text-[11px]">{b.phone}</div>
                        </div>
                        <div className="grid grid-cols-2 gap-1.5 text-[10px] bg-brand-dark/5 p-2">
                          <div>
                            <span className="block text-brand-muted text-[8px] uppercase">Guests</span>
                            <span className="font-bold text-brand-dark">{b.partySize} Pax</span>
                          </div>
                          <div>
                            <span className="block text-brand-muted text-[8px] uppercase">Zone</span>
                            <span className="font-bold text-brand-dark truncate block">{b.diningArea}</span>
                          </div>
                          <div className="col-span-2 border-t border-brand-dark/5 pt-1 mt-0.5">
                            <span className="block text-brand-muted text-[8px] uppercase">Timings</span>
                            <span className="font-bold text-brand-dark">{b.date} &bull; {b.time}</span>
                          </div>
                        </div>
                        {b.specialRequests && (
                          <div className="text-[11px] italic font-sans text-brand-muted leading-relaxed bg-brand-beige/30 p-2">
                            ★ "{b.specialRequests}"
                          </div>
                        )}
                        <div className="pt-1.5 border-t border-brand-dark/5 flex flex-wrap gap-1 justify-end">
                          {b.status === 'Pending' && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleUpdateBookingStatus(b.id, 'Confirmed', true)}
                                className="bg-emerald-700 text-white px-2 py-1 font-bold uppercase text-[9px] rounded-none"
                              >
                                CONFIRM &amp; EMAIL
                              </button>
                              <button
                                type="button"
                                onClick={() => handleUpdateBookingStatus(b.id, 'Cancelled')}
                                className="border border-red-200 text-red-600 px-2 py-1 font-bold uppercase text-[9px] rounded-none"
                              >
                                CANCEL
                              </button>
                            </>
                          )}
                          {b.status === 'Confirmed' && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleUpdateBookingStatus(b.id, 'Confirmed', true)}
                                className="border border-brand-dark/15 text-brand-dark px-2 py-1 font-bold uppercase text-[9px] rounded-none"
                              >
                                RESEND EMAIL
                              </button>
                              <button
                                type="button"
                                onClick={() => handleUpdateBookingStatus(b.id, 'Cancelled')}
                                className="border border-red-200 text-red-600 px-2 py-1 font-bold uppercase text-[9px] rounded-none"
                              >
                                CANCEL
                              </button>
                            </>
                          )}
                          {b.status === 'Cancelled' && (
                            <button
                              type="button"
                              onClick={() => handleUpdateBookingStatus(b.id, 'Confirmed')}
                              className="border border-brand-dark/15 text-brand-dark px-2 py-1 font-bold uppercase text-[9px] rounded-none"
                            >
                              RESTORE
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* 3. TAB: MENU, MODIFIERS & DEALS STUDIO */}
      {adminTab === 'catalog' && (
        <div className="bg-white border border-brand-dark/10 p-3 sm:p-5 space-y-4 animate-fade-in text-left" id="admin-catalog-tab">
          
          {/* Studio Header & Stats */}
          <div className="border-b border-brand-dark/10 pb-3 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
            <div>
              <h2 className="font-serif text-lg sm:text-xl font-bold text-brand-dark flex items-center gap-2">
                <CookingPot className="w-5 h-5 text-brand-accent shrink-0" />
                <span>Menu &amp; Modifiers Studio</span>
              </h2>
              <p className="font-sans text-[11px] text-brand-muted mt-0.5">
                Real-time control over categories, dishes, modifiers, dips, cold drinks, and combo packages.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={fetchMenuCatalog}
                disabled={catalogLoading}
                className="border border-brand-dark/15 hover:border-brand-dark text-brand-dark px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5 rounded-none transition-all active:scale-95"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${catalogLoading ? 'animate-spin' : ''}`} />
                <span>SYNC LIVE</span>
              </button>
            </div>
          </div>

          {/* Sub-Tabs: Dishes | Categories | Modifiers & Dips | Deals */}
          <div className="flex space-x-1 border-b border-brand-dark/10 pb-1.5 overflow-x-auto whitespace-nowrap scrollbar-none">
            <button
              type="button"
              onClick={() => setCatalogSubTab('dishes')}
              className={`px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5 rounded-none transition-all ${
                catalogSubTab === 'dishes'
                  ? 'bg-brand-dark text-white shadow-sm'
                  : 'bg-brand-dark/5 text-brand-muted hover:text-brand-dark hover:bg-brand-dark/10'
              }`}
            >
              <UtensilsCrossed className="w-3.5 h-3.5" />
              <span>Dishes ({catalogProducts.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setCatalogSubTab('categories')}
              className={`px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5 rounded-none transition-all ${
                catalogSubTab === 'categories'
                  ? 'bg-brand-dark text-white shadow-sm'
                  : 'bg-brand-dark/5 text-brand-muted hover:text-brand-dark hover:bg-brand-dark/10'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Categories ({catalogCategories.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setCatalogSubTab('modifiers')}
              className={`px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5 rounded-none transition-all ${
                catalogSubTab === 'modifiers'
                  ? 'bg-brand-dark text-white shadow-sm'
                  : 'bg-brand-dark/5 text-brand-muted hover:text-brand-dark hover:bg-brand-dark/10'
              }`}
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>Modifiers ({catalogOptionGroups.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setCatalogSubTab('deals')}
              className={`px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5 rounded-none transition-all ${
                catalogSubTab === 'deals'
                  ? 'bg-brand-dark text-white shadow-sm'
                  : 'bg-brand-dark/5 text-brand-muted hover:text-brand-dark hover:bg-brand-dark/10'
              }`}
            >
              <Tag className="w-3.5 h-3.5" />
              <span>Deals ({catalogDeals.length})</span>
            </button>
          </div>

          {/* 1. DISHES & PRODUCTS VIEW */}
          {catalogSubTab === 'dishes' && (
            <div className="space-y-4">
              {/* Action Toolbar */}
              <div className="flex flex-col lg:flex-row justify-between items-stretch lg:items-center gap-2.5 bg-brand-beige/10 p-2.5 sm:p-3 border border-brand-dark/10">
                <div className="flex flex-wrap items-center gap-2 flex-grow">
                  {/* Search Bar */}
                  <div className="relative flex-grow sm:flex-grow-0 sm:w-60">
                    <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-brand-muted" />
                    <input
                      type="text"
                      placeholder="Search dish by name or ID..."
                      value={dishSearch}
                      onChange={(e) => setDishSearch(e.target.value)}
                      className="w-full pl-8 pr-3 py-1.5 text-xs font-mono border border-brand-dark/15 focus:border-brand-dark outline-none bg-white rounded-none"
                    />
                  </div>
                  {/* Category Filter */}
                  <select
                    value={dishCategoryFilter}
                    onChange={(e) => setDishCategoryFilter(e.target.value)}
                    className="py-1.5 px-2.5 text-xs font-mono border border-brand-dark/15 focus:border-brand-dark outline-none bg-white rounded-none flex-grow sm:flex-grow-0"
                  >
                    <option value="ALL">All Categories ({catalogProducts.length})</option>
                    {catalogCategories.map(c => (
                      <option key={c.id} value={c.name}>
                        {c.name} ({catalogProducts.filter(p => p.category === c.name).length})
                      </option>
                    ))}
                  </select>
                  {/* Stock Filter */}
                  <div className="flex items-center border border-brand-dark/15 bg-white p-0.5">
                    <button
                      type="button"
                      onClick={() => setDishStockFilter('ALL')}
                      className={`px-2 py-1 text-[10px] font-mono font-bold uppercase transition-colors ${
                        dishStockFilter === 'ALL' ? 'bg-brand-dark text-white' : 'text-brand-muted hover:text-brand-dark'
                      }`}
                    >
                      All
                    </button>
                    <button
                      type="button"
                      onClick={() => setDishStockFilter('IN_STOCK')}
                      className={`px-2 py-1 text-[10px] font-mono font-bold uppercase transition-colors ${
                        dishStockFilter === 'IN_STOCK' ? 'bg-emerald-700 text-white' : 'text-brand-muted hover:text-brand-dark'
                      }`}
                    >
                      In Stock
                    </button>
                    <button
                      type="button"
                      onClick={() => setDishStockFilter('SOLD_OUT')}
                      className={`px-2 py-1 text-[10px] font-mono font-bold uppercase transition-colors ${
                        dishStockFilter === 'SOLD_OUT' ? 'bg-rose-700 text-white' : 'text-brand-muted hover:text-brand-dark'
                      }`}
                    >
                      Sold Out
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleOpenCreateDishModal}
                  className="bg-brand-accent hover:bg-brand-dark text-white px-4 py-1.5 font-mono text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 rounded-none transition-all active:scale-95 shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>ADD NEW DISH</span>
                </button>
              </div>

              {/* Dishes Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-4">
                {catalogProducts
                  .filter(p => {
                    const matchesSearch = dishSearch.trim() === '' || 
                      p.name.toLowerCase().includes(dishSearch.toLowerCase()) || 
                      p.id.toLowerCase().includes(dishSearch.toLowerCase()) ||
                      (p.description && p.description.toLowerCase().includes(dishSearch.toLowerCase()));
                    const matchesCat = dishCategoryFilter === 'ALL' || p.category === dishCategoryFilter;
                    const matchesStock = dishStockFilter === 'ALL' || 
                      (dishStockFilter === 'IN_STOCK' && !p.isSoldOut) ||
                      (dishStockFilter === 'SOLD_OUT' && p.isSoldOut);
                    return matchesSearch && matchesCat && matchesStock;
                  })
                  .map((product) => {
                    const dishImage = product.imageUrl || settingsData[`clay_oven_dish_image_${product.id}`];
                    return (
                      <div
                        key={product.id}
                        className={`border transition-all bg-white relative flex flex-col justify-between ${
                          product.isSoldOut
                            ? 'border-rose-300 bg-rose-50/10'
                            : product.isActive === false
                            ? 'border-brand-dark/10 opacity-60 bg-gray-50'
                            : 'border-brand-dark/15 hover:border-brand-dark/40 shadow-sm'
                        }`}
                      >
                        {/* Top Card Area */}
                        <div className="p-3 sm:p-3.5 space-y-2.5">
                          <div className="flex justify-between items-start gap-2">
                            <div className="flex-1 min-w-0">
                              <span className="text-[10px] font-mono text-brand-muted uppercase tracking-wider block truncate">
                                {product.category} &bull; ID: {product.id}
                              </span>
                              <h3 className="font-serif text-sm sm:text-base font-bold text-brand-dark flex items-center gap-1.5 truncate">
                                {product.name}
                                {product.isVeg && (
                                  <span className="w-2 h-2 bg-emerald-600 rounded-full flex-shrink-0" title="Vegetarian"></span>
                                )}
                              </h3>
                            </div>
                            <span className="font-mono text-xs sm:text-sm font-bold text-brand-dark bg-brand-beige/40 px-1.5 py-0.5 border border-brand-dark/10 shrink-0">
                              &euro;{product.price.toFixed(2)}
                            </span>
                          </div>

                          {product.description && (
                            <p className="font-sans text-[11px] text-brand-muted leading-relaxed line-clamp-2">
                              {product.description}
                            </p>
                          )}

                          {/* Sizes Badges */}
                          {product.sizeOptions && product.sizeOptions.length > 0 && (
                            <div className="flex flex-wrap items-center gap-1">
                              <span className="text-[9px] font-mono text-brand-accent font-bold uppercase">Sizes:</span>
                              {product.sizeOptions.map(sz => (
                                <span key={sz.name} className="bg-brand-dark/5 border border-brand-dark/10 px-1 py-0.2 text-[9px] font-mono text-brand-dark">
                                  {sz.name} (&euro;{sz.price.toFixed(2)})
                                </span>
                              ))}
                            </div>
                          )}

                          {/* Allergens */}
                          {product.allergens && product.allergens.length > 0 && (
                            <div className="flex flex-wrap items-center gap-1">
                              <span className="text-[9px] font-mono text-brand-muted font-bold uppercase">Allergens:</span>
                              {product.allergens.map(aIdx => {
                                const allergen = ALLERGENS.find(al => al.index === aIdx);
                                return (
                                  <span key={aIdx} className="bg-amber-50 text-amber-900 border border-amber-200 px-1 py-0.2 text-[8px] font-mono">
                                    {allergen ? allergen.name : `#${aIdx}`}
                                  </span>
                                );
                              })}
                            </div>
                          )}

                          {/* Linked Modifier Groups */}
                          {product.optionGroupIds && product.optionGroupIds.length > 0 && (
                            <div className="flex flex-wrap items-center gap-1">
                              <span className="text-[9px] font-mono text-brand-accent font-bold uppercase">Options:</span>
                              {product.optionGroupIds.map(gId => {
                                const grp = catalogOptionGroups.find(g => String(g.id) === String(gId));
                                return (
                                  <span key={gId} className="bg-brand-accent/10 text-brand-accent border border-brand-accent/20 px-1.5 py-0.2 text-[9px] font-mono font-bold">
                                    ⚡ {grp ? grp.title : `Group #${gId}`}
                                  </span>
                                );
                              })}
                            </div>
                          )}

                          {/* Image preview & quick URL */}
                          <div className="flex items-center gap-2 pt-2 border-t border-dashed border-brand-dark/10">
                            <div className="w-9 h-9 border border-brand-dark/15 overflow-hidden bg-brand-dark/5 flex-shrink-0 flex items-center justify-center">
                              {dishImage ? (
                                <img src={dishImage} alt={product.name} className="w-full h-full object-cover" />
                              ) : (
                                <span className="text-[7px] text-brand-muted font-mono uppercase text-center">No Pic</span>
                              )}
                            </div>
                            <div className="flex-1 min-w-0 flex items-center gap-1.5">
                              <input
                                type="text"
                                placeholder="Paste image URL..."
                                value={settingsData[`clay_oven_dish_image_${product.id}`] || product.imageUrl || ''}
                                onChange={async (e) => {
                                  const newVal = e.target.value;
                                  setSettingsData((prev: any) => ({ ...prev, [`clay_oven_dish_image_${product.id}`]: newVal }));
                                  setCatalogProducts(prev => prev.map(p => p.id === product.id ? { ...p, imageUrl: newVal } : p));
                                  try {
                                    await fetch(`/api/admin/products/${encodeURIComponent(product.id)}`, {
                                      method: 'PUT',
                                      headers: adminHeaders(),
                                      body: JSON.stringify({
                                        category_id: product.categoryId,
                                        name: product.name,
                                        base_price: product.price,
                                        image_url: newVal
                                      })
                                    });
                                    await fetch('/api/settings', {
                                      method: 'POST',
                                      headers: { ...adminHeaders(), 'Content-Type': 'application/json' },
                                      body: JSON.stringify({ [`clay_oven_dish_image_${product.id}`]: newVal })
                                    });
                                  } catch (err) {
                                    console.error(err);
                                  }
                                }}
                                className="flex-1 min-w-0 border border-brand-dark/15 p-1 px-1.5 text-[10px] font-mono focus:border-brand-dark outline-none bg-white rounded-none"
                              />
                              <label className="bg-brand-dark hover:bg-brand-accent text-white px-2 py-1 text-[9px] font-mono font-bold uppercase rounded-none cursor-pointer shrink-0 flex items-center gap-1 transition-colors" title="Upload dish photo">
                                <Upload className="w-2.5 h-2.5" />
                                <span>Upload</span>
                                <input
                                  type="file"
                                  accept="image/*"
                                  className="hidden"
                                  onChange={async (e) => {
                                    const file = e.target.files?.[0];
                                    if (!file) return;
                                    try {
                                      const compressed = await compressImage(file, 1000, 1000, 0.82);
                                      setSettingsData((prev: any) => ({ ...prev, [`clay_oven_dish_image_${product.id}`]: compressed }));
                                      setCatalogProducts(prev => prev.map(p => p.id === product.id ? { ...p, imageUrl: compressed } : p));
                                      await fetch(`/api/admin/products/${encodeURIComponent(product.id)}`, {
                                        method: 'PUT',
                                        headers: adminHeaders(),
                                        body: JSON.stringify({
                                          category_id: product.categoryId,
                                          name: product.name,
                                          base_price: product.price,
                                          image_url: compressed
                                        })
                                      });
                                      await fetch('/api/settings', {
                                        method: 'POST',
                                        headers: { ...adminHeaders(), 'Content-Type': 'application/json' },
                                        body: JSON.stringify({ [`clay_oven_dish_image_${product.id}`]: compressed })
                                      });
                                    } catch (err) {
                                      console.error('Failed to upload image:', err);
                                    }
                                  }}
                                />
                              </label>
                            </div>
                          </div>
                        </div>

                        {/* Bottom Actions Row */}
                        <div className="p-2.5 bg-brand-beige/20 border-t border-brand-dark/10 flex flex-wrap items-center justify-between gap-1.5">
                          <div className="flex items-center gap-1">
                            {/* In Stock / Sold Out Toggle */}
                            <button
                              type="button"
                              onClick={() => handleToggleDishStock(product.id, Boolean(product.isSoldOut))}
                              className={`px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase border transition-all active:scale-95 ${
                                product.isSoldOut
                                  ? 'bg-rose-700 text-white border-rose-800'
                                  : 'bg-emerald-700 text-white border-emerald-800'
                              }`}
                              title="Toggle instant item availability"
                            >
                              {product.isSoldOut ? '✕ SOLD OUT' : '✓ IN STOCK'}
                            </button>

                            {/* Active / Hidden Toggle */}
                            <button
                              type="button"
                              onClick={() => handleToggleDishActive(product.id, product.isActive !== false)}
                              className={`px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase border transition-all active:scale-95 ${
                                product.isActive === false
                                  ? 'bg-gray-600 text-white border-gray-700'
                                  : 'bg-white text-brand-dark border-brand-dark/20 hover:border-brand-dark'
                              }`}
                              title="Toggle storefront visibility"
                            >
                              {product.isActive === false ? 'HIDDEN' : 'VISIBLE'}
                            </button>
                          </div>

                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleOpenEditDishModal(product)}
                              className="border border-brand-dark/20 hover:border-brand-dark text-brand-dark bg-white px-2 py-0.5 font-mono text-[9px] font-bold uppercase rounded-none transition-all active:scale-95 flex items-center gap-0.5"
                            >
                              <Edit3 className="w-2.5 h-2.5" />
                              <span>EDIT</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteDish(product.id, product.name)}
                              className="border border-red-200 hover:border-red-600 text-red-600 bg-white px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase rounded-none transition-all active:scale-95"
                              title="Delete Dish"
                            >
                              <Trash2 className="w-2.5 h-2.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          )}

          {/* 2. CATEGORIES VIEW */}
          {catalogSubTab === 'categories' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 bg-brand-beige/10 p-2.5 sm:p-3 border border-brand-dark/10">
                <div>
                  <h3 className="font-serif text-base font-bold text-brand-dark">Category Directory</h3>
                  <p className="font-sans text-[11px] text-brand-muted">Organize menu order, display tabs, and assign default modifier groups.</p>
                </div>
                <button
                  type="button"
                  onClick={handleOpenCreateCategoryModal}
                  className="bg-brand-accent hover:bg-brand-dark text-white px-3.5 py-1.5 font-mono text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 rounded-none transition-all active:scale-95 shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>ADD CATEGORY</span>
                </button>
              </div>

              <div className="border border-brand-dark/10 overflow-hidden divide-y divide-brand-dark/10 bg-white">
                {catalogCategories.map((category, index) => {
                  const dishCount = catalogProducts.filter(p => p.category === category.name).length;
                  return (
                    <div key={category.id} className="p-3 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 hover:bg-brand-beige/5 transition-colors">
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        <div className="flex flex-col gap-0.5">
                          <button
                            type="button"
                            disabled={index === 0}
                            onClick={() => handleReorderCategory(category.id, 'up')}
                            className="p-1 border border-brand-dark/10 hover:border-brand-dark disabled:opacity-20 text-brand-dark transition-colors"
                            title="Move Up"
                          >
                            <ChevronUp className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            disabled={index === catalogCategories.length - 1}
                            onClick={() => handleReorderCategory(category.id, 'down')}
                            className="p-1 border border-brand-dark/10 hover:border-brand-dark disabled:opacity-20 text-brand-dark transition-colors"
                            title="Move Down"
                          >
                            <ChevronDown className="w-3 h-3" />
                          </button>
                        </div>

                        <div className="space-y-0.5 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs text-brand-muted font-bold">#{index + 1}</span>
                            <h4 className="font-serif text-sm sm:text-base font-bold text-brand-dark truncate">{category.name}</h4>
                            <span className="font-mono text-[9px] bg-brand-dark/10 text-brand-dark px-1.5 py-0.2 font-bold">
                              {dishCount} Dishes
                            </span>
                          </div>
                          {category.description && (
                            <p className="font-sans text-[11px] text-brand-muted">{category.description}</p>
                          )}
                          {category.optionGroupIds && category.optionGroupIds.length > 0 && (
                            <div className="flex flex-wrap items-center gap-1 pt-0.5">
                              <span className="text-[9px] font-mono text-brand-accent font-bold uppercase">Default Modifiers:</span>
                              {category.optionGroupIds.map(gId => {
                                const grp = catalogOptionGroups.find(g => String(g.id) === String(gId));
                                return (
                                  <span key={gId} className="bg-brand-accent/10 text-brand-accent border border-brand-accent/20 px-1.5 py-0.2 text-[9px] font-mono font-bold">
                                    ⚡ {grp ? grp.title : `Group #${gId}`}
                                  </span>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 self-end sm:self-center shrink-0">
                        <button
                          type="button"
                          onClick={() => handleOpenEditCategoryModal(category)}
                          className="border border-brand-dark/20 hover:border-brand-dark text-brand-dark px-2.5 py-1 font-mono text-xs font-bold uppercase rounded-none transition-all active:scale-95 flex items-center gap-1"
                        >
                          <Edit3 className="w-3 h-3" />
                          <span>EDIT</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteCategory(category.id, category.name)}
                          className="border border-red-200 hover:border-red-600 text-red-600 px-2.5 py-1 font-mono text-xs font-bold uppercase rounded-none transition-all active:scale-95 flex items-center gap-1"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>DELETE</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 3. MODIFIERS & DIPS VIEW */}
          {catalogSubTab === 'modifiers' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 bg-brand-beige/10 p-2.5 sm:p-3 border border-brand-dark/10">
                <div>
                  <h3 className="font-serif text-base font-bold text-brand-dark">Modifiers, Dips &amp; Choice Groups</h3>
                  <p className="font-sans text-[11px] text-brand-muted">
                    Create reusable modifier popups (Included Sides, Free Cans, Paid Dips, Sauces, Spice levels) and attach to categories or dishes.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleOpenCreateOptionGroupModal}
                  className="bg-brand-accent hover:bg-brand-dark text-white px-3.5 py-1.5 font-mono text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 rounded-none transition-all active:scale-95 shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>CREATE MODIFIER GROUP</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
                {catalogOptionGroups.map((group) => {
                  const isMandatory = group.minSelection > 0;
                  const isSingleChoice = group.maxSelection === 1;
                  return (
                    <div key={group.id} className="border border-brand-dark/15 bg-white p-3.5 space-y-3 shadow-sm flex flex-col justify-between">
                      <div className="space-y-2.5">
                        <div className="flex justify-between items-start gap-2 border-b border-brand-dark/10 pb-2">
                          <div>
                            <span className="text-[9px] font-mono text-brand-muted uppercase tracking-wider block">
                              GROUP ID: #{group.id}
                            </span>
                            <h4 className="font-serif text-base font-bold text-brand-dark">{group.title}</h4>
                          </div>
                          <span className={`px-2 py-0.5 text-[9px] font-mono font-bold uppercase border shrink-0 ${
                            isMandatory
                              ? 'bg-amber-50 text-amber-900 border-amber-300'
                              : 'bg-blue-50 text-blue-900 border-blue-200'
                          }`}>
                            {isMandatory ? `Mandatory (Min: ${group.minSelection})` : 'Optional (Add-on)'}
                            {isSingleChoice ? ' · Single Choice' : ` · Max: ${group.maxSelection}`}
                          </span>
                        </div>

                        {/* Options List */}
                        <div className="space-y-1">
                          <span className="text-[10px] font-mono text-brand-muted uppercase font-bold block">Choices / Items:</span>
                          <div className="divide-y divide-brand-dark/5 max-h-[180px] overflow-y-auto pr-1">
                            {group.options && group.options.length > 0 ? (
                              group.options.map((opt, i) => (
                                <div key={opt.id || i} className="py-1.5 flex justify-between items-center text-xs font-mono">
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-brand-dark font-medium">{opt.name}</span>
                                    {opt.isDefault && (
                                      <span className="text-[8px] bg-emerald-50 text-emerald-800 border border-emerald-200 px-1 py-0.2 uppercase font-bold">Default</span>
                                    )}
                                  </div>
                                  <span className="font-bold text-brand-dark">
                                    {opt.priceModifier > 0 ? `+€${opt.priceModifier.toFixed(2)}` : 'FREE (€0.00)'}
                                  </span>
                                </div>
                              ))
                            ) : (
                              <p className="text-xs font-mono text-brand-muted italic py-1.5">No options added yet.</p>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="pt-2.5 border-t border-brand-dark/10 flex justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleOpenEditOptionGroupModal(group)}
                          className="border border-brand-dark/20 hover:border-brand-dark text-brand-dark px-2.5 py-1 font-mono text-xs font-bold uppercase rounded-none transition-all active:scale-95 flex items-center gap-1"
                        >
                          <Edit3 className="w-3 h-3" />
                          <span>EDIT GROUP</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteOptionGroup(group.id, group.title)}
                          className="border border-red-200 hover:border-red-600 text-red-600 px-2.5 py-1 font-mono text-xs font-bold uppercase rounded-none transition-all active:scale-95 flex items-center gap-1"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>DELETE</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 4. DEALS & COMBOS VIEW */}
          {catalogSubTab === 'deals' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 bg-brand-beige/10 p-2.5 sm:p-3 border border-brand-dark/10">
                <div>
                  <h3 className="font-serif text-base font-bold text-brand-dark">Meal Combos &amp; Promotional Deals</h3>
                  <p className="font-sans text-[11px] text-brand-muted">
                    Create set-price combo bundles with step-by-step dish choices (e.g., Pizza Deals, Karahi Feast, Family Bundles).
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleOpenCreateDealModal}
                  className="bg-brand-accent hover:bg-brand-dark text-white px-3.5 py-1.5 font-mono text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 rounded-none transition-all active:scale-95 shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>CREATE DEAL PACKAGE</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
                {catalogDeals.length > 0 ? (
                  catalogDeals.map((deal) => (
                    <div key={deal.id} className="border border-brand-dark/15 bg-white p-3.5 space-y-3 shadow-sm flex flex-col justify-between">
                      <div className="space-y-2.5">
                        <div className="flex justify-between items-start gap-2 border-b border-brand-dark/10 pb-2">
                          <div>
                            {deal.badgeText && (
                              <span className="bg-brand-accent text-white px-1.5 py-0.2 text-[9px] font-mono font-bold uppercase tracking-wider block w-fit mb-1">
                                {deal.badgeText}
                              </span>
                            )}
                            <h4 className="font-serif text-base font-bold text-brand-dark">{deal.title}</h4>
                          </div>
                          <span className="font-mono text-sm font-bold text-brand-accent bg-brand-beige/40 px-2 py-0.5 border border-brand-dark/10">
                            &euro;{deal.bundlePrice.toFixed(2)}
                          </span>
                        </div>

                        {deal.description && (
                          <p className="font-sans text-[11px] text-brand-muted leading-relaxed">{deal.description}</p>
                        )}

                        {/* Steps Preview */}
                        <div className="space-y-1 bg-brand-dark/5 p-2.5">
                          <span className="text-[10px] font-mono text-brand-muted uppercase font-bold block">Bundle Selection Steps:</span>
                          <div className="space-y-0.5">
                            {deal.steps && deal.steps.map((step, idx) => (
                              <div key={idx} className="text-xs font-mono text-brand-dark flex items-center gap-1.5">
                                <span className="font-bold text-brand-accent">Step {idx + 1}:</span>
                                <span>{step.stepName} (Pick {step.count})</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div className="pt-2.5 border-t border-brand-dark/10 flex justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleOpenEditDealModal(deal)}
                          className="border border-brand-dark/20 hover:border-brand-dark text-brand-dark px-2.5 py-1 font-mono text-xs font-bold uppercase rounded-none transition-all active:scale-95 flex items-center gap-1"
                        >
                          <Edit3 className="w-3 h-3" />
                          <span>EDIT DEAL</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteDeal(deal.id, deal.title)}
                          className="border border-red-200 hover:border-red-600 text-red-600 px-2.5 py-1 font-mono text-xs font-bold uppercase rounded-none transition-all active:scale-95 flex items-center gap-1"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>DELETE</span>
                        </button>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="col-span-full border border-dashed border-brand-dark/20 p-8 text-center space-y-2">
                    <Tag className="w-7 h-7 text-brand-muted mx-auto" />
                    <h4 className="font-serif text-sm font-bold text-brand-dark">No Combo Deals Configured Yet</h4>
                    <p className="font-sans text-[11px] text-brand-muted max-w-md mx-auto">
                      Click "CREATE DEAL PACKAGE" above to create bundle packages that boost order values (e.g. 1 Karahi + 2 Naans + 2 Cans for €29.95).
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

        </div>
      )}

      {/* 4. TAB: TIMING & NOTICE SETTINGS */}
      {adminTab === 'settings' && (
        <div className="bg-white border border-brand-dark/10 p-3 sm:p-5 space-y-4 animate-fade-in text-left font-sans" id="admin-settings-tab">
          
          <div className="border-b border-brand-dark/10 pb-3 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
            <div>
              <h2 className="font-serif text-lg sm:text-xl font-bold text-brand-dark flex items-center">
                <Settings className="w-4 h-4 sm:w-5 sm:h-5 mr-2 text-brand-accent animate-pulse shrink-0" />
                Store Controls &amp; Settings
              </h2>
              <p className="text-[11px] text-brand-muted mt-0.5 font-sans">
                Manage online ordering, table reservations, landing page notices, and weekly schedules.
              </p>
            </div>
            {saveSuccess && (
              <span className="font-mono text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-300/40 px-2.5 py-1 animate-fade-in">
                ✓ SAVED SUCCESSFULLY
              </span>
            )}
          </div>

          {/* Sub-tab navigation */}
          <div className="flex border-b border-brand-dark/10 overflow-x-auto whitespace-nowrap scrollbar-none pb-0.5 gap-1">
            <button
              type="button"
              onClick={() => setSettingsSubTab('takeaway')}
              className={`px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-wider border-b-2 transition-all shrink-0 ${
                settingsSubTab === 'takeaway'
                  ? 'border-brand-accent text-brand-accent bg-brand-beige/10'
                  : 'border-transparent text-brand-muted hover:text-brand-dark'
              }`}
            >
              1. Takeaway
            </button>
            <button
              type="button"
              onClick={() => setSettingsSubTab('reservations')}
              className={`px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-wider border-b-2 transition-all shrink-0 ${
                settingsSubTab === 'reservations'
                  ? 'border-brand-accent text-brand-accent bg-brand-beige/10'
                  : 'border-transparent text-brand-muted hover:text-brand-dark'
              }`}
            >
              2. Reservations
            </button>
            <button
              type="button"
              onClick={() => setSettingsSubTab('announcements')}
              className={`px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-wider border-b-2 transition-all shrink-0 ${
                settingsSubTab === 'announcements'
                  ? 'border-brand-accent text-brand-accent bg-brand-beige/10'
                  : 'border-transparent text-brand-muted hover:text-brand-dark'
              }`}
            >
              3. Announcements
            </button>
            <button
              type="button"
              onClick={() => setSettingsSubTab('festive')}
              className={`px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-wider border-b-2 transition-all shrink-0 ${
                settingsSubTab === 'festive'
                  ? 'border-brand-accent text-brand-accent bg-brand-beige/10'
                  : 'border-transparent text-brand-muted hover:text-brand-dark'
              }`}
            >
              4. Special Offer
            </button>
            <button
              type="button"
              onClick={() => setSettingsSubTab('gallery')}
              className={`px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-wider border-b-2 transition-all shrink-0 ${
                settingsSubTab === 'gallery'
                  ? 'border-brand-accent text-brand-accent bg-brand-beige/10'
                  : 'border-transparent text-brand-muted hover:text-brand-dark'
              }`}
            >
              5. Gallery
            </button>
            <button
              type="button"
              onClick={() => setSettingsSubTab('business')}
              className={`px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-wider border-b-2 transition-all shrink-0 ${
                settingsSubTab === 'business'
                  ? 'border-brand-accent text-brand-accent bg-brand-beige/10'
                  : 'border-transparent text-brand-muted hover:text-brand-dark'
              }`}
            >
              6. Business Info
            </button>
            <button
              type="button"
              onClick={() => setSettingsSubTab('notifications')}
              className={`px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-wider border-b-2 transition-all shrink-0 ${
                settingsSubTab === 'notifications'
                  ? 'border-brand-accent text-brand-accent bg-brand-beige/10'
                  : 'border-transparent text-brand-muted hover:text-brand-dark'
              }`}
            >
              7. Email Alerts
            </button>
            <button
              type="button"
              onClick={() => setSettingsSubTab('smtp')}
              className={`px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-wider border-b-2 transition-all shrink-0 ${
                settingsSubTab === 'smtp'
                  ? 'border-brand-accent text-brand-accent bg-brand-beige/10'
                  : 'border-transparent text-brand-muted hover:text-brand-dark'
              }`}
            >
              8. SMTP Server
            </button>
          </div>

          <form onSubmit={promptSaveSettings} className="space-y-4 sm:space-y-6">
            
            {/* SUBTAB 1: TAKEAWAY SETTINGS */}
            {settingsSubTab === 'takeaway' && (
              <div className="space-y-4 animate-fade-in">
                <div className="space-y-1 border-b border-brand-dark/5 pb-3">
                  <h3 className="font-serif text-base sm:text-lg font-bold text-brand-dark">
                    Takeaway / Online Ordering Control
                  </h3>
                  <p className="text-[11px] text-brand-muted leading-relaxed font-sans font-normal">
                    Turn online takeaway ordering ON or OFF. When disabled, customers cannot place online takeaway orders and will see a notice popup and banner.
                  </p>
                </div>

                <div className="max-w-2xl space-y-4">
                  {/* Enabled Toggle */}
                  <div className="flex items-center justify-between border border-brand-dark/10 p-3 sm:p-4 bg-[#FDFBF7]">
                    <div className="space-y-0.5">
                      <span className="block font-mono text-xs text-brand-dark font-bold uppercase tracking-wider">
                        ONLINE ORDERING (TAKEAWAY)
                      </span>
                      <span className="block text-[11px] text-brand-muted font-sans font-normal">
                        Toggle to immediately stop or start accepting online takeaway orders.
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setTakeawayEnabled(!takeawayEnabled)}
                      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-none border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                        takeawayEnabled ? 'bg-emerald-700' : 'bg-red-700'
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-5 w-5 transform bg-white shadow ring-0 transition duration-200 ease-in-out ${
                          takeawayEnabled ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>

                  {/* Service Closed Notice Textarea */}
                  <div className="space-y-1">
                    <label htmlFor="settings-takeaway-notice" className="block font-mono text-xs text-brand-accent uppercase tracking-widest font-bold">
                      TAKEAWAY CLOSED CUSTOM BANNER &amp; POPUP TEXT
                    </label>
                    <textarea
                      id="settings-takeaway-notice"
                      rows={3}
                      required
                      value={takeawayNoticeText}
                      onChange={(e) => setTakeawayNoticeText(e.target.value)}
                      className="w-full border border-brand-dark/10 p-2.5 text-xs font-mono focus:border-brand-dark outline-none bg-brand-beige/10 rounded-none resize-y"
                      placeholder="e.g. We are temporarily not taking online orders. Please phone us to order directly!"
                    />
                  </div>

                  {/* Takeaway & Delivery Charges settings */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-3 border-t border-brand-dark/10">
                    <div className="space-y-1">
                      <label htmlFor="settings-takeaway-charges" className="block font-mono text-xs text-brand-accent uppercase tracking-widest font-bold">
                        TAKEAWAY / PACKAGING CHARGE (€)
                      </label>
                      <input
                        id="settings-takeaway-charges"
                        type="number"
                        step="0.01"
                        min="0"
                        required
                        value={takeawayCharges}
                        onChange={(e) => setTakeawayCharges(e.target.value)}
                        className="w-full border border-brand-dark/10 p-2 text-xs font-mono focus:border-brand-dark outline-none bg-brand-beige/10 rounded-none"
                        placeholder="e.g. 0.95"
                      />
                    </div>

                    <div className="space-y-1">
                      <label htmlFor="settings-delivery-charges" className="block font-mono text-xs text-brand-accent uppercase tracking-widest font-bold">
                        FALLBACK / BASE DELIVERY CHARGE (€)
                      </label>
                      <input
                        id="settings-delivery-charges"
                        type="number"
                        step="0.01"
                        min="0"
                        required
                        value={deliveryCharges}
                        onChange={(e) => setDeliveryCharges(e.target.value)}
                        className="w-full border border-brand-dark/10 p-2 text-xs font-mono focus:border-brand-dark outline-none bg-brand-beige/10 rounded-none"
                        placeholder="e.g. 4.00"
                      />
                    </div>
                  </div>

                  {/* Delivery Zones & Tiered Pricing Section */}
                  <div className="pt-4 border-t border-brand-dark/10 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="space-y-0.5">
                        <span className="block font-mono text-xs text-brand-dark font-bold uppercase tracking-wider flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-brand-accent shrink-0" />
                          Delivery Areas &amp; Tiered Pricing (€4.00, €7.00, etc.)
                        </span>
                        <span className="block text-[11px] text-brand-muted font-sans font-normal">
                          Customize delivery fees, covered areas (e.g. Shannon Town local vs Surrounding outer areas), and minimum order amounts.
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => setDeliveryZones(getDefaultDeliveryZones())}
                          className="px-2.5 py-1 border border-brand-dark/20 hover:border-brand-dark text-brand-dark font-mono text-[10px] font-bold uppercase tracking-wider transition-all"
                        >
                          Defaults
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const newZone: DeliveryZone = {
                              id: `zone-${Date.now()}`,
                              name: `Zone ${deliveryZones.length + 1}`,
                              areas: 'Add covered towns or addresses',
                              fee: 5.00,
                              minOrder: 20.00,
                              estimatedTime: '35-50 mins',
                              isActive: true
                            };
                            setDeliveryZones([...deliveryZones, newZone]);
                          }}
                          className="px-2.5 py-1 bg-brand-dark hover:bg-brand-accent text-white font-mono text-[10px] font-bold uppercase tracking-wider transition-all flex items-center gap-1 shadow-sm"
                        >
                          <Plus className="w-3 h-3" />
                          Add Zone
                        </button>
                      </div>
                    </div>

                    <div className="space-y-3">
                      {deliveryZones.map((zone, zIdx) => (
                        <div
                          key={zone.id}
                          className={`border p-3 sm:p-3.5 transition-all space-y-2.5 ${
                            zone.isActive
                              ? 'border-brand-dark/15 bg-brand-beige/5'
                              : 'border-brand-dark/10 bg-brand-dark/[0.02] opacity-75'
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-1.5 border-b border-brand-dark/10 pb-2">
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono text-[10px] font-bold px-1.5 py-0.2 bg-brand-dark text-white uppercase">
                                Tier {zIdx + 1}
                              </span>
                              <span className="font-sans font-bold text-xs sm:text-sm text-brand-dark">
                                {zone.name}
                              </span>
                              <span className="font-mono font-bold text-[11px] text-brand-accent bg-brand-accent/10 px-1.5 py-0.2">
                                €{Number(zone.fee || 0).toFixed(2)}
                              </span>
                            </div>

                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setDeliveryZones(deliveryZones.map((z, idx) => idx === zIdx ? { ...z, isActive: !z.isActive } : z));
                                }}
                                className={`px-2 py-0.5 text-[10px] font-mono font-bold uppercase tracking-wider border transition-all ${
                                  zone.isActive
                                    ? 'bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100'
                                    : 'bg-gray-100 text-gray-600 border-gray-300 hover:bg-gray-200'
                                }`}
                              >
                                {zone.isActive ? 'Active' : 'Disabled'}
                              </button>
                              {deliveryZones.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (window.confirm(`Delete delivery zone "${zone.name}"?`)) {
                                      setDeliveryZones(deliveryZones.filter((_, idx) => idx !== zIdx));
                                    }
                                  }}
                                  className="p-1 text-red-600 hover:bg-red-50 border border-transparent hover:border-red-200 transition-all"
                                  title="Delete Zone"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3">
                            <div className="space-y-0.5">
                              <label className="block font-mono text-[9px] text-brand-accent uppercase tracking-wider font-bold">
                                Zone Display Name
                              </label>
                              <input
                                type="text"
                                required
                                value={zone.name}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setDeliveryZones(deliveryZones.map((z, idx) => idx === zIdx ? { ...z, name: val } : z));
                                }}
                                placeholder="e.g. Shannon Town (Local)"
                                className="w-full border border-brand-dark/10 p-1.5 text-xs font-sans focus:border-brand-dark outline-none bg-white"
                              />
                            </div>

                            <div className="space-y-0.5">
                              <label className="block font-mono text-[9px] text-brand-accent uppercase tracking-wider font-bold">
                                Delivery Fee (€)
                              </label>
                              <input
                                type="number"
                                step="0.01"
                                min="0"
                                required
                                value={zone.fee}
                                onChange={(e) => {
                                  const val = parseFloat(e.target.value) || 0;
                                  setDeliveryZones(deliveryZones.map((z, idx) => idx === zIdx ? { ...z, fee: val } : z));
                                }}
                                placeholder="e.g. 4.00"
                                className="w-full border border-brand-dark/10 p-1.5 text-xs font-mono focus:border-brand-dark outline-none bg-white"
                              />
                            </div>

                            <div className="space-y-0.5">
                              <label className="block font-mono text-[9px] text-brand-accent uppercase tracking-wider font-bold">
                                Min Order (€)
                              </label>
                              <input
                                type="number"
                                step="0.50"
                                min="0"
                                value={zone.minOrder || 0}
                                onChange={(e) => {
                                  const val = parseFloat(e.target.value) || 0;
                                  setDeliveryZones(deliveryZones.map((z, idx) => idx === zIdx ? { ...z, minOrder: val } : z));
                                }}
                                placeholder="e.g. 15.00"
                                className="w-full border border-brand-dark/10 p-1.5 text-xs font-mono focus:border-brand-dark outline-none bg-white"
                              />
                            </div>

                            <div className="space-y-0.5">
                              <label className="block font-mono text-[9px] text-brand-accent uppercase tracking-wider font-bold">
                                Est. Delivery Time
                              </label>
                              <input
                                type="text"
                                value={zone.estimatedTime || ''}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setDeliveryZones(deliveryZones.map((z, idx) => idx === zIdx ? { ...z, estimatedTime: val } : z));
                                }}
                                placeholder="e.g. 30-45 mins"
                                className="w-full border border-brand-dark/10 p-1.5 text-xs font-sans focus:border-brand-dark outline-none bg-white"
                              />
                            </div>
                          </div>

                          <div className="space-y-0.5">
                            <label className="block font-mono text-[9px] text-brand-accent uppercase tracking-wider font-bold">
                              Covered Towns, Estates &amp; Areas (Shown to Customers)
                            </label>
                            <input
                              type="text"
                              value={zone.areas}
                              onChange={(e) => {
                                const val = e.target.value;
                                setDeliveryZones(deliveryZones.map((z, idx) => idx === zIdx ? { ...z, areas: val } : z));
                              }}
                              placeholder="e.g. Ballycasey, Tullyvarraga, Drumgeely, Smithstown, Airport"
                              className="w-full border border-brand-dark/10 p-1.5 text-xs font-sans focus:border-brand-dark outline-none bg-white"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Delivery Schedule — Days & Times Configuration */}
                  <div className="pt-4 border-t border-brand-dark/10 space-y-3">
                    <div className="space-y-0.5">
                      <span className="block font-mono text-xs text-brand-dark font-bold uppercase tracking-wider flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-brand-accent shrink-0" />
                        Delivery Schedule — Operating Days &amp; Time Windows
                      </span>
                      <span className="block text-[11px] text-brand-muted font-sans font-normal">
                        Control which days home delivery is offered, operating time windows per day, and time-slot intervals.
                      </span>
                    </div>

                    {/* Schedule Global Parameters */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 bg-brand-beige/5 border border-brand-dark/10 p-2.5 sm:p-3">
                      <div className="space-y-1">
                        <label className="block font-mono text-[10px] text-brand-accent uppercase tracking-wider font-bold">
                          Slot Interval
                        </label>
                        <select
                          value={deliverySchedule.slot_interval_minutes}
                          onChange={(e) =>
                            setDeliverySchedule((prev) => ({
                              ...prev,
                              slot_interval_minutes: Number(e.target.value) || 30
                            }))
                          }
                          className="w-full border border-brand-dark/10 p-1.5 text-xs font-mono focus:border-brand-dark outline-none bg-white rounded-none"
                        >
                          <option value={15}>15 Minutes</option>
                          <option value={30}>30 Minutes</option>
                          <option value={45}>45 Minutes</option>
                          <option value={60}>60 Minutes</option>
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label className="block font-mono text-[10px] text-brand-accent uppercase tracking-wider font-bold">
                          Lead Time Buffer
                        </label>
                        <div className="relative">
                          <input
                            type="number"
                            min="0"
                            step="5"
                            value={deliverySchedule.lead_time_minutes}
                            onChange={(e) =>
                              setDeliverySchedule((prev) => ({
                                ...prev,
                                lead_time_minutes: Number(e.target.value) || 0
                              }))
                            }
                            className="w-full border border-brand-dark/10 p-1.5 text-xs font-mono focus:border-brand-dark outline-none bg-white rounded-none pr-8"
                            placeholder="45"
                          />
                          <span className="absolute right-2 top-1.5 text-[9px] text-brand-muted font-mono pointer-events-none">
                            mins
                          </span>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="block font-mono text-[10px] text-brand-accent uppercase tracking-wider font-bold">
                          Advance Ordering
                        </label>
                        <div className="relative">
                          <input
                            type="number"
                            min="1"
                            max="30"
                            value={deliverySchedule.advance_days}
                            onChange={(e) =>
                              setDeliverySchedule((prev) => ({
                                ...prev,
                                advance_days: Number(e.target.value) || 7
                              }))
                            }
                            className="w-full border border-brand-dark/10 p-1.5 text-xs font-mono focus:border-brand-dark outline-none bg-white rounded-none pr-8"
                            placeholder="7"
                          />
                          <span className="absolute right-2 top-1.5 text-[9px] text-brand-muted font-mono pointer-events-none">
                            days
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Day-by-Day Schedule Matrix */}
                    <div className="space-y-1.5">
                      <span className="block font-mono text-[10px] text-brand-muted uppercase tracking-wider font-semibold">
                        Weekly Day &amp; Time Breakdown
                      </span>
                      <div className="border border-brand-dark/10 divide-y divide-brand-dark/10 bg-white">
                        {DAY_NAMES.map((dayKey) => {
                          const config = deliverySchedule.schedule[dayKey] || { active: false, start: '17:00', end: '21:00' };
                          const dayDisplayName = dayKey.charAt(0).toUpperCase() + dayKey.slice(1);
                          return (
                            <div
                              key={dayKey}
                              className={`p-2.5 sm:p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 transition-colors ${
                                config.active ? 'bg-white' : 'bg-brand-dark/[0.02]'
                              }`}
                            >
                              <div className="flex items-center gap-2.5 min-w-[120px]">
                                <input
                                  type="checkbox"
                                  id={`sched-toggle-${dayKey}`}
                                  checked={config.active}
                                  onChange={(e) => {
                                    const checked = e.target.checked;
                                    setDeliverySchedule((prev) => ({
                                      ...prev,
                                      schedule: {
                                        ...prev.schedule,
                                        [dayKey]: {
                                          ...config,
                                          active: checked
                                        }
                                      }
                                    }));
                                  }}
                                  className="w-3.5 h-3.5 accent-brand-accent rounded-none cursor-pointer"
                                />
                                <label
                                  htmlFor={`sched-toggle-${dayKey}`}
                                  className={`font-mono text-xs font-bold uppercase cursor-pointer ${
                                    config.active ? 'text-brand-dark' : 'text-brand-muted line-through'
                                  }`}
                                >
                                  {dayDisplayName}
                                </label>
                              </div>

                              {config.active ? (
                                <div className="flex items-center gap-1.5 flex-1 sm:justify-end">
                                  <div className="flex items-center gap-1">
                                    <span className="text-[9px] font-mono text-brand-muted uppercase">Start</span>
                                    <input
                                      type="time"
                                      value={config.start}
                                      onChange={(e) => {
                                        const val = e.target.value;
                                        setDeliverySchedule((prev) => ({
                                          ...prev,
                                          schedule: {
                                            ...prev.schedule,
                                            [dayKey]: {
                                              ...config,
                                              start: val
                                            }
                                          }
                                        }));
                                      }}
                                      className="border border-brand-dark/10 p-1 text-xs font-mono focus:border-brand-dark outline-none bg-brand-beige/5 rounded-none"
                                    />
                                  </div>
                                  <span className="text-brand-muted text-xs">–</span>
                                  <div className="flex items-center gap-1">
                                    <span className="text-[9px] font-mono text-brand-muted uppercase">End</span>
                                    <input
                                      type="time"
                                      value={config.end}
                                      onChange={(e) => {
                                        const val = e.target.value;
                                        setDeliverySchedule((prev) => ({
                                          ...prev,
                                          schedule: {
                                            ...prev.schedule,
                                            [dayKey]: {
                                              ...config,
                                              end: val
                                            }
                                          }
                                        }));
                                      }}
                                      className="border border-brand-dark/10 p-1 text-xs font-mono focus:border-brand-dark outline-none bg-brand-beige/5 rounded-none"
                                    />
                                  </div>
                                  <span className="ml-1 text-[9px] font-mono text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.2 uppercase hidden sm:inline-block font-bold">
                                    Open
                                  </span>
                                </div>
                              ) : (
                                <div className="text-right flex-1">
                                  <span className="text-[9px] font-mono text-brand-muted bg-brand-dark/5 px-2 py-0.5 uppercase inline-block">
                                    Inactive
                                  </span>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* New Order Alert & Sound Settings */}
                  <div className="pt-4 border-t border-brand-dark/10 space-y-3">
                    <div className="space-y-0.5">
                      <span className="block font-mono text-xs text-brand-dark font-bold uppercase tracking-wider flex items-center gap-1.5">
                        <Volume2 className="w-3.5 h-3.5 text-brand-accent animate-pulse shrink-0" />
                        Kitchen Alert Sound Settings
                      </span>
                      <span className="block text-[11px] text-brand-muted font-sans font-normal">
                        Customize the kitchen alert tone played automatically when a new order is received.
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                      {[
                        { id: 'chime', name: 'Classic Chime', desc: 'Pleasant double-tone digital bell synthesizer sound.' },
                        { id: 'melody', name: 'Ambient Melody', desc: 'Short triple-tone major melody chime.' },
                        { id: 'alarm', name: 'Kitchen Alarm', desc: 'High attention dual buzzer wave tone pattern.' },
                        { id: 'beep', name: 'Digital Beep', desc: 'Crisp, fast modern digital synth chirp sequence.' }
                      ].map((tone) => (
                        <button
                          key={tone.id}
                          type="button"
                          onClick={() => {
                            setNotificationTone(tone.id as any);
                            playNewOrderChime(tone.id as any);
                          }}
                          className={`p-2.5 border text-left flex flex-col justify-between transition-all rounded-none active:scale-98 ${
                            notificationTone === tone.id
                              ? 'border-brand-accent bg-brand-accent/5 ring-1 ring-brand-accent/25'
                              : 'border-brand-dark/10 hover:border-brand-dark/30 bg-white'
                          }`}
                        >
                          <div className="flex justify-between items-center w-full mb-0.5">
                            <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-brand-dark">
                              {tone.name}
                            </span>
                            {notificationTone === tone.id && (
                              <span className="w-1.5 h-1.5 bg-brand-accent rounded-full"></span>
                            )}
                          </div>
                          <span className="font-sans text-[10px] text-brand-muted leading-relaxed">
                            {tone.desc}
                          </span>
                        </button>
                      ))}
                    </div>

                    <div className="pt-1 flex justify-start">
                      <button
                        type="button"
                        onClick={() => playNewOrderChime()}
                        className="bg-brand-dark hover:bg-brand-accent text-white px-4 py-2 text-xs font-mono font-bold uppercase tracking-wider transition-colors rounded-none flex items-center gap-1.5 active:scale-95"
                      >
                        <Play className="w-3 h-3 fill-current" />
                        Play Selected Tone
                      </button>
                    </div>
                  </div>

                </div>
              </div>
            )}

            {/* SUBTAB 2: RESERVATION SETTINGS */}
            {settingsSubTab === 'reservations' && (
              <div className="space-y-4 animate-fade-in">
                <div className="space-y-1 border-b border-brand-dark/5 pb-3">
                  <h3 className="font-serif text-base sm:text-lg font-bold text-brand-dark">
                    Table Reservations Control
                  </h3>
                  <p className="text-[11px] text-brand-muted leading-relaxed font-sans font-normal">
                    Turn table booking reservations ON or OFF. When disabled, customers cannot book tables online and will see a notice popup and banner.
                  </p>
                </div>

                <div className="max-w-2xl space-y-4">
                  {/* Enabled Toggle */}
                  <div className="flex items-center justify-between border border-brand-dark/10 p-3 sm:p-4 bg-[#FDFBF7]">
                    <div className="space-y-0.5">
                      <span className="block font-mono text-xs text-brand-dark font-bold uppercase tracking-wider">
                        TABLE RESERVATIONS (ONLINE BOOKING)
                      </span>
                      <span className="block text-[11px] text-brand-muted font-sans font-normal">
                        Toggle to immediately stop or start accepting online table reservations.
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setReservationsEnabled(!reservationsEnabled)}
                      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-none border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                        reservationsEnabled ? 'bg-emerald-700' : 'bg-red-700'
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-5 w-5 transform bg-white shadow ring-0 transition duration-200 ease-in-out ${
                          reservationsEnabled ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>

                  {/* Reservation Closed Notice Textarea */}
                  <div className="space-y-1">
                    <label htmlFor="settings-reservations-notice" className="block font-mono text-xs text-brand-accent uppercase tracking-widest font-bold">
                      RESERVATIONS CLOSED CUSTOM BANNER &amp; POPUP TEXT
                    </label>
                    <textarea
                      id="settings-reservations-notice"
                      rows={3}
                      required
                      value={reservationsNoticeText}
                      onChange={(e) => setReservationsNoticeText(e.target.value)}
                      className="w-full border border-brand-dark/10 p-2.5 text-xs font-mono focus:border-brand-dark outline-none bg-brand-beige/10 rounded-none resize-y"
                      placeholder="e.g. Table reservations are temporarily closed. Please telephone us to book a table!"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* SUBTAB 3: ANNOUNCEMENTS & TIMINGS */}
            {settingsSubTab === 'announcements' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-fade-in">
                
                {/* COLUMN 1: POPUP NOTICE MESSAGE */}
                <div className="lg:col-span-5 space-y-4">
                  <div className="space-y-1">
                    <h3 className="font-serif text-base sm:text-lg font-bold text-brand-dark border-b border-brand-dark/5 pb-2">
                      Popup Timing Notice
                    </h3>
                    <p className="text-[11px] text-brand-muted leading-relaxed font-sans font-normal">
                      Customize the temporary under-construction notice that pops up on both the homepage and takeaway ordering page.
                    </p>
                  </div>

                  <div className="space-y-3">
                    {/* Enabled Toggle */}
                    <div className="flex items-center justify-between border border-brand-dark/10 p-3 bg-brand-beige/5">
                      <div className="space-y-0.5">
                        <span className="block font-mono text-xs text-brand-dark font-bold uppercase tracking-wider">
                          SHOW POPUP ON LANDING PAGE
                        </span>
                        <span className="block text-[10px] text-brand-muted font-sans font-normal">
                          When enabled, the under-construction dialog pops up automatically.
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setNoticeEnabled(!noticeEnabled)}
                        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-none border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                          noticeEnabled ? 'bg-brand-accent' : 'bg-brand-dark/15'
                        }`}
                      >
                        <span
                          className={`pointer-events-none inline-block h-5 w-5 transform bg-white shadow ring-0 transition duration-200 ease-in-out ${
                            noticeEnabled ? 'translate-x-5' : 'translate-x-0'
                          }`}
                        />
                      </button>
                    </div>

                    {/* Text Description */}
                    <div className="space-y-1">
                      <label htmlFor="settings-notice-text" className="block font-mono text-xs text-brand-accent uppercase tracking-widest font-bold">
                        NOTICE DESCRIPTION TEXT
                      </label>
                      <textarea
                        id="settings-notice-text"
                        rows={3}
                        required
                        value={noticeText}
                        onChange={(e) => setNoticeText(e.target.value)}
                        className="w-full border border-brand-dark/10 p-2.5 text-xs font-mono focus:border-brand-dark outline-none bg-brand-beige/10 rounded-none resize-none"
                      />
                    </div>

                    {/* Contact Phone */}
                    <div className="space-y-1">
                      <label htmlFor="settings-notice-phone" className="block font-mono text-xs text-brand-accent uppercase tracking-widest font-bold">
                        DIRECT CALL NUMBER
                      </label>
                      <input
                        id="settings-notice-phone"
                        type="text"
                        required
                        value={noticePhone}
                        onChange={(e) => setNoticePhone(e.target.value)}
                        className="w-full border border-brand-dark/10 p-2 text-xs font-mono focus:border-brand-dark outline-none bg-brand-beige/10 rounded-none"
                      />
                    </div>

                    {/* Booking Page Specific Notice */}
                    <div className="border-t border-brand-dark/10 pt-3 mt-3 space-y-3">
                      <h4 className="font-serif text-sm font-bold text-brand-dark uppercase">
                        Book Table / Functions Specific Notice
                      </h4>
                      
                      <div className="flex items-center justify-between border border-brand-dark/10 p-3 bg-brand-beige/5">
                        <div className="space-y-0.5">
                          <span className="block font-mono text-xs text-brand-dark font-bold uppercase tracking-wider">
                            SHOW POPUP ON BOOKING PAGE
                          </span>
                          <span className="block text-[10px] text-brand-muted font-sans font-normal">
                            When enabled, the custom timing notice pops up on the Book Table page.
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setBookingNoticeEnabled(!bookingNoticeEnabled)}
                          className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-none border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                            bookingNoticeEnabled ? 'bg-brand-accent' : 'bg-brand-dark/15'
                          }`}
                        >
                          <span
                            className={`pointer-events-none inline-block h-5 w-5 transform bg-white shadow ring-0 transition duration-200 ease-in-out ${
                              bookingNoticeEnabled ? 'translate-x-5' : 'translate-x-0'
                            }`}
                          />
                        </button>
                      </div>

                      <div className="space-y-1">
                        <label htmlFor="settings-booking-notice-text" className="block font-mono text-xs text-brand-accent uppercase tracking-widest font-bold">
                          BOOKING NOTICE DESCRIPTION TEXT
                        </label>
                        <textarea
                          id="settings-booking-notice-text"
                          rows={4}
                          required
                          value={bookingNoticeText}
                          onChange={(e) => setBookingNoticeText(e.target.value)}
                          className="w-full border border-brand-dark/10 p-2.5 text-xs font-mono focus:border-brand-dark outline-none bg-brand-beige/10 rounded-none resize-none"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* COLUMN 2: WEEKLY OPENING TIMINGS */}
                <div className="lg:col-span-7 space-y-4">
                  <div className="space-y-1">
                    <h3 className="font-serif text-base sm:text-lg font-bold text-brand-dark border-b border-brand-dark/5 pb-2">
                      Weekly Opening Timings
                    </h3>
                    <p className="text-[11px] text-brand-muted leading-relaxed font-sans font-normal">
                      Modify the hours schedule presented inside the Opening Hours widget on the landing page.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {renderTimingField('time-mon', timingMonday, setTimingMonday, 'MONDAY HOURS')}
                    {renderTimingField('time-tue', timingTuesday, setTimingTuesday, 'TUESDAY HOURS')}
                    {renderTimingField('time-wed', timingWednesday, setTimingWednesday, 'WEDNESDAY HOURS')}
                    {renderTimingField('time-thu', timingThursday, setTimingThursday, 'THURSDAY HOURS')}
                    {renderTimingField('time-fri', timingFriday, setTimingFriday, 'FRIDAY HOURS')}
                    {renderTimingField('time-sat', timingSaturday, setTimingSaturday, 'SATURDAY HOURS')}
                    {renderTimingField('time-sun', timingSunday, setTimingSunday, 'SUNDAY HOURS')}
                    <div className="space-y-1">
                      <label htmlFor="time-offset" className="block font-mono text-[10px] text-brand-muted uppercase font-bold">WARNING OFFSET LABEL</label>
                      <input
                        id="time-offset"
                        type="text"
                        required
                        value={timingOffset}
                        onChange={(e) => setTimingOffset(e.target.value)}
                        className="w-full border border-brand-dark/10 p-2 text-xs font-mono focus:border-brand-dark outline-none bg-brand-beige/10 rounded-none"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* SUBTAB 4: FESTIVE OFFER SETTINGS */}
            {settingsSubTab === 'festive' && (
              <div className="space-y-4 animate-fade-in max-w-4xl">
                <div className="space-y-1 border-b border-brand-dark/5 pb-3">
                  <h3 className="font-serif text-base sm:text-lg font-bold text-brand-dark flex items-center gap-2">
                    <Sparkles className="w-4 h-4 sm:w-5 sm:h-5 text-brand-accent shrink-0" />
                    Special Offer &amp; Promotional Announcements
                  </h3>
                  <p className="text-[11px] text-brand-muted leading-relaxed font-sans font-normal">
                    Manage the Special Offer section displayed prominently on the landing page. Choose between uploading a graphic promotional banner (designed in Canva/Photoshop) or a structured text platter menu card.
                  </p>
                </div>

                {/* Main Toggle Switch */}
                <div className="flex items-center justify-between border border-brand-dark/10 p-3 sm:p-4 bg-[#FDFBF7]">
                  <div className="space-y-0.5">
                    <span className="block font-mono text-xs text-brand-dark font-bold uppercase tracking-wider">
                      DISPLAY SPECIAL OFFER ON LANDING PAGE
                    </span>
                    <span className="block text-[10px] text-brand-muted font-sans font-normal">
                      Toggle to show or hide the announcement section on the main page.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setFestiveEnabled(!festiveEnabled)}
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-none border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                      festiveEnabled ? 'bg-emerald-700' : 'bg-brand-dark/15'
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-5 w-5 transform bg-white shadow ring-0 transition duration-200 ease-in-out ${
                        festiveEnabled ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {/* Mode Selector */}
                <div className="space-y-1.5 border border-brand-dark/10 p-3 sm:p-4 bg-white">
                  <label className="block font-mono text-xs text-brand-accent uppercase tracking-widest font-bold">
                    Choose Display Format
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => setFestiveDisplayMode('banner')}
                      className={`p-3 text-left border transition-all flex items-start gap-3 rounded-none ${
                        festiveDisplayMode === 'banner'
                          ? 'border-brand-accent bg-brand-accent/10 shadow-sm'
                          : 'border-brand-dark/15 bg-white hover:border-brand-dark/30'
                      }`}
                    >
                      <ImageIcon className={`w-5 h-5 shrink-0 mt-0.5 ${festiveDisplayMode === 'banner' ? 'text-brand-accent' : 'text-brand-muted'}`} />
                      <div>
                        <span className="block font-mono text-xs font-bold text-brand-dark uppercase">
                          1. Graphic Banner Image (Recommended)
                        </span>
                        <span className="text-[11px] text-brand-muted font-sans leading-tight block pt-0.5">
                          Upload custom artwork designed in Photoshop, Canva, or Illustrator. Click connects directly to an orderable dish.
                        </span>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setFestiveDisplayMode('text')}
                      className={`p-3 text-left border transition-all flex items-start gap-3 rounded-none ${
                        festiveDisplayMode === 'text'
                          ? 'border-brand-accent bg-brand-accent/10 shadow-sm'
                          : 'border-brand-dark/15 bg-white hover:border-brand-dark/30'
                      }`}
                    >
                      <CookingPot className={`w-5 h-5 shrink-0 mt-0.5 ${festiveDisplayMode === 'text' ? 'text-brand-accent' : 'text-brand-muted'}`} />
                      <div>
                        <span className="block font-mono text-xs font-bold text-brand-dark uppercase">
                          2. Structured Text &amp; Platter Card
                        </span>
                        <span className="text-[11px] text-brand-muted font-sans leading-tight block pt-0.5">
                          Enter custom title, subheader, price, description, and list of platter course items in a green themed card.
                        </span>
                      </div>
                    </button>
                  </div>
                </div>

                {/* MODE 1: GRAPHIC BANNER IMAGE */}
                {festiveDisplayMode === 'banner' && (
                  <div className="space-y-4 border border-brand-dark/10 p-4 sm:p-5 bg-white animate-fade-in">
                    <div className="flex items-center justify-between border-b border-brand-dark/10 pb-2">
                      <span className="font-mono text-xs text-brand-accent font-bold uppercase tracking-widest flex items-center gap-1.5">
                        <ImageIcon className="w-4 h-4" />
                        Promotional Artwork &amp; Direct-Order Linking
                      </span>
                      {imageFestiveBanner && (
                        <button
                          type="button"
                          onClick={() => handleDeleteImage('festive_banner')}
                          className="text-rose-700 hover:text-rose-900 font-mono text-[10px] font-bold uppercase flex items-center gap-1 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Delete Banner
                        </button>
                      )}
                    </div>

                    {/* Image Upload and Live Preview */}
                    <div className="space-y-2">
                      <div className="w-full bg-[#FDFBF7] border-2 border-dashed border-brand-dark/20 overflow-hidden relative min-h-[160px] flex items-center justify-center p-2">
                        {imageFestiveBanner ? (
                          <div className="w-full relative group">
                            <img
                              src={imageFestiveBanner}
                              alt={festiveBannerAlt || 'Special Offer Banner'}
                              className="w-full max-h-[360px] object-contain mx-auto shadow-sm"
                            />
                            <div className="absolute top-2 right-2 bg-black/75 text-white font-mono text-[10px] px-2 py-0.5 uppercase tracking-wider font-bold">
                              Active Banner
                            </div>
                          </div>
                        ) : (
                          <div className="text-center p-6 space-y-2">
                            <ImageIcon className="w-10 h-10 text-brand-muted/50 mx-auto" />
                            <div className="font-mono text-xs font-bold text-brand-dark uppercase">
                              No Graphic Banner Uploaded
                            </div>
                            <p className="text-[11px] text-brand-muted max-w-sm mx-auto font-sans">
                              Upload your flyer, announcement image, or event banner (PNG, JPG, WEBP). Recommended size: 1200x500px or 16:9 ratio.
                            </p>
                          </div>
                        )}

                        {imageUploadLoading === 'festive_banner' && (
                          <div className="absolute inset-0 bg-brand-dark/70 backdrop-blur-xs flex items-center justify-center text-white font-mono text-xs font-bold uppercase tracking-wider gap-2">
                            <Loader2 className="w-5 h-5 animate-spin text-brand-accent" />
                            <span>Uploading Banner Image...</span>
                          </div>
                        )}
                      </div>

                      {/* Upload Button */}
                      <div className="flex flex-wrap gap-2 pt-1">
                        <label className="flex-1 bg-brand-dark hover:bg-brand-accent text-white py-2.5 px-4 text-center font-mono text-xs font-bold uppercase tracking-wider cursor-pointer active:scale-98 transition-all flex items-center justify-center gap-2">
                          <Upload className="w-4 h-4" />
                          <span>{imageFestiveBanner ? 'Upload New Banner / Replace' : 'Select Graphic Banner from Device'}</span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => handleImageFileChange(e, 'festive_banner')}
                            className="hidden"
                          />
                        </label>
                      </div>
                    </div>

                    {/* Direct-to-Dish / Target Action Configuration */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-brand-dark/10">
                      <div className="space-y-1">
                        <label className="block font-mono text-[11px] text-brand-accent uppercase tracking-widest font-bold flex items-center gap-1">
                          <MousePointerClick className="w-3.5 h-3.5" />
                          Target Dish to Order on Click
                        </label>
                        <select
                          value={festiveTargetDishId}
                          onChange={(e) => setFestiveTargetDishId(e.target.value)}
                          className="w-full border border-brand-dark/15 p-2 text-xs font-mono focus:border-brand-dark outline-none bg-white rounded-none"
                        >
                          <option value="">General Takeaway Menu (Browse all)</option>
                          <option value="booking">Table Reservation Page</option>
                          
                          {/* Categorized Dishes */}
                          {catalogCategories.map((cat) => {
                            const catDishes = catalogProducts.filter(p => String(p.categoryId) === String(cat.id) || p.category === cat.name);
                            if (catDishes.length === 0) return null;
                            return (
                              <optgroup key={cat.id} label={`Category: ${cat.name}`}>
                                {catDishes.map((dish) => (
                                  <option key={dish.id} value={dish.id}>
                                    {dish.name} (&euro;{dish.price.toFixed(2)})
                                  </option>
                                ))}
                              </optgroup>
                            );
                          })}

                          {/* Combo Deals */}
                          {catalogDeals && catalogDeals.length > 0 && (
                            <optgroup label="Special Deals &amp; Combos">
                              {catalogDeals.map((deal) => (
                                <option key={deal.id} value={deal.id}>
                                  {deal.title} (&euro;{deal.bundlePrice.toFixed(2)})
                                </option>
                              ))}
                            </optgroup>
                          )}
                        </select>
                        <span className="block text-[9px] text-brand-muted font-sans">
                          * When clicked, customer is navigated to ordering and the item customization modal opens instantly.
                        </span>
                      </div>

                      <div className="space-y-1">
                        <label className="block font-mono text-[11px] text-brand-accent uppercase tracking-widest font-bold">
                          Banner Alt Text / Title
                        </label>
                        <input
                          type="text"
                          value={festiveBannerAlt}
                          onChange={(e) => setFestiveBannerAlt(e.target.value)}
                          placeholder="e.g. Special Weekend Deal"
                          className="w-full border border-brand-dark/15 p-2 text-xs font-mono focus:border-brand-dark outline-none bg-white rounded-none"
                        />
                      </div>
                    </div>

                    {/* Call to Action Overlay Controls */}
                    <div className="space-y-2 pt-2 border-t border-brand-dark/10">
                      <div className="flex items-center justify-between">
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={festiveBannerCtaEnabled}
                            onChange={(e) => setFestiveBannerCtaEnabled(e.target.checked)}
                            className="w-4 h-4 text-emerald-600 focus:ring-emerald-500 rounded"
                          />
                          <span className="font-mono text-xs font-bold text-brand-dark">
                            Show &quot;Order Now&quot; Button Below Banner
                          </span>
                        </label>
                      </div>

                      {festiveBannerCtaEnabled && (
                        <div className="space-y-1">
                          <label className="block font-mono text-[10px] text-brand-accent uppercase tracking-widest font-bold">
                            CTA Button Text
                          </label>
                          <input
                            type="text"
                            value={festiveBannerCtaText}
                            onChange={(e) => setFestiveBannerCtaText(e.target.value)}
                            placeholder="e.g. Order Special Offer Online"
                            className="w-full border border-brand-dark/15 p-2 text-xs font-mono focus:border-brand-dark outline-none bg-white rounded-none"
                          />
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* MODE 2: STRUCTURED TEXT & PLATTER CARD */}
                {festiveDisplayMode === 'text' && (
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 border border-brand-dark/10 p-4 sm:p-5 bg-white animate-fade-in">
                    {/* Left Column: Basic Details */}
                    <div className="lg:col-span-6 space-y-3">
                      {/* Festive Header / Title */}
                      <div className="space-y-1">
                        <label htmlFor="settings-festive-header" className="block font-mono text-xs text-brand-accent uppercase tracking-widest font-bold">
                          Special Offer Header / Festival Name
                        </label>
                        <input
                          id="settings-festive-header"
                          type="text"
                          required
                          value={festiveHeader}
                          onChange={(e) => setFestiveHeader(e.target.value)}
                          className="w-full border border-brand-dark/10 p-2 text-xs font-mono focus:border-brand-dark outline-none bg-brand-beige/10 rounded-none"
                          placeholder="e.g. FATHER'S DAY DINNER"
                        />
                      </div>

                      {/* Subheader / Run Times */}
                      <div className="space-y-1">
                        <label htmlFor="settings-festive-subheader" className="block font-mono text-xs text-brand-accent uppercase tracking-widest font-bold">
                          Subheader / Run Days
                        </label>
                        <input
                          id="settings-festive-subheader"
                          type="text"
                          required
                          value={festiveSubheader}
                          onChange={(e) => setFestiveSubheader(e.target.value)}
                          className="w-full border border-brand-dark/10 p-2 text-xs font-mono focus:border-brand-dark outline-none bg-brand-beige/10 rounded-none"
                          placeholder="e.g. Running: Thursday — Friday — Monday"
                        />
                      </div>

                      {/* Price & Label Row */}
                      <div className="grid grid-cols-2 gap-2">
                        <div className="space-y-1">
                          <label htmlFor="settings-festive-price" className="block font-mono text-[10px] text-brand-accent uppercase tracking-widest font-bold">
                            Offer Price (&euro;)
                          </label>
                          <input
                            id="settings-festive-price"
                            type="text"
                            required
                            value={festivePrice}
                            onChange={(e) => setFestivePrice(e.target.value)}
                            className="w-full border border-brand-dark/10 p-2 text-xs font-mono focus:border-brand-dark outline-none bg-brand-beige/10 rounded-none"
                            placeholder="e.g. 35.00"
                          />
                        </div>

                        <div className="space-y-1">
                          <label htmlFor="settings-festive-price-label" className="block font-mono text-[10px] text-brand-accent uppercase tracking-widest font-bold">
                            Price Label
                          </label>
                          <input
                            id="settings-festive-price-label"
                            type="text"
                            required
                            value={festivePriceLabel}
                            onChange={(e) => setFestivePriceLabel(e.target.value)}
                            className="w-full border border-brand-dark/10 p-2 text-xs font-mono focus:border-brand-dark outline-none bg-brand-beige/10 rounded-none"
                            placeholder="e.g. FOR 2 PEOPLE:"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Right Column: Description & Items */}
                    <div className="lg:col-span-6 space-y-3">
                      {/* Offer Description */}
                      <div className="space-y-1">
                        <label htmlFor="settings-festive-desc" className="block font-mono text-xs text-brand-accent uppercase tracking-widest font-bold">
                          Main Offer Description
                        </label>
                        <textarea
                          id="settings-festive-desc"
                          rows={2}
                          required
                          value={festiveDescription}
                          onChange={(e) => setFestiveDescription(e.target.value)}
                          className="w-full border border-brand-dark/10 p-2 text-xs font-mono focus:border-brand-dark outline-none bg-brand-beige/10 rounded-none resize-none"
                          placeholder="Celebrate the festive weekend with..."
                        />
                      </div>

                      {/* Platter Items Editor */}
                      <div className="space-y-1">
                        <div className="flex justify-between items-baseline">
                          <label htmlFor="settings-festive-items" className="block font-mono text-xs text-brand-accent uppercase tracking-widest font-bold">
                            Platter Items List
                          </label>
                          <span className="text-[9px] font-mono text-brand-muted uppercase">Format: Name | Description</span>
                        </div>
                        <textarea
                          id="settings-festive-items"
                          rows={6}
                          required
                          value={festiveItems}
                          onChange={(e) => setFestiveItems(e.target.value)}
                          className="w-full border border-brand-dark/10 p-2 text-xs font-mono focus:border-brand-dark outline-none bg-brand-beige/10 rounded-none resize-y"
                          placeholder="Beef Nihari | Slow-cooked beef shank..."
                        />
                        <span className="block text-[9px] text-brand-muted leading-relaxed font-sans font-normal">
                          * Input each platter item on a new line. Separate item name and description with a pipe (<code>|</code>).
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* SUBTAB 5: GALLERY IMAGES SETTINGS */}
            {settingsSubTab === 'gallery' && (
              <div className="space-y-4 animate-fade-in">
                <div className="space-y-1 border-b border-brand-dark/5 pb-3 text-left">
                  <h3 className="font-serif text-base sm:text-lg font-bold text-brand-dark">
                    Self-Hosted Gallery Settings
                  </h3>
                  <p className="font-sans text-[11px] text-brand-muted font-normal">
                    Directly upload images onto your server hosting to replace Unsplash defaults. Supports JPG, PNG, and WEBP formats.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 text-left">
                  
                  {/* HERO BG IMAGE UPLOAD */}
                  <div className="border border-brand-dark/15 bg-white p-3 sm:p-4 space-y-2.5">
                    <span className="font-mono text-[9px] text-brand-accent uppercase font-bold tracking-widest block">1. HERO BANNER BACKGROUND</span>
                    <div className="aspect-video bg-brand-beige border border-brand-dark/5 overflow-hidden flex items-center justify-center relative">
                      {imageHeroBg ? (
                        <img src={imageHeroBg} alt="Hero Banner Preview" className="w-full h-full object-cover" />
                      ) : (
                        <span className="font-mono text-xs text-brand-muted">No custom image</span>
                      )}
                      {imageUploadLoading === 'hero_bg' && (
                        <div className="absolute inset-0 bg-brand-dark/60 backdrop-blur-sm flex items-center justify-center text-white font-mono text-xs font-bold uppercase tracking-wider">
                          UPLOADING...
                        </div>
                      )}
                    </div>
                    <div className="space-y-1">
                      <label className="block bg-brand-dark hover:bg-brand-accent text-white py-2 text-center font-mono text-[11px] font-bold uppercase tracking-wider cursor-pointer active:scale-98 transition-all">
                        <span>SELECT IMAGE</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => handleImageFileChange(e, 'hero_bg')}
                          className="hidden"
                        />
                      </label>
                      <p className="text-[8px] font-mono text-brand-muted text-center uppercase tracking-wide">
                        * Ideal size: 1600x800px
                      </p>
                    </div>
                  </div>

                  {/* HERITAGE LEFT IMAGE UPLOAD */}
                  <div className="border border-brand-dark/15 bg-white p-3 sm:p-4 space-y-2.5">
                    <span className="font-mono text-[9px] text-brand-accent uppercase font-bold tracking-widest block">2. HERITAGE KARAHI COOKING</span>
                    <div className="aspect-video bg-brand-beige border border-brand-dark/5 overflow-hidden flex items-center justify-center relative">
                      {imageHeritageLeft ? (
                        <img src={imageHeritageLeft} alt="Heritage Left Preview" className="w-full h-full object-cover" />
                      ) : (
                        <span className="font-mono text-xs text-brand-muted">No custom image</span>
                      )}
                      {imageUploadLoading === 'heritage_left' && (
                        <div className="absolute inset-0 bg-brand-dark/60 backdrop-blur-sm flex items-center justify-center text-white font-mono text-xs font-bold uppercase tracking-wider">
                          UPLOADING...
                        </div>
                      )}
                    </div>
                    <div className="space-y-1">
                      <label className="block bg-brand-dark hover:bg-brand-accent text-white py-2 text-center font-mono text-[11px] font-bold uppercase tracking-wider cursor-pointer active:scale-98 transition-all">
                        <span>SELECT IMAGE</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => handleImageFileChange(e, 'heritage_left')}
                          className="hidden"
                        />
                      </label>
                      <p className="text-[8px] font-mono text-brand-muted text-center uppercase tracking-wide">
                        * Ideal size: 600x600px
                      </p>
                    </div>
                  </div>

                  {/* HERITAGE RIGHT IMAGE UPLOAD */}
                  <div className="border border-brand-dark/15 bg-white p-3 sm:p-4 space-y-2.5">
                    <span className="font-mono text-[9px] text-brand-accent uppercase font-bold tracking-widest block">3. HERITAGE SKEWERS ROASTING</span>
                    <div className="aspect-video bg-brand-beige border border-brand-dark/5 overflow-hidden flex items-center justify-center relative">
                      {imageHeritageRight ? (
                        <img src={imageHeritageRight} alt="Heritage Right Preview" className="w-full h-full object-cover" />
                      ) : (
                        <span className="font-mono text-xs text-brand-muted">No custom image</span>
                      )}
                      {imageUploadLoading === 'heritage_right' && (
                        <div className="absolute inset-0 bg-brand-dark/60 backdrop-blur-sm flex items-center justify-center text-white font-mono text-xs font-bold uppercase tracking-wider">
                          UPLOADING...
                        </div>
                      )}
                    </div>
                    <div className="space-y-1">
                      <label className="block bg-brand-dark hover:bg-brand-accent text-white py-2 text-center font-mono text-[11px] font-bold uppercase tracking-wider cursor-pointer active:scale-98 transition-all">
                        <span>SELECT IMAGE</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => handleImageFileChange(e, 'heritage_right')}
                          className="hidden"
                        />
                      </label>
                      <p className="text-[8px] font-mono text-brand-muted text-center uppercase tracking-wide">
                        * Ideal size: 600x600px
                      </p>
                    </div>
                  </div>

                </div>
              </div>
            )}

            {/* SUBTAB 6: BUSINESS BASIC INFORMATION SETTINGS */}
            {settingsSubTab === 'business' && (
              <div className="space-y-4 animate-fade-in text-left">
                <div className="space-y-1 border-b border-brand-dark/5 pb-3">
                  <h3 className="font-serif text-base sm:text-lg font-bold text-brand-dark">
                    Business Basic Information Settings
                  </h3>
                  <p className="font-sans text-[11px] text-brand-muted font-normal">
                    Update the contact details, address, maps link, and emails shown in the footer and across the pages.
                  </p>
                </div>

                <div className="max-w-3xl grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
                  {/* Business Name */}
                  <div className="space-y-1">
                    <label htmlFor="settings-business-name" className="block font-mono text-xs text-brand-accent uppercase tracking-widest font-bold">
                      Business/Restaurant Name
                    </label>
                    <input
                      type="text"
                      id="settings-business-name"
                      value={businessName}
                      onChange={(e) => setBusinessName(e.target.value)}
                      className="w-full bg-[#FDFBF7] border border-brand-dark/15 p-2 font-mono text-xs focus:outline-none focus:border-brand-accent"
                      required
                    />
                  </div>

                  {/* Contact Email */}
                  <div className="space-y-1">
                    <label htmlFor="settings-business-email" className="block font-mono text-xs text-brand-accent uppercase tracking-widest font-bold">
                      Contact Email Address
                    </label>
                    <input
                      type="email"
                      id="settings-business-email"
                      value={businessEmail}
                      onChange={(e) => setBusinessEmail(e.target.value)}
                      className="w-full bg-[#FDFBF7] border border-brand-dark/15 p-2 font-mono text-xs focus:outline-none focus:border-brand-accent"
                      required
                    />
                  </div>

                  {/* Phone */}
                  <div className="space-y-1">
                    <label htmlFor="settings-business-phone" className="block font-mono text-xs text-brand-accent uppercase tracking-widest font-bold">
                      Telephone / Direct Line
                    </label>
                    <input
                      type="text"
                      id="settings-business-phone"
                      value={businessPhone}
                      onChange={(e) => setBusinessPhone(e.target.value)}
                      className="w-full bg-[#FDFBF7] border border-brand-dark/15 p-2 font-mono text-xs focus:outline-none focus:border-brand-accent"
                      required
                    />
                  </div>

                  {/* Mobile */}
                  <div className="space-y-1">
                    <label htmlFor="settings-business-mobile" className="block font-mono text-xs text-brand-accent uppercase tracking-widest font-bold">
                      Mobile Number
                    </label>
                    <input
                      type="text"
                      id="settings-business-mobile"
                      value={businessMobile}
                      onChange={(e) => setBusinessMobile(e.target.value)}
                      className="w-full bg-[#FDFBF7] border border-brand-dark/15 p-2 font-mono text-xs focus:outline-none focus:border-brand-accent"
                      required
                    />
                  </div>

                  {/* WhatsApp */}
                  <div className="space-y-1">
                    <label htmlFor="settings-business-whatsapp" className="block font-mono text-xs text-brand-accent uppercase tracking-widest font-bold">
                      WhatsApp Number
                    </label>
                    <input
                      type="text"
                      id="settings-business-whatsapp"
                      value={businessWhatsapp}
                      onChange={(e) => setBusinessWhatsapp(e.target.value)}
                      className="w-full bg-[#FDFBF7] border border-brand-dark/15 p-2 font-mono text-xs focus:outline-none focus:border-brand-accent"
                      required
                    />
                  </div>

                  {/* Google Maps Embed/Query Link */}
                  <div className="space-y-1 md:col-span-2">
                    <label htmlFor="settings-business-maps-url" className="block font-mono text-xs text-brand-accent uppercase tracking-widest font-bold">
                      Google Maps Location URL
                    </label>
                    <input
                      type="url"
                      id="settings-business-maps-url"
                      value={businessMapsUrl}
                      onChange={(e) => setBusinessMapsUrl(e.target.value)}
                      className="w-full bg-[#FDFBF7] border border-brand-dark/15 p-2 font-mono text-xs focus:outline-none focus:border-brand-accent"
                      required
                    />
                  </div>

                  {/* Address Textarea */}
                  <div className="space-y-1 md:col-span-2">
                    <label htmlFor="settings-business-address" className="block font-mono text-xs text-brand-accent uppercase tracking-widest font-bold">
                      Restaurant Address (Newlines allowed)
                    </label>
                    <textarea
                      id="settings-business-address"
                      value={businessAddress}
                      onChange={(e) => setBusinessAddress(e.target.value)}
                      rows={2}
                      className="w-full bg-[#FDFBF7] border border-brand-dark/15 p-2 font-mono text-xs focus:outline-none focus:border-brand-accent"
                      required
                    />
                  </div>

                </div>
              </div>
            )}

            {/* SUBTAB 7: ORDER NOTIFICATION EMAILS */}
            {settingsSubTab === 'notifications' && (
              <div className="space-y-4 animate-fade-in text-left">
                <div className="space-y-1 border-b border-brand-dark/5 pb-3">
                  <h3 className="font-serif text-base sm:text-lg font-bold text-brand-dark flex items-center gap-2">
                    <Mail className="w-4 h-4 sm:w-5 sm:h-5 text-brand-accent shrink-0" />
                    Order Notification Email Alerts
                  </h3>
                  <p className="font-sans text-[11px] text-brand-muted font-normal">
                    Manage the email addresses that receive complete order details automatically in real-time when new orders are placed.
                  </p>
                </div>

                <div className="max-w-2xl space-y-4">
                  {/* Add Email Form */}
                  <div className="border border-brand-dark/10 p-3 sm:p-4 bg-[#FDFBF7] space-y-3">
                    <span className="block font-mono text-xs text-brand-dark font-bold uppercase tracking-wider">
                      Add Recipient Email Address
                    </span>
                    <div className="flex gap-2">
                      <input
                        type="email"
                        placeholder="e.g. personal@example.com"
                        value={newNotificationEmail}
                        onChange={(e) => setNewNotificationEmail(e.target.value)}
                        className="flex-1 bg-white border border-brand-dark/15 p-2 font-mono text-xs focus:outline-none focus:border-brand-accent"
                      />
                      <button
                        type="button"
                        onClick={handleAddNotificationEmail}
                        className="bg-brand-dark hover:bg-brand-accent text-white px-4 py-2 text-xs font-mono font-bold uppercase tracking-wider transition-colors rounded-none"
                      >
                        Add Email
                      </button>
                    </div>
                  </div>

                  {/* Emails List Table */}
                  <div className="border border-brand-dark/10 overflow-hidden bg-white">
                    <table className="w-full text-left font-sans text-xs border-collapse">
                      <thead>
                        <tr className="bg-brand-dark text-white font-mono uppercase tracking-wider text-[10px]">
                          <th className="p-2.5">Notification Recipient Emails</th>
                          <th className="p-2.5 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {notificationEmails.length === 0 ? (
                          <tr>
                            <td colSpan={2} className="p-4 text-center text-brand-muted font-mono italic">
                              No notification emails configured.
                            </td>
                          </tr>
                        ) : (
                          notificationEmails.map((email) => (
                            <tr key={email} className="border-b border-brand-dark/5 hover:bg-brand-beige/5">
                              <td className="p-2.5 font-mono text-xs text-brand-dark font-medium">{email}</td>
                              <td className="p-2.5 text-right">
                                <button
                                  type="button"
                                  onClick={() => handleDeleteNotificationEmail(email)}
                                  className="text-red-600 hover:text-red-800 font-mono text-[10px] font-bold uppercase tracking-wider"
                                >
                                  [DELETE]
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* SUBTAB 8: SMTP SERVER SETTINGS */}
            {settingsSubTab === 'smtp' && (
              <div className="space-y-4 animate-fade-in text-left">
                <div className="space-y-1 border-b border-brand-dark/5 pb-3 flex justify-between items-center">
                  <div>
                    <h3 className="font-serif text-base sm:text-lg font-bold text-brand-dark flex items-center gap-2">
                      <Settings className="w-4 h-4 sm:w-5 sm:h-5 text-brand-accent shrink-0" />
                      SMTP Mail Server Configuration
                    </h3>
                    <p className="font-sans text-[11px] text-brand-muted font-normal">
                      Configure your outgoing mail server parameters to dispatch confirmation emails and OTP access codes securely.
                    </p>
                  </div>
                  {smtpSuccess && (
                    <span className="font-mono text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-300/40 px-2.5 py-1">
                      ✓ SMTP UPDATED
                    </span>
                  )}
                </div>

                <div className="max-w-2xl space-y-4">
                  <div className="border border-brand-dark/10 p-3 sm:p-4 bg-[#FDFBF7] space-y-3">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <div className="space-y-1 md:col-span-2">
                        <label className="block font-mono text-[10px] text-brand-dark font-bold uppercase tracking-wider">
                          SMTP HOST IP/DOMAIN
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. smtp.gmail.com"
                          value={smtpHost}
                          onChange={(e) => setSmtpHost(e.target.value)}
                          className="w-full bg-white border border-brand-dark/15 p-2 font-mono text-xs focus:outline-none focus:border-brand-accent"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="block font-mono text-[10px] text-brand-dark font-bold uppercase tracking-wider">
                          PORT
                        </label>
                        <input
                          type="number"
                          required
                          placeholder="e.g. 465"
                          value={smtpPort}
                          onChange={(e) => setSmtpPort(e.target.value)}
                          className="w-full bg-white border border-brand-dark/15 p-2 font-mono text-xs focus:outline-none focus:border-brand-accent"
                        />
                      </div>
                    </div>

                    <div className="flex items-center space-x-2 pt-1">
                      <input
                        type="checkbox"
                        id="smtp-secure"
                        checked={smtpSecure}
                        onChange={(e) => setSmtpSecure(e.target.checked)}
                        className="w-3.5 h-3.5 border-brand-dark/15 rounded-none accent-brand-accent"
                      />
                      <label htmlFor="smtp-secure" className="font-mono text-xs text-brand-dark uppercase font-bold cursor-pointer">
                        Use SSL/TLS Connection (Secure port 465)
                      </label>
                    </div>

                    <div className="space-y-1 pt-1.5 border-t border-brand-dark/10">
                      <label className="block font-mono text-[10px] text-brand-dark font-bold uppercase tracking-wider">
                        SMTP USERNAME (SENDER EMAIL)
                      </label>
                      <input
                        type="email"
                        required
                        placeholder="e.g. accounts@clayoven.ie"
                        value={smtpUser}
                        onChange={(e) => setSmtpUser(e.target.value)}
                        className="w-full bg-white border border-brand-dark/15 p-2 font-mono text-xs focus:outline-none focus:border-brand-accent"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="block font-mono text-[10px] text-brand-dark font-bold uppercase tracking-wider">
                        SMTP PASSWORD / GOOGLE APP PASSWORD
                      </label>
                      <input
                        type="password"
                        placeholder={smtpHasPassword ? "******** (unchanged)" : "Enter password..."}
                        value={smtpPassword}
                        onChange={(e) => setSmtpPassword(e.target.value)}
                        className="w-full bg-white border border-brand-dark/15 p-2 font-mono text-xs focus:outline-none focus:border-brand-accent"
                      />
                      <p className="text-[10px] text-brand-muted font-sans leading-relaxed">
                        ★ For security, passwords are encrypted. If using Google Workspace, enter your generated **Google App Password**.
                      </p>
                    </div>

                    <div className="pt-1.5 flex justify-end">
                      <button
                        type="button"
                        onClick={handleSaveSmtpSettings}
                        disabled={smtpLoading}
                        className="bg-brand-accent hover:bg-brand-dark text-white px-5 py-2 text-xs font-mono font-bold uppercase tracking-wider transition-colors rounded-none disabled:opacity-50"
                      >
                        {smtpLoading ? 'SAVING...' : 'SAVE SMTP CONFIGURATION'}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
            {settingsSubTab !== 'notifications' && settingsSubTab !== 'smtp' && (
              <div className="pt-4 border-t border-brand-dark/10 flex justify-end">
                <button
                  type="submit"
                  className="bg-brand-accent text-white hover:bg-brand-dark px-6 py-2.5 text-xs sm:text-sm font-mono font-bold uppercase tracking-wider transition-colors rounded-none shadow-sm active:scale-95"
                >
                  SAVE CONFIGURATIONS &amp; UPDATE LANDING
                </button>
              </div>
            )}
          </form>
        </div>
      )}

      {/* 2.5. TAB: FUNCTIONS & BANQUETS MANAGER */}
      {adminTab === 'functions' && (() => {
        const functionsList = bookings.filter(b => 
          b.id.startsWith('FUNC') || 
          b.diningArea.includes('Private Hall') || 
          b.partySize >= 12
        );
        return (
          <div className="bg-white border border-brand-dark/10 p-3 sm:p-5 space-y-4 animate-fade-in text-left" id="admin-functions-tab">
            
            <div className="border-b border-brand-dark/10 pb-3 flex justify-between items-center gap-3">
              <div className="space-y-0.5">
                <h2 className="font-serif text-lg sm:text-xl font-bold text-brand-dark flex items-center">
                  <Sparkles className="w-4 h-4 sm:w-5 sm:h-5 mr-2 text-brand-accent animate-pulse shrink-0" />
                  Functions &amp; Banquets Manager
                </h2>
                <p className="text-[11px] font-mono text-brand-muted">
                  Manage private venue hire, catering packages, and large party bookings.
                </p>
              </div>
              <span className="font-mono text-[11px] text-brand-muted bg-brand-dark/5 px-2 py-0.5 border border-brand-dark/10 shrink-0">
                {functionsList.length} Events
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-start">
              
              {/* Create a New Function Booking Form */}
              <form onSubmit={handleCreateFunction} className="lg:col-span-5 bg-brand-beige/5 border border-brand-dark/10 p-3.5 sm:p-4 space-y-3">
                <h3 className="font-serif text-base font-bold text-brand-dark border-b border-brand-dark/5 pb-1.5">
                  Register New Private Function
                </h3>

                {funcSuccess && (
                  <div className="p-2.5 bg-emerald-50 text-emerald-800 text-xs font-mono border border-emerald-200">
                    ✓ FUNCTION EVENT REGISTERED SUCCESSFULLY!
                  </div>
                )}

                {funcError && (
                  <div className="p-2.5 bg-amber-50 text-amber-800 text-xs font-mono border border-amber-200">
                    ⚠ {funcError}
                  </div>
                )}

                <div className="space-y-0.5">
                  <label className="block font-mono text-[9px] text-brand-accent uppercase tracking-widest font-bold">
                    Event / Customer Name
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Tanveer Birthday Bash"
                    value={funcName}
                    onChange={(e) => setFuncName(e.target.value)}
                    className="w-full border border-brand-dark/10 p-2 text-xs font-mono focus:border-brand-dark outline-none bg-white"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="space-y-0.5">
                    <label className="block font-mono text-[9px] text-brand-accent uppercase tracking-widest font-bold">
                      Email
                    </label>
                    <input
                      type="email"
                      required
                      placeholder="customer@email.com"
                      value={funcEmail}
                      onChange={(e) => setFuncEmail(e.target.value)}
                      className="w-full border border-brand-dark/10 p-2 text-xs font-mono focus:border-brand-dark outline-none bg-white"
                    />
                  </div>
                  <div className="space-y-0.5">
                    <label className="block font-mono text-[9px] text-brand-accent uppercase tracking-widest font-bold">
                      Telephone
                    </label>
                    <input
                      type="tel"
                      required
                      placeholder="089 489 9950"
                      value={funcPhone}
                      onChange={(e) => setFuncPhone(e.target.value)}
                      className="w-full border border-brand-dark/10 p-2 text-xs font-mono focus:border-brand-dark outline-none bg-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div className="space-y-0.5">
                    <label className="block font-mono text-[9px] text-brand-accent uppercase tracking-widest font-bold">
                      Date
                    </label>
                    <input
                      type="date"
                      required
                      value={funcDate}
                      onChange={(e) => setFuncDate(e.target.value)}
                      className="w-full border border-brand-dark/10 p-1.5 text-xs font-mono focus:border-brand-dark outline-none bg-white"
                    />
                  </div>
                  <div className="space-y-0.5">
                    <label className="block font-mono text-[9px] text-brand-accent uppercase tracking-widest font-bold">
                      Time Slot
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. 18:00"
                      value={funcTime}
                      onChange={(e) => setFuncTime(e.target.value)}
                      className="w-full border border-brand-dark/10 p-1.5 text-xs font-mono focus:border-brand-dark outline-none bg-white"
                    />
                  </div>
                  <div className="space-y-0.5">
                    <label className="block font-mono text-[9px] text-brand-accent uppercase tracking-widest font-bold">
                      Guests (Pax)
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="150"
                      required
                      value={funcGuests}
                      onChange={(e) => setFuncGuests(parseInt(e.target.value) || 15)}
                      className="w-full border border-brand-dark/10 p-1.5 text-xs font-mono focus:border-brand-dark outline-none bg-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="space-y-0.5">
                    <label className="block font-mono text-[9px] text-brand-accent uppercase tracking-widest font-bold">
                      Dining Area
                    </label>
                    <select
                      value={funcArea}
                      onChange={(e) => setFuncArea(e.target.value)}
                      className="w-full border border-brand-dark/10 p-2 text-xs font-mono focus:border-brand-dark outline-none bg-white"
                    >
                      <option value="Private Hall (Up to 50)">Private Vault (Up to 50)</option>
                      <option value="Indoor">Indoor Main Hall</option>
                      <option value="Outdoor Garden">Outdoor Zen Garden</option>
                      <option value="Whole Restaurant Venue">Whole Restaurant Venue (100+)</option>
                    </select>
                  </div>
                  <div className="space-y-0.5">
                    <label className="block font-mono text-[9px] text-brand-accent uppercase tracking-widest font-bold">
                      Catering Package
                    </label>
                    <select
                      value={funcPackage}
                      onChange={(e) => setFuncPackage(e.target.value)}
                      className="w-full border border-brand-dark/10 p-2 text-xs font-mono focus:border-brand-dark outline-none bg-white"
                    >
                      <option value="Custom Karahi Feast">Custom Karahi Feast</option>
                      <option value="Pakistani Banquet Feast (Silver)">Pakistani Banquet Feast (Silver)</option>
                      <option value="Royal Tandoori Buffet (Gold)">Royal Tandoori Buffet (Gold)</option>
                      <option value="Mughlai Barbecue Buffet">Mughlai Barbecue Buffet</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-0.5">
                  <label className="block font-mono text-[9px] text-brand-accent uppercase tracking-widest font-bold">
                    Special Requests / Setup
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Sound system, mic, customized balloons, or vegetarian buffet options..."
                    value={funcRequests}
                    onChange={(e) => setFuncRequests(e.target.value)}
                    className="w-full border border-brand-dark/10 p-2 text-xs font-mono focus:border-brand-dark outline-none bg-white resize-none"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full bg-brand-accent hover:bg-brand-dark text-white py-2.5 text-xs font-mono uppercase tracking-widest font-bold transition-all rounded-none shadow-sm active:scale-95"
                >
                  CONFIRM &amp; BOOK EVENT
                </button>
              </form>

              {/* Registered Functions Event List Display */}
              <div className="lg:col-span-7 space-y-3">
                <h3 className="font-serif text-base font-bold text-brand-dark border-b border-brand-dark/5 pb-1.5">
                  Upcoming Registered Functions
                </h3>

                <div className="space-y-2.5 max-h-[60vh] overflow-y-auto pr-1">
                  {functionsList.length === 0 ? (
                    <div className="text-center py-12 bg-brand-beige/5 border border-dashed border-brand-dark/15 p-4 space-y-1">
                      <Sparkles className="w-6 h-6 mx-auto text-brand-muted/40" />
                      <p className="font-serif text-sm font-bold text-brand-dark">No private functions registered yet.</p>
                      <p className="font-mono text-[11px] text-brand-muted italic">Register a new function using the form.</p>
                    </div>
                  ) : (
                    functionsList.map((fn) => {
                      const isCancelled = fn.status === 'Cancelled';
                      return (
                        <div key={fn.id} className={`p-3 sm:p-3.5 border border-brand-dark/15 hover:border-brand-dark bg-[#FDFBF7]/40 space-y-2.5 relative transition-all ${isCancelled ? 'opacity-40' : ''}`}>
                          <div className="flex justify-between items-start font-mono text-xs gap-2">
                            <div className="min-w-0">
                              <span className="font-bold text-brand-dark block truncate">EVENT ID: {fn.id}</span>
                              <span className="text-[10px] text-brand-muted">{new Date(fn.createdAt).toLocaleDateString()}</span>
                            </div>
                            <span className={`px-1.5 py-0.5 border text-[9px] font-bold uppercase shrink-0 ${
                              isCancelled
                                ? 'bg-red-50 text-red-700 border-red-200'
                                : fn.status === 'Pending'
                                ? 'bg-amber-50 text-amber-800 border-amber-200'
                                : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            }`}>
                              {fn.status}
                            </span>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-mono text-brand-muted border-t border-b border-brand-dark/5 py-1.5">
                            <div>
                              <span className="font-bold text-brand-dark block text-xs">{fn.name}</span>
                              <span className="block text-[11px] truncate">{fn.email}</span>
                              <span className="underline block text-[11px]">{fn.phone}</span>
                            </div>
                            <div className="text-[11px] space-y-0.5">
                              <div>Date: <span className="font-bold text-brand-dark">{fn.date} &bull; {fn.time}</span></div>
                              <div>Guests: <span className="font-bold text-brand-accent">{fn.partySize} Pax</span></div>
                              <div>Area: <span className="font-bold text-brand-dark">{fn.diningArea}</span></div>
                            </div>
                          </div>

                          {fn.specialRequests && (
                            <div className="p-2 bg-brand-beige border border-brand-dark/5 text-[11px] font-sans text-brand-dark/80 italic leading-relaxed">
                              ★ "{fn.specialRequests}"
                            </div>
                          )}

                          <div className="flex flex-wrap justify-end gap-1.5 items-center pt-1">
                            {fn.status === 'Pending' && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleUpdateBookingStatus(fn.id, 'Confirmed', true)}
                                  className="bg-emerald-700 hover:bg-emerald-800 text-white px-2.5 py-1 font-mono text-[10px] font-bold uppercase rounded-none transition-all border border-emerald-800"
                                >
                                  CONFIRM &amp; EMAIL
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleUpdateBookingStatus(fn.id, 'Cancelled')}
                                  className="border border-red-200 hover:border-red-600 text-red-600 px-2.5 py-1 font-mono text-[10px] font-bold uppercase rounded-none transition-all"
                                >
                                  CANCEL
                                </button>
                              </>
                            )}
                            {fn.status === 'Confirmed' && (
                              <>
                                <span className="text-[9px] font-bold text-emerald-800 bg-emerald-50 px-1.5 py-0.5 border border-emerald-300 uppercase">
                                  ✓ CONFIRMED
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleUpdateBookingStatus(fn.id, 'Confirmed', true)}
                                  className="border border-brand-dark/15 hover:border-brand-dark text-brand-dark px-2 py-0.5 font-mono text-[10px] font-bold uppercase rounded-none transition-all"
                                >
                                  RESEND EMAIL
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleUpdateBookingStatus(fn.id, 'Cancelled')}
                                  className="border border-red-200 hover:border-red-600 text-red-600 px-2 py-0.5 font-mono text-[10px] font-bold uppercase rounded-none transition-all"
                                >
                                  CANCEL
                                </button>
                              </>
                            )}
                            {fn.status === 'Cancelled' && (
                              <button
                                type="button"
                                onClick={() => handleUpdateBookingStatus(fn.id, 'Confirmed')}
                                className="border border-brand-dark/15 hover:border-brand-dark text-brand-dark px-2.5 py-1 font-mono text-[10px] font-bold uppercase rounded-none transition-all"
                              >
                                RESTORE
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {activeNewOrderNotification && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-4 animate-fade-in overflow-y-auto">
          <div className="bg-white border-2 border-brand-accent max-w-lg w-full shadow-2xl p-4 sm:p-6 relative my-auto animate-scale-up space-y-3 sm:space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-brand-dark/10 pb-2.5">
              <span className="font-mono text-xs sm:text-sm font-bold uppercase tracking-wider text-brand-accent flex items-center gap-2 animate-pulse">
                <span className="w-2 sm:w-2.5 h-2 sm:h-2.5 bg-red-600 rounded-full inline-block animate-ping"></span>
                🚨 NEW ORDER RECEIVED
              </span>
              <button
                type="button"
                onClick={() => setActiveNewOrderNotification(null)}
                className="text-brand-muted hover:text-brand-dark transition-colors p-1"
              >
                <X className="w-4 sm:w-5 h-4 sm:h-5" />
              </button>
            </div>

            <div className="space-y-3 max-h-[55vh] overflow-y-auto pr-1">
              <div className="bg-brand-beige/10 border border-brand-dark/5 p-3 space-y-2">
                <div className="flex justify-between items-center text-xs font-mono text-brand-dark">
                  <span><strong>ORDER ID:</strong> #{activeNewOrderNotification.id.slice(-6).toUpperCase()}</span>
                  <span className="uppercase font-bold text-[10px] text-brand-accent px-1.5 py-0.5 bg-brand-accent/10 border border-brand-accent/20">
                    {activeNewOrderNotification.serviceType}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs font-sans text-brand-muted pt-1">
                  <div>
                    <strong>Customer:</strong> {activeNewOrderNotification.customerInfo.name}
                  </div>
                  <div>
                    <strong>Phone:</strong> {activeNewOrderNotification.customerInfo.phone}
                  </div>
                  {activeNewOrderNotification.serviceType === 'delivery' && (
                    <div className="sm:col-span-2">
                      <strong>Address:</strong> {activeNewOrderNotification.customerInfo.address}
                    </div>
                  )}
                  <div className="sm:col-span-2">
                    <strong>Time:</strong> {activeNewOrderNotification.customerInfo.preferredTime}
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <span className="block font-mono text-[10px] text-brand-dark font-bold uppercase tracking-wider border-b border-brand-dark/5 pb-1">
                  Order Items
                </span>
                <div className="space-y-1.5">
                  {activeNewOrderNotification.items.map((item, idx) => (
                    <div key={idx} className="flex justify-between items-start text-xs font-sans text-brand-dark">
                      <div className="flex-1 pr-3">
                        <span className="font-bold font-mono text-[11px] text-brand-accent mr-1">
                          {item.quantity}x
                        </span>
                        <span>{item.name}</span>
                        {item.size && (
                          <span className="text-[10px] text-brand-muted block font-mono">
                            Size: {item.size}
                          </span>
                        )}
                        {item.notes && (
                          <span className="text-[10px] text-amber-700 block italic leading-tight">
                            ★ "{item.notes}"
                          </span>
                        )}
                      </div>
                      <span className="font-mono font-bold text-brand-muted">
                        €{(item.price * item.quantity).toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="border-t border-brand-dark/10 pt-2.5 space-y-1.5 font-mono text-xs text-brand-dark">
                <div className="flex justify-between text-brand-muted">
                  <span>Subtotal:</span>
                  <span>€{activeNewOrderNotification.subtotal.toFixed(2)}</span>
                </div>
                {activeNewOrderNotification.packagingFee > 0 && (
                  <div className="flex justify-between text-brand-muted">
                    <span>Packaging:</span>
                    <span>€{activeNewOrderNotification.packagingFee.toFixed(2)}</span>
                  </div>
                )}
                {(activeNewOrderNotification.deliveryFee ?? 0) > 0 && (
                  <div className="flex justify-between text-brand-muted">
                    <span>Delivery Fee:</span>
                    <span>€{(activeNewOrderNotification.deliveryFee ?? 0).toFixed(2)}</span>
                  </div>
                )}
                {((activeNewOrderNotification.discountAmount ?? 0) > 0 || activeNewOrderNotification.discountCode) && (
                  <div className="flex justify-between items-center text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-1">
                    <span className="flex flex-wrap items-center gap-1.5 font-bold">
                      <Tag className="w-3 h-3 shrink-0" />
                      <span>
                        {activeNewOrderNotification.isOneTimeVoucher ? 'One-Time Voucher' : 'Discount'}
                        {activeNewOrderNotification.discountCode ? ` (${activeNewOrderNotification.discountCode})` : ''}
                      </span>
                      {activeNewOrderNotification.discountType && activeNewOrderNotification.discountValue != null && (
                        <span className="text-[10px] font-normal px-1.5 py-0.2 bg-white border border-emerald-300 text-emerald-800 uppercase">
                          {activeNewOrderNotification.discountType === 'fixed'
                            ? `€${activeNewOrderNotification.discountValue.toFixed(2)} OFF`
                            : `${activeNewOrderNotification.discountValue}% OFF`}
                        </span>
                      )}
                    </span>
                    <span className="font-bold shrink-0">
                      -€{(activeNewOrderNotification.discountAmount ?? 0).toFixed(2)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between font-bold pt-1 border-t border-brand-dark/10">
                  <span>Total Amount:</span>
                  <span className="text-sm text-brand-accent">
                    €{activeNewOrderNotification.total.toFixed(2)}
                  </span>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-brand-dark/10 flex flex-col sm:flex-row gap-2">
              <button
                type="button"
                onClick={() => setActiveNewOrderNotification(null)}
                className="flex-1 border border-brand-dark/15 hover:border-brand-dark text-brand-dark py-2 sm:py-2.5 font-mono text-xs font-bold uppercase tracking-wider rounded-none active:scale-95 transition-all text-center"
              >
                Dismiss
              </button>
              <button
                type="button"
                onClick={() => {
                  const toReject = activeNewOrderNotification;
                  setActiveNewOrderNotification(null);
                  handleOpenRejectOrderModal(toReject);
                }}
                className="flex-1 border border-rose-300 hover:bg-rose-50 text-rose-700 py-2 sm:py-2.5 font-mono text-xs font-bold uppercase tracking-wider rounded-none active:scale-95 transition-all text-center flex items-center justify-center gap-1.5"
              >
                <Ban className="w-3.5 h-3.5" />
                Reject
              </button>
              <button
                type="button"
                onClick={() => handleAcceptOrder(activeNewOrderNotification.id)}
                className="flex-1 bg-brand-accent hover:bg-brand-dark text-white py-2 sm:py-2.5 font-mono text-xs font-bold uppercase tracking-wider rounded-none active:scale-95 transition-all text-center flex items-center justify-center gap-1.5 shadow-sm"
              >
                <Check className="w-3.5 h-3.5" />
                Accept
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* CANCELLATION / REJECTION MODAL */}
      {(rejectModalOrder || rejectItemTarget) && createPortal(
        <div className="fixed inset-0 z-[9999] bg-black/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-fade-in">
          <div className="bg-white border-2 border-rose-600 max-w-lg w-full p-4 sm:p-6 shadow-2xl space-y-4 relative my-auto animate-scale-in max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-start border-b border-brand-dark/10 pb-2.5">
              <div className="flex items-center gap-2 text-rose-700">
                <AlertTriangle className="w-4 sm:w-5 h-4 sm:h-5 shrink-0" />
                <h3 className="font-serif text-base sm:text-lg font-bold text-brand-dark">
                  {rejectModalOrder 
                    ? `Reject Order #${rejectModalOrder.id}`
                    : `Cancel Item from Order #${rejectItemTarget?.order.id}`
                  }
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setRejectModalOrder(null);
                  setRejectItemTarget(null);
                }}
                className="text-brand-muted hover:text-brand-dark p-1"
              >
                <X className="w-4 sm:w-5 h-4 sm:h-5" />
              </button>
            </div>

            {rejectItemTarget && (
              <div className="p-2.5 bg-amber-50 border border-amber-200 text-xs font-mono text-amber-900">
                Item to Cancel: <strong>{rejectItemTarget.order.items[rejectItemTarget.itemIndex]?.name}</strong> ({rejectItemTarget.order.items[rejectItemTarget.itemIndex]?.quantity}x &bull; €{(rejectItemTarget.order.items[rejectItemTarget.itemIndex]?.price * rejectItemTarget.order.items[rejectItemTarget.itemIndex]?.quantity).toFixed(2)})
              </div>
            )}

            {rejectModalOrder && (
              <div className="p-2.5 bg-rose-50 border border-rose-200 text-xs font-mono text-rose-900 flex flex-wrap justify-between items-center gap-1">
                <span>Customer: <strong>{rejectModalOrder.customerInfo.name}</strong></span>
                <span>Total: <strong>€{rejectModalOrder.total.toFixed(2)}</strong></span>
              </div>
            )}

            {/* Quick-select reason presets */}
            <div className="space-y-1.5">
              <label className="block font-mono text-[11px] font-bold uppercase text-brand-dark">
                Select Reason / Template:
              </label>
              <div className="flex flex-wrap gap-1.5">
                {(rejectModalOrder ? [
                  'Kitchen at maximum capacity',
                  'Item(s) out of stock',
                  'Outside delivery radius',
                  'Kitchen closing / closed',
                  'Customer requested cancellation',
                  'Other reason'
                ] : [
                  'Item out of stock / sold out',
                  'Ingredient unavailable',
                  'Customer requested removal',
                  'Kitchen unable to prepare',
                  'Other reason'
                ]).map((reasonPreset) => (
                  <button
                    key={reasonPreset}
                    type="button"
                    onClick={() => setCancellationReasonOption(reasonPreset)}
                    className={`px-2.5 py-1 font-mono text-[11px] font-bold border transition-all text-left ${
                      cancellationReasonOption === reasonPreset
                        ? 'bg-rose-700 text-white border-rose-700 shadow-xs'
                        : 'bg-white text-brand-dark border-brand-dark/15 hover:border-brand-dark/40'
                    }`}
                  >
                    {reasonPreset}
                  </button>
                ))}
              </div>
            </div>

            {/* Short custom description/notes */}
            <div className="space-y-1">
              <label className="block font-mono text-[11px] font-bold uppercase text-brand-dark">
                Short Description / Explanation:
              </label>
              <textarea
                value={cancellationCustomNote}
                onChange={(e) => setCancellationCustomNote(e.target.value)}
                rows={3}
                placeholder="Write specific details for the customer (e.g. 'Sorry, fresh Lamb Karahi is sold out this evening')..."
                className="w-full border border-brand-dark/20 p-2.5 font-sans text-xs text-brand-dark focus:border-rose-600 focus:outline-none bg-[#FDFBF7]/50"
              />
            </div>

            {/* Email dispatch toggle */}
            {rejectModalOrder && (
              <label className="flex items-start gap-2 cursor-pointer text-xs font-sans text-brand-dark pt-1">
                <input
                  type="checkbox"
                  checked={sendCancellationEmail}
                  onChange={(e) => setSendCancellationEmail(e.target.checked)}
                  className="mt-0.5 w-4 h-4 text-rose-600 border-brand-dark/20 rounded-none focus:ring-0"
                />
                <span className="font-mono text-[11px] text-brand-dark leading-tight">
                  Send polite cancellation email to customer ({rejectModalOrder.customerInfo.email})
                </span>
              </label>
            )}

            {/* Action buttons */}
            <div className="pt-3 border-t border-brand-dark/10 flex flex-col sm:flex-row gap-2 sm:gap-3">
              <button
                type="button"
                onClick={() => {
                  setRejectModalOrder(null);
                  setRejectItemTarget(null);
                }}
                disabled={cancellationSubmitting}
                className="flex-1 border border-brand-dark/15 hover:border-brand-dark text-brand-dark py-2 sm:py-2.5 font-mono text-xs font-bold uppercase tracking-wider rounded-none active:scale-95 transition-all text-center"
              >
                Go Back
              </button>
              <button
                type="button"
                disabled={cancellationSubmitting}
                onClick={rejectModalOrder ? handleConfirmOrderCancellation : handleConfirmItemCancellation}
                className="flex-1 bg-rose-700 hover:bg-rose-800 text-white py-2 sm:py-2.5 font-mono text-xs font-bold uppercase tracking-wider rounded-none active:scale-95 transition-all text-center flex items-center justify-center gap-1.5 shadow-sm"
              >
                {cancellationSubmitting ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Ban className="w-3.5 h-3.5" />
                )}
                {rejectModalOrder ? 'Confirm Reject Order' : 'Confirm Cancel Item'}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* STANDARD CONFIRMATION DIALOG MODAL */}
      {confirmModal?.isOpen && createPortal(
        <div className="fixed inset-0 z-[9999] bg-black/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-fade-in">
          <div
            className={`bg-white border-2 max-w-md w-full p-4 sm:p-6 shadow-2xl space-y-4 relative my-auto animate-scale-in text-left max-h-[90vh] overflow-y-auto ${
              confirmModal.isDanger ? 'border-rose-600' : 'border-brand-accent'
            }`}
          >
            <div className="flex items-start justify-between border-b border-brand-dark/10 pb-2.5">
              <div className="flex items-center gap-2">
                {confirmModal.isDanger ? (
                  <AlertTriangle className="w-4 sm:w-5 h-4 sm:h-5 text-rose-600 shrink-0" />
                ) : (
                  <ShieldCheck className="w-4 sm:w-5 h-4 sm:h-5 text-brand-accent shrink-0" />
                )}
                <h3 className="font-serif text-base sm:text-lg font-bold text-brand-dark">
                  {confirmModal.title}
                </h3>
              </div>
              <button
                type="button"
                disabled={confirmModal.loading}
                onClick={() => setConfirmModal(null)}
                className="text-brand-muted hover:text-brand-dark transition-colors disabled:opacity-50 p-1"
              >
                <X className="w-4 sm:w-5 h-4 sm:h-5" />
              </button>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-sans text-brand-dark font-medium leading-relaxed">
                {confirmModal.message}
              </p>
              {confirmModal.detail && (
                <p className="text-[11px] font-mono text-brand-muted bg-brand-beige/20 p-2 border border-brand-dark/5 leading-relaxed">
                  {confirmModal.detail}
                </p>
              )}
            </div>

            <div className="pt-3 border-t border-brand-dark/10 flex flex-col-reverse sm:flex-row gap-2 sm:gap-3 justify-end">
              <button
                type="button"
                disabled={confirmModal.loading}
                onClick={() => setConfirmModal(null)}
                className="px-4 py-2 border border-brand-dark/20 text-brand-dark hover:bg-brand-dark/5 font-mono text-xs font-bold uppercase tracking-wider rounded-none transition-colors disabled:opacity-50 text-center"
              >
                {confirmModal.cancelText || 'Cancel'}
              </button>
              <button
                type="button"
                disabled={confirmModal.loading}
                onClick={async () => {
                  setConfirmModal((prev) => (prev ? { ...prev, loading: true } : null));
                  try {
                    await confirmModal.onConfirm();
                  } finally {
                    setConfirmModal(null);
                  }
                }}
                className={`px-5 py-2 text-white font-mono text-xs font-bold uppercase tracking-wider rounded-none transition-all flex items-center justify-center gap-2 shadow-sm ${
                  confirmModal.isDanger
                    ? 'bg-rose-700 hover:bg-rose-800'
                    : 'bg-brand-accent hover:bg-brand-dark shadow-brand-accent/20'
                } disabled:opacity-50`}
              >
                {confirmModal.loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{confirmModal.confirmText || 'Confirm & Save'}</span>
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* 1. DISH CREATE / EDIT MODAL */}
      {isDishModalOpen && createPortal(
        <div className="fixed inset-0 z-[120] bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-fade-in text-left">
          <div className="bg-white border border-brand-dark/20 max-w-2xl w-full p-4 sm:p-6 space-y-4 sm:space-y-5 shadow-2xl my-4 sm:my-8 max-h-[90vh] overflow-y-auto font-sans">
            <div className="flex justify-between items-center border-b border-brand-dark/10 pb-2.5">
              <div className="flex items-center gap-2">
                <UtensilsCrossed className="w-4 sm:w-5 h-4 sm:h-5 text-brand-accent" />
                <h3 className="font-serif text-base sm:text-lg font-bold text-brand-dark">
                  {editingDish ? `Edit Dish: ${editingDish.name}` : 'Add New Dish to Menu'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsDishModalOpen(false)}
                className="text-brand-muted hover:text-brand-dark transition-colors p-1"
              >
                <X className="w-4 sm:w-5 h-4 sm:h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveDish} className="space-y-4">
              {/* Dish ID / SKU (Optional) */}
              <div className="space-y-1">
                <label className="block font-mono text-[10px] text-brand-accent uppercase tracking-widest font-bold">
                  Dish Code / SKU (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. BG-SMASH, PK-KARAHI (Leave blank to auto-generate)"
                  value={dishFormId}
                  onChange={(e) => setDishFormId(e.target.value)}
                  disabled={Boolean(editingDish)}
                  className={`w-full border border-brand-dark/15 p-2 text-xs font-mono focus:border-brand-dark outline-none bg-white rounded-none ${editingDish ? 'opacity-60 cursor-not-allowed bg-stone-50' : ''}`}
                />
              </div>

              {/* Name & Category */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                <div className="space-y-1">
                  <label className="block font-mono text-[10px] text-brand-accent uppercase tracking-widest font-bold">
                    Dish Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Lamb Karahi"
                    value={dishFormName}
                    onChange={(e) => setDishFormName(e.target.value)}
                    className="w-full border border-brand-dark/15 p-2 text-xs font-mono focus:border-brand-dark outline-none bg-white rounded-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block font-mono text-[10px] text-brand-accent uppercase tracking-widest font-bold">
                    Category *
                  </label>
                  <select
                    required
                    value={dishFormCategoryId}
                    onChange={(e) => setDishFormCategoryId(e.target.value)}
                    className="w-full border border-brand-dark/15 p-2 text-xs font-mono focus:border-brand-dark outline-none bg-white rounded-none"
                  >
                    {catalogCategories.map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Price & Veg Toggle */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 items-center">
                <div className="space-y-1">
                  <label className="block font-mono text-[10px] text-brand-accent uppercase tracking-widest font-bold">
                    Base Price (&euro;) *
                  </label>
                  <input
                    type="number"
                    step="0.05"
                    min="0"
                    required
                    value={dishFormPrice}
                    onChange={(e) => setDishFormPrice(e.target.value)}
                    className="w-full border border-brand-dark/15 p-2 text-xs font-mono focus:border-brand-dark outline-none bg-white rounded-none"
                  />
                </div>

                <div className="sm:pt-4">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={dishFormIsVeg}
                      onChange={(e) => setDishFormIsVeg(e.target.checked)}
                      className="w-4 h-4 text-emerald-600 focus:ring-emerald-500 rounded"
                    />
                    <span className="font-mono text-xs font-bold text-brand-dark">Vegetarian Dish</span>
                  </label>
                </div>
              </div>

              {/* Description */}
              <div className="space-y-1">
                <label className="block font-mono text-[10px] text-brand-accent uppercase tracking-widest font-bold">
                  Description
                </label>
                <textarea
                  rows={2}
                  placeholder="Describe ingredients, cooking style, included sides or flavor notes..."
                  value={dishFormDescription}
                  onChange={(e) => setDishFormDescription(e.target.value)}
                  className="w-full border border-brand-dark/15 p-2 text-xs font-sans focus:border-brand-dark outline-none bg-white resize-none rounded-none"
                />
              </div>

              {/* Portion / Size Variations Builder */}
              <div className="space-y-2 border border-brand-dark/10 p-3 bg-brand-beige/10">
                <div className="flex justify-between items-center">
                  <span className="font-mono text-[11px] font-bold text-brand-dark uppercase">
                    Portion / Size Variations (Optional)
                  </span>
                  <button
                    type="button"
                    onClick={() => setDishFormSizes([...dishFormSizes, { name: '', price: 0 }])}
                    className="text-brand-accent hover:text-brand-dark text-[10px] font-mono font-bold uppercase flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Add Size Option</span>
                  </button>
                </div>
                {dishFormSizes.length > 0 ? (
                  <div className="space-y-1.5">
                    {dishFormSizes.map((sz, sIdx) => (
                      <div key={sIdx} className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                        <input
                          type="text"
                          placeholder="e.g. 6 Pieces, 10 inch, Large"
                          value={sz.name}
                          onChange={(e) => {
                            const updated = [...dishFormSizes];
                            updated[sIdx].name = e.target.value;
                            setDishFormSizes(updated);
                          }}
                          className="flex-1 min-w-[120px] border border-brand-dark/15 p-1.5 text-xs font-mono bg-white rounded-none"
                        />
                        <div className="flex items-center gap-1">
                          <span className="text-xs font-mono">&euro;</span>
                          <input
                            type="number"
                            step="0.05"
                            placeholder="Price"
                            value={sz.price || ''}
                            onChange={(e) => {
                              const updated = [...dishFormSizes];
                              updated[sIdx].price = parseFloat(e.target.value) || 0;
                              setDishFormSizes(updated);
                            }}
                            className="w-20 border border-brand-dark/15 p-1.5 text-xs font-mono bg-white rounded-none"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => setDishFormSizes(dishFormSizes.filter((_, i) => i !== sIdx))}
                          className="text-rose-600 hover:text-rose-800 p-1"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-[11px] font-mono text-brand-muted italic">
                    No size variations. Base price will apply for this dish.
                  </p>
                )}
              </div>

              {/* 14 EU Allergens Selector */}
              <div className="space-y-2 border border-brand-dark/10 p-3 bg-brand-beige/10">
                <span className="font-mono text-[11px] font-bold text-brand-dark uppercase block">
                  Allergen Information (14 EU Standard Allergens)
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                  {ALLERGENS.map((allergen) => {
                    const isSelected = dishFormAllergens.includes(allergen.index);
                    return (
                      <button
                        key={allergen.index}
                        type="button"
                        onClick={() => {
                          if (isSelected) {
                            setDishFormAllergens(dishFormAllergens.filter(idx => idx !== allergen.index));
                          } else {
                            setDishFormAllergens([...dishFormAllergens, allergen.index]);
                          }
                        }}
                        className={`p-1.5 text-[10px] font-mono font-bold text-left border flex items-center justify-between transition-all rounded-none ${
                          isSelected
                            ? 'bg-amber-100 border-amber-400 text-amber-950 font-bold'
                            : 'bg-white border-brand-dark/10 text-brand-muted hover:border-brand-dark/30'
                        }`}
                      >
                        <span className="truncate">{allergen.index}. {allergen.name}</span>
                        {isSelected && <Check className="w-3 h-3 text-amber-800 shrink-0 ml-1" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Link Modifier Groups to this Dish */}
              {(() => {
                const selectedCategoryObj = catalogCategories.find(c => String(c.id) === String(dishFormCategoryId));
                const catGroupIds = selectedCategoryObj?.optionGroupIds || [];
                return (
                  <div className="space-y-2 border border-brand-dark/10 p-3 bg-brand-beige/10">
                    <div className="flex justify-between items-center">
                      <span className="font-mono text-[11px] font-bold text-brand-dark uppercase block">
                        Attach Modifier &amp; Choice Popups (Free Drinks, Dips, Sauces)
                      </span>
                    </div>

                    {catGroupIds.length > 0 && (
                      <div className="p-2 bg-amber-50/90 border border-amber-200 text-[10px] font-mono text-amber-900 leading-relaxed">
                        💡 <strong>Category Defaults Active:</strong> Dishes in <strong>{selectedCategoryObj?.name}</strong> automatically inherit: <strong>{catGroupIds.map(gId => catalogOptionGroups.find(g => String(g.id) === String(gId))?.title || `#${gId}`).join(', ')}</strong>. You can configure category-wide defaults in the <strong>Categories</strong> tab or add dish-specific options below.
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                      {catalogOptionGroups.map((grp) => {
                        const isDirectlyAttached = dishFormOptionGroupIds.some(id => String(id) === String(grp.id));
                        const isCategoryDefault = catGroupIds.some(id => String(id) === String(grp.id));
                        const isEffective = isDirectlyAttached || isCategoryDefault;
                        return (
                          <button
                            key={grp.id}
                            type="button"
                            onClick={() => {
                              if (isDirectlyAttached) {
                                setDishFormOptionGroupIds(dishFormOptionGroupIds.filter(id => String(id) !== String(grp.id)));
                              } else {
                                setDishFormOptionGroupIds([...dishFormOptionGroupIds, grp.id]);
                              }
                            }}
                            className={`p-2 text-xs font-mono text-left border flex items-center justify-between transition-all rounded-none ${
                              isEffective
                                ? 'bg-brand-accent/15 border-brand-accent text-brand-dark font-bold'
                                : 'bg-white border-brand-dark/10 text-brand-muted hover:border-brand-dark/30'
                            }`}
                          >
                            <div className="pr-1 min-w-0">
                              <div className="flex flex-wrap items-center gap-1">
                                <span className="font-bold truncate">{grp.title}</span>
                                {isCategoryDefault && (
                                  <span className="text-[8px] bg-amber-100 text-amber-900 border border-amber-300 px-1 py-0.2 font-mono font-bold uppercase shrink-0">
                                    Category Default
                                  </span>
                                )}
                              </div>
                              <span className="text-[9px] text-brand-muted block">
                                {grp.minSelection > 0 ? 'Mandatory' : 'Optional'} · Max: {grp.maxSelection}
                                {isCategoryDefault && !isDirectlyAttached ? ' · (Inherited)' : ''}
                              </span>
                            </div>
                            {isEffective ? (
                              <CheckSquare className="w-4 h-4 text-brand-accent shrink-0 ml-1" />
                            ) : (
                              <Square className="w-4 h-4 text-brand-muted shrink-0 ml-1" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}

              {/* Dish Photo */}
              <div className="space-y-1.5">
                <label className="block font-mono text-[10px] text-brand-accent uppercase tracking-widest font-bold">
                  Dish Image URL / Photo
                </label>
                <div className="space-y-2">
                  <div className="flex flex-wrap sm:flex-nowrap gap-2 items-center">
                    <input
                      type="text"
                      placeholder="https://... or click Upload to select photo"
                      value={dishFormImageUrl}
                      onChange={(e) => setDishFormImageUrl(e.target.value)}
                      className="flex-1 min-w-[180px] border border-brand-dark/15 p-2 text-xs font-mono focus:border-brand-dark outline-none bg-white rounded-none"
                    />
                    <label className="bg-brand-dark hover:bg-brand-accent text-white px-3 py-2 text-xs font-mono font-bold uppercase rounded-none cursor-pointer flex items-center justify-center gap-1.5 shrink-0 transition-colors">
                      {dishImageUploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                      <span>{dishImageUploading ? 'Processing...' : 'Upload'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        disabled={dishImageUploading}
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          setDishImageUploading(true);
                          try {
                            const compressed = await compressImage(file, 1000, 1000, 0.82);
                            setDishFormImageUrl(compressed);
                          } catch (err) {
                            console.error('Failed to compress image:', err);
                          } finally {
                            setDishImageUploading(false);
                          }
                        }}
                      />
                    </label>
                  </div>

                  {/* Image Preview Thumbnail in Modal */}
                  {dishFormImageUrl && (
                    <div className="flex items-center gap-3 p-2 bg-brand-dark/5 border border-brand-dark/10">
                      <div className="w-16 h-16 bg-brand-dark/10 border border-brand-dark/20 overflow-hidden flex-shrink-0 flex items-center justify-center">
                        <img src={dishFormImageUrl} alt="Preview" className="w-full h-full object-cover" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <span className="text-[10px] font-mono text-emerald-700 font-bold block">✓ Image ready to save</span>
                        <span className="text-[9px] font-mono text-brand-muted truncate block">
                          {dishFormImageUrl.startsWith('data:') ? 'Compressed web image' : dishFormImageUrl}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setDishFormImageUrl('')}
                        className="text-red-600 hover:text-red-800 text-[10px] font-mono font-bold uppercase px-2 py-1 border border-red-200 bg-white"
                        title="Remove photo"
                      >
                        Remove
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-3 border-t border-brand-dark/10 flex flex-col-reverse sm:flex-row justify-end gap-2 sm:gap-3">
                <button
                  type="button"
                  disabled={dishFormSubmitting}
                  onClick={() => setIsDishModalOpen(false)}
                  className="px-4 py-2 border border-brand-dark/20 text-brand-dark hover:bg-brand-dark/5 font-mono text-xs font-bold uppercase rounded-none transition-colors text-center"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={dishFormSubmitting}
                  className="bg-brand-accent hover:bg-brand-dark text-white px-5 py-2 font-mono text-xs font-bold uppercase tracking-wider rounded-none transition-all flex items-center justify-center gap-2 shadow-sm disabled:opacity-50"
                >
                  {dishFormSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{editingDish ? 'Save Dish Changes' : 'Create Dish'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* 2. CATEGORY CREATE / EDIT MODAL */}
      {isCategoryModalOpen && createPortal(
        <div className="fixed inset-0 z-[120] bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-fade-in text-left">
          <div className="bg-white border border-brand-dark/20 max-w-lg w-full p-4 sm:p-6 space-y-4 sm:space-y-5 shadow-2xl my-4 sm:my-8 font-sans max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center border-b border-brand-dark/10 pb-2.5">
              <div className="flex items-center gap-2">
                <Layers className="w-4 sm:w-5 h-4 sm:h-5 text-brand-accent" />
                <h3 className="font-serif text-base sm:text-lg font-bold text-brand-dark">
                  {editingCategory ? `Edit Category: ${editingCategory.name}` : 'Add New Category'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsCategoryModalOpen(false)}
                className="text-brand-muted hover:text-brand-dark transition-colors p-1"
              >
                <X className="w-4 sm:w-5 h-4 sm:h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCategory} className="space-y-4">
              <div className="space-y-1">
                <label className="block font-mono text-[10px] text-brand-accent uppercase tracking-widest font-bold">
                  Category Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Sizzlers & Grills"
                  value={categoryFormName}
                  onChange={(e) => setCategoryFormName(e.target.value)}
                  className="w-full border border-brand-dark/15 p-2 text-xs font-mono focus:border-brand-dark outline-none bg-white rounded-none"
                />
              </div>

              <div className="space-y-1">
                <label className="block font-mono text-[10px] text-brand-accent uppercase tracking-widest font-bold">
                  Description
                </label>
                <textarea
                  rows={2}
                  placeholder="Category description or chef specialty note..."
                  value={categoryFormDescription}
                  onChange={(e) => setCategoryFormDescription(e.target.value)}
                  className="w-full border border-brand-dark/15 p-2 text-xs font-sans focus:border-brand-dark outline-none bg-white resize-none rounded-none"
                />
              </div>

              {/* Category-Level Default Modifiers */}
              <div className="space-y-2 border border-brand-dark/10 p-3 bg-brand-beige/10">
                <span className="font-mono text-[11px] font-bold text-brand-dark uppercase block">
                  Default Modifier Groups for this Category
                </span>
                <p className="font-sans text-[11px] text-brand-muted">
                  All dishes inside this category will automatically display these modifier choices to customers.
                </p>
                <div className="space-y-1.5 pt-1">
                  {catalogOptionGroups.map((grp) => {
                    const isAttached = categoryFormOptionGroupIds.some(id => String(id) === String(grp.id));
                    return (
                      <button
                        key={grp.id}
                        type="button"
                        onClick={() => {
                          if (isAttached) {
                            setCategoryFormOptionGroupIds(categoryFormOptionGroupIds.filter(id => String(id) !== String(grp.id)));
                          } else {
                            setCategoryFormOptionGroupIds([...categoryFormOptionGroupIds, grp.id]);
                          }
                        }}
                        className={`w-full p-2 text-xs font-mono text-left border flex items-center justify-between transition-all rounded-none ${
                          isAttached
                            ? 'bg-brand-accent/15 border-brand-accent text-brand-dark font-bold'
                            : 'bg-white border-brand-dark/10 text-brand-muted hover:border-brand-dark/30'
                        }`}
                      >
                        <div>
                          <span className="block font-bold">{grp.title}</span>
                          <span className="text-[9px] text-brand-muted">
                            {grp.minSelection > 0 ? 'Mandatory' : 'Optional'} · Max: {grp.maxSelection}
                          </span>
                        </div>
                        {isAttached ? (
                          <CheckSquare className="w-4 h-4 text-brand-accent shrink-0" />
                        ) : (
                          <Square className="w-4 h-4 text-brand-muted shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-3 border-t border-brand-dark/10 flex flex-col-reverse sm:flex-row justify-end gap-2 sm:gap-3">
                <button
                  type="button"
                  disabled={categoryFormSubmitting}
                  onClick={() => setIsCategoryModalOpen(false)}
                  className="px-4 py-2 border border-brand-dark/20 text-brand-dark hover:bg-brand-dark/5 font-mono text-xs font-bold uppercase rounded-none transition-colors text-center"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={categoryFormSubmitting}
                  className="bg-brand-accent hover:bg-brand-dark text-white px-5 py-2 font-mono text-xs font-bold uppercase tracking-wider rounded-none transition-all flex items-center justify-center gap-2 shadow-sm disabled:opacity-50"
                >
                  {categoryFormSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{editingCategory ? 'Save Category' : 'Create Category'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* 3. OPTION GROUP CREATE / EDIT MODAL */}
      {isOptionGroupModalOpen && createPortal(
        <div className="fixed inset-0 z-[120] bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-fade-in text-left">
          <div className="bg-white border border-brand-dark/20 max-w-xl w-full p-4 sm:p-6 space-y-4 sm:space-y-5 shadow-2xl my-4 sm:my-8 max-h-[90vh] overflow-y-auto font-sans">
            <div className="flex justify-between items-center border-b border-brand-dark/10 pb-2.5">
              <div className="flex items-center gap-2">
                <Sliders className="w-4 sm:w-5 h-4 sm:h-5 text-brand-accent" />
                <h3 className="font-serif text-base sm:text-lg font-bold text-brand-dark">
                  {editingOptionGroup ? `Edit Group: ${editingOptionGroup.title}` : 'Create Modifier / Choice Group'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsOptionGroupModalOpen(false)}
                className="text-brand-muted hover:text-brand-dark transition-colors p-1"
              >
                <X className="w-4 sm:w-5 h-4 sm:h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveOptionGroup} className="space-y-4">
              <div className="space-y-1">
                <label className="block font-mono text-[10px] text-brand-accent uppercase tracking-widest font-bold">
                  Group Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Choose Free Drink, Extra Dips, Spice Level"
                  value={optionGroupFormTitle}
                  onChange={(e) => setOptionGroupFormTitle(e.target.value)}
                  className="w-full border border-brand-dark/15 p-2 text-xs font-mono focus:border-brand-dark outline-none bg-white rounded-none"
                />
              </div>

              {/* Min & Max Selections */}
              <div className="grid grid-cols-2 gap-3 sm:gap-4">
                <div className="space-y-1">
                  <label className="block font-mono text-[10px] text-brand-accent uppercase tracking-widest font-bold">
                    Min Selection (0 = Optional)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="10"
                    required
                    value={optionGroupFormMin}
                    onChange={(e) => setOptionGroupFormMin(parseInt(e.target.value) || 0)}
                    className="w-full border border-brand-dark/15 p-2 text-xs font-mono focus:border-brand-dark outline-none bg-white rounded-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block font-mono text-[10px] text-brand-accent uppercase tracking-widest font-bold">
                    Max Selection (1 = Single Choice)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="20"
                    required
                    value={optionGroupFormMax}
                    onChange={(e) => setOptionGroupFormMax(parseInt(e.target.value) || 1)}
                    className="w-full border border-brand-dark/15 p-2 text-xs font-mono focus:border-brand-dark outline-none bg-white rounded-none"
                  />
                </div>
              </div>

              {/* Choices / Items Rows */}
              <div className="space-y-2 border border-brand-dark/10 p-3 bg-brand-beige/10">
                <div className="flex justify-between items-center">
                  <span className="font-mono text-[11px] font-bold text-brand-dark uppercase">
                    Choices / Items
                  </span>
                  <button
                    type="button"
                    onClick={() => setOptionGroupFormItems([...optionGroupFormItems, { name: '', priceModifier: 0, isDefault: false }])}
                    className="text-brand-accent hover:text-brand-dark text-[10px] font-mono font-bold uppercase flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Add Choice</span>
                  </button>
                </div>

                <div className="space-y-1.5 max-h-[200px] overflow-y-auto pr-1">
                  {optionGroupFormItems.map((opt, oIdx) => (
                    <div key={oIdx} className="flex flex-wrap sm:flex-nowrap items-center gap-1.5 sm:gap-2">
                      <input
                        type="text"
                        placeholder="Choice name (e.g. Cola, Garlic Mayo)"
                        value={opt.name}
                        onChange={(e) => {
                          const updated = [...optionGroupFormItems];
                          updated[oIdx].name = e.target.value;
                          setOptionGroupFormItems(updated);
                        }}
                        className="flex-1 min-w-[120px] border border-brand-dark/15 p-1.5 text-xs font-mono bg-white rounded-none"
                      />
                      <div className="flex items-center gap-1">
                        <span className="text-xs font-mono">+&euro;</span>
                        <input
                          type="number"
                          step="0.05"
                          min="0"
                          placeholder="0.00"
                          value={opt.priceModifier}
                          onChange={(e) => {
                            const updated = [...optionGroupFormItems];
                            updated[oIdx].priceModifier = parseFloat(e.target.value) || 0;
                            setOptionGroupFormItems(updated);
                          }}
                          className="w-18 border border-brand-dark/15 p-1.5 text-xs font-mono bg-white rounded-none"
                        />
                      </div>
                      <label className="flex items-center gap-1 text-[10px] font-mono shrink-0 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={opt.isDefault}
                          onChange={(e) => {
                            const updated = [...optionGroupFormItems];
                            updated[oIdx].isDefault = e.target.checked;
                            setOptionGroupFormItems(updated);
                          }}
                          className="rounded"
                        />
                        <span>Default</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => setOptionGroupFormItems(optionGroupFormItems.filter((_, i) => i !== oIdx))}
                        className="text-rose-600 hover:text-rose-800 p-1"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-brand-dark/10 flex flex-col-reverse sm:flex-row justify-end gap-2 sm:gap-3">
                <button
                  type="button"
                  disabled={optionGroupFormSubmitting}
                  onClick={() => setIsOptionGroupModalOpen(false)}
                  className="px-4 py-2 border border-brand-dark/20 text-brand-dark hover:bg-brand-dark/5 font-mono text-xs font-bold uppercase rounded-none transition-colors text-center"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={optionGroupFormSubmitting}
                  className="bg-brand-accent hover:bg-brand-dark text-white px-5 py-2 font-mono text-xs font-bold uppercase tracking-wider rounded-none transition-all flex items-center justify-center gap-2 shadow-sm disabled:opacity-50"
                >
                  {optionGroupFormSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{editingOptionGroup ? 'Save Group' : 'Create Group'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* 4. DEAL CREATE / EDIT MODAL */}
      {isDealModalOpen && createPortal(
        <div className="fixed inset-0 z-[120] bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-fade-in text-left">
          <div className="bg-white border border-brand-dark/20 max-w-xl w-full p-4 sm:p-6 space-y-4 sm:space-y-5 shadow-2xl my-4 sm:my-8 font-sans max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center border-b border-brand-dark/10 pb-2.5">
              <div className="flex items-center gap-2">
                <Tag className="w-4 sm:w-5 h-4 sm:h-5 text-brand-accent" />
                <h3 className="font-serif text-base sm:text-lg font-bold text-brand-dark">
                  {editingDeal ? `Edit Deal: ${editingDeal.title}` : 'Create Meal Combo Deal'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsDealModalOpen(false)}
                className="text-brand-muted hover:text-brand-dark transition-colors p-1"
              >
                <X className="w-4 sm:w-5 h-4 sm:h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveDeal} className="space-y-4">
              <div className="space-y-1">
                <label className="block font-mono text-[10px] text-brand-accent uppercase tracking-widest font-bold">
                  Deal Package Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Pizza Deal 1 or Royal Karahi Feast"
                  value={dealFormTitle}
                  onChange={(e) => setDealFormTitle(e.target.value)}
                  className="w-full border border-brand-dark/15 p-2 text-xs font-mono focus:border-brand-dark outline-none bg-white rounded-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                <div className="space-y-1">
                  <label className="block font-mono text-[10px] text-brand-accent uppercase tracking-widest font-bold">
                    Bundle Price (&euro;) *
                  </label>
                  <input
                    type="number"
                    step="0.05"
                    min="0"
                    required
                    value={dealFormBundlePrice}
                    onChange={(e) => setDealFormBundlePrice(e.target.value)}
                    className="w-full border border-brand-dark/15 p-2 text-xs font-mono focus:border-brand-dark outline-none bg-white rounded-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block font-mono text-[10px] text-brand-accent uppercase tracking-widest font-bold">
                    Promotional Badge
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. POPULAR, SAVE €6.00"
                    value={dealFormBadge}
                    onChange={(e) => setDealFormBadge(e.target.value)}
                    className="w-full border border-brand-dark/15 p-2 text-xs font-mono focus:border-brand-dark outline-none bg-white rounded-none"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="block font-mono text-[10px] text-brand-accent uppercase tracking-widest font-bold">
                  Description
                </label>
                <textarea
                  rows={2}
                  placeholder="e.g. 10 inch pizza with chips and cold can of drink..."
                  value={dealFormDescription}
                  onChange={(e) => setDealFormDescription(e.target.value)}
                  className="w-full border border-brand-dark/15 p-2 text-xs font-sans focus:border-brand-dark outline-none bg-white resize-none rounded-none"
                />
              </div>

              {/* Deal Steps Builder */}
              <div className="space-y-2 border border-brand-dark/10 p-3 bg-brand-beige/10">
                <div className="flex justify-between items-center">
                  <span className="font-mono text-[11px] font-bold text-brand-dark uppercase">
                    Step-by-Step Choice Rules
                  </span>
                  <button
                    type="button"
                    onClick={() => setDealFormSteps([...dealFormSteps, { stepName: 'Choose Dish', categoryId: catalogCategories[0]?.id || '', count: 1 }])}
                    className="text-brand-accent hover:text-brand-dark text-[10px] font-mono font-bold uppercase flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Add Step</span>
                  </button>
                </div>

                <div className="space-y-1.5">
                  {dealFormSteps.map((st, stIdx) => (
                    <div key={stIdx} className="flex flex-wrap sm:flex-nowrap items-center gap-1.5 sm:gap-2">
                      <input
                        type="text"
                        placeholder="Step name (e.g. Choose 1 Main, Pick 2 Drinks)"
                        value={st.stepName}
                        onChange={(e) => {
                          const updated = [...dealFormSteps];
                          updated[stIdx].stepName = e.target.value;
                          setDealFormSteps(updated);
                        }}
                        className="flex-1 min-w-[120px] border border-brand-dark/15 p-1.5 text-xs font-mono bg-white rounded-none"
                      />
                      <select
                        value={st.categoryId}
                        onChange={(e) => {
                          const updated = [...dealFormSteps];
                          updated[stIdx].categoryId = e.target.value;
                          setDealFormSteps(updated);
                        }}
                        className="w-32 sm:w-36 border border-brand-dark/15 p-1.5 text-xs font-mono bg-white rounded-none"
                      >
                        {catalogCategories.map(c => (
                          <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                      </select>
                      <input
                        type="number"
                        min="1"
                        max="10"
                        value={st.count}
                        onChange={(e) => {
                          const updated = [...dealFormSteps];
                          updated[stIdx].count = parseInt(e.target.value) || 1;
                          setDealFormSteps(updated);
                        }}
                        className="w-14 sm:w-16 border border-brand-dark/15 p-1.5 text-xs font-mono bg-white rounded-none"
                        title="Count to choose"
                      />
                      <button
                        type="button"
                        onClick={() => setDealFormSteps(dealFormSteps.filter((_, i) => i !== stIdx))}
                        className="text-rose-600 hover:text-rose-800 p-1"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-brand-dark/10 flex flex-col-reverse sm:flex-row justify-end gap-2 sm:gap-3">
                <button
                  type="button"
                  disabled={dealFormSubmitting}
                  onClick={() => setIsDealModalOpen(false)}
                  className="px-4 py-2 border border-brand-dark/20 text-brand-dark hover:bg-brand-dark/5 font-mono text-xs font-bold uppercase rounded-none transition-colors text-center"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={dealFormSubmitting}
                  className="bg-brand-accent hover:bg-brand-dark text-white px-5 py-2 font-mono text-xs font-bold uppercase tracking-wider rounded-none transition-all flex items-center justify-center gap-2 shadow-sm disabled:opacity-50"
                >
                  {dealFormSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{editingDeal ? 'Save Deal' : 'Create Deal'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* VOUCHERS MANAGEMENT TAB */}
      {adminTab === 'vouchers' && (
        <AdminVouchersTab
          adminHeaders={adminHeaders}
          onUnauthorized={handleUnauthorized}
          onNotify={setNotificationBox}
          onViewOrder={() => setAdminTab('orders')}
        />
      )}

      {/* STANDARD FLOATING NOTIFICATION BOX */}
      {notificationBox?.isOpen && (
        <div className="fixed top-4 right-4 sm:top-6 sm:right-6 z-[130] w-[calc(100%-2rem)] sm:w-full max-w-md animate-slide-in-right">
          <div
            className={`p-3 sm:p-4 border shadow-2xl flex items-start gap-3 relative ${
              notificationBox.type === 'success'
                ? 'bg-emerald-50 border-emerald-600/40 text-emerald-950'
                : notificationBox.type === 'error'
                ? 'bg-rose-50 border-rose-600/40 text-rose-950'
                : 'bg-amber-50 border-amber-600/40 text-amber-950'
            }`}
          >
            <div className="shrink-0 mt-0.5">
              {notificationBox.type === 'success' ? (
                <CheckCircle2 className="w-4 sm:w-5 h-4 sm:h-5 text-emerald-700" />
              ) : notificationBox.type === 'error' ? (
                <AlertTriangle className="w-4 sm:w-5 h-4 sm:h-5 text-rose-700" />
              ) : (
                <Info className="w-4 sm:w-5 h-4 sm:h-5 text-amber-700" />
              )}
            </div>
            <div className="flex-1 pr-5 space-y-0.5">
              <h4 className="font-mono text-xs font-bold uppercase tracking-wider">
                {notificationBox.title}
              </h4>
              <p className="font-sans text-xs text-brand-dark/80 leading-relaxed">
                {notificationBox.message}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setNotificationBox(null)}
              className="absolute top-2.5 right-2.5 text-brand-muted hover:text-brand-dark transition-colors p-1"
            >
              <X className="w-3.5 sm:w-4 h-3.5 sm:h-4" />
            </button>
          </div>
        </div>
      )}

    </div>
  );
};
