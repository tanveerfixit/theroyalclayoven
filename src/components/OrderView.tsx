/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { createPortal } from 'react-dom';
import { ShoppingCart, Plus, Minus, Trash2, Check, ArrowRight, ArrowLeft, Clock, MapPin, Sparkles, ShoppingBag, ChevronLeft, ChevronRight, ChevronDown, ChevronUp, Phone, X, CookingPot, Tag, UtensilsCrossed, Sliders, CheckSquare, Square, Radio, Search, Leaf, Bike, Store } from 'lucide-react';
import { MenuItem, CartItem, Order, SelectedModifier, MenuCategory, OptionGroup, OptionItem, MenuDeal } from '../types';
import { MENU_ITEMS, CATEGORIES, ALLERGENS } from '../data/menu';
import {
  DeliverySchedule,
  DAY_NAMES,
  getDefaultDeliverySchedule,
  parseDeliverySchedule,
  getStoreOperatingStatus,
  getTakeawayTimeOptions,
  getEffectiveTimingForDate,
  getTodayDeliveryStatus,
  getTodayDeliveryTimeOptions,
  DeliveryZone,
  getDefaultDeliveryZones,
  parseDeliveryZones
} from '../utils/deliveryScheduler';
import { evaluatePromoCode, computeVoucherDiscount } from '../utils/promoCodes';
import { DiscountTier } from '../types';
import { userAuthHeaders } from '../utils/authHeaders';
import { BottomSheetDialog } from './BottomSheetDialog';

interface OrderViewProps {
  cart: CartItem[];
  setCart: React.Dispatch<React.SetStateAction<CartItem[]>>;
  addToCart: (
    item: MenuItem,
    size?: { name: string; price: number },
    notes?: string,
    modifiers?: SelectedModifier[],
    quantity?: number
  ) => void;
  removeFromCart: (cartItemId: string) => void;
  updateQuantity: (cartItemId: string, delta: number) => void;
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

export const OrderView: React.FC<OrderViewProps> = ({
  cart,
  setCart,
  addToCart,
  removeFromCart,
  updateQuantity,
  businessInfo: parentBusinessInfo,
  storeSettings
}) => {
  const [selectedCategory, setSelectedCategory] = React.useState<string>('Pakistani Cuisine');
  const [customNotes, setCustomNotes] = React.useState<{ [itemId: string]: string }>({});
  const [selectedSizes, setSelectedSizes] = React.useState<{ [itemId: string]: { name: string; price: number } }>({});
  
  // Checkout journey steps
  const [isCheckoutMode, setIsCheckoutMode] = React.useState(false);
  const [showMobileOrderSummary, setShowMobileOrderSummary] = React.useState(false);
  const [showWarningModal, setShowWarningModal] = React.useState(false);
  const [serviceType, setServiceType] = React.useState<'takeaway' | 'delivery'>('takeaway');

  const [noticeText, setNoticeText] = React.useState(localStorage.getItem('clay_oven_notice_text') || 'We are Still Working on Website, for online order please contact.');
  const [noticePhone, setNoticePhone] = React.useState(localStorage.getItem('clay_oven_notice_phone') || '089 489 9950');
  const [noticeEnabled, setNoticeEnabled] = React.useState(localStorage.getItem('clay_oven_notice_enabled') === 'true');
  const [takeawayEnabled, setTakeawayEnabled] = React.useState(localStorage.getItem('clay_oven_takeaway_enabled') !== 'false');
  const [takeawayNotice, setTakeawayNotice] = React.useState(localStorage.getItem('clay_oven_takeaway_notice') || 'We are temporarily not taking online orders. Please phone us to order directly!');
  const [showTakeawayWarningModal, setShowTakeawayWarningModal] = React.useState(false);
  const [takeawayCharges, setTakeawayCharges] = React.useState(parseFloat(localStorage.getItem('clay_oven_takeaway_charges') || '0.95'));
  const [deliveryChargesSetting, setDeliveryChargesSetting] = React.useState(parseFloat(localStorage.getItem('clay_oven_delivery_charges') || '3.00'));

  const [businessInfo, setBusinessInfo] = React.useState({
    phone: parentBusinessInfo.phone || '061 703 513',
  });

  React.useEffect(() => {
    setBusinessInfo({ phone: parentBusinessInfo.phone });
  }, [parentBusinessInfo]);

  // Sync settings with props
  React.useEffect(() => {
    if (!storeSettings || Object.keys(storeSettings).length === 0) return;
    const data = storeSettings;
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
      localStorage.setItem('clay_oven_notice_enabled', String(enabled));
    }
    if (data.clay_oven_takeaway_enabled !== undefined) {
      const enabled = data.clay_oven_takeaway_enabled !== 'false';
      setTakeawayEnabled(enabled);
      setShowTakeawayWarningModal(!enabled);
      localStorage.setItem('clay_oven_takeaway_enabled', String(enabled));
    } else {
      setShowTakeawayWarningModal(!takeawayEnabled);
    }
    if (data.clay_oven_takeaway_notice) {
      setTakeawayNotice(data.clay_oven_takeaway_notice);
      localStorage.setItem('clay_oven_takeaway_notice', data.clay_oven_takeaway_notice);
    }
    if (data.clay_oven_takeaway_charges !== undefined) {
      const charge = parseFloat(data.clay_oven_takeaway_charges);
      setTakeawayCharges(isNaN(charge) ? 0.95 : charge);
      localStorage.setItem('clay_oven_takeaway_charges', data.clay_oven_takeaway_charges);
    }
    if (data.clay_oven_delivery_charges !== undefined) {
      const charge = parseFloat(data.clay_oven_delivery_charges);
      setDeliveryChargesSetting(isNaN(charge) ? 3.00 : charge);
      localStorage.setItem('clay_oven_delivery_charges', data.clay_oven_delivery_charges);
    }
    if (data.clay_oven_delivery_zones) {
      const zones = parseDeliveryZones(data.clay_oven_delivery_zones);
      setDeliveryZones(zones);
      localStorage.setItem(
        'clay_oven_delivery_zones',
        typeof data.clay_oven_delivery_zones === 'string'
          ? data.clay_oven_delivery_zones
          : JSON.stringify(data.clay_oven_delivery_zones)
      );
    }
    if (data.clay_oven_delivery_schedule) {
      const sched = parseDeliverySchedule(data.clay_oven_delivery_schedule);
      setDeliverySchedule(sched);
      localStorage.setItem(
        'clay_oven_delivery_schedule',
        typeof data.clay_oven_delivery_schedule === 'string'
          ? data.clay_oven_delivery_schedule
          : JSON.stringify(data.clay_oven_delivery_schedule)
      );
    }
  }, [storeSettings]);
  
  // Delivery Zones state
  const [deliveryZones, setDeliveryZones] = React.useState<DeliveryZone[]>(() => {
    const saved = localStorage.getItem('clay_oven_delivery_zones');
    return parseDeliveryZones(saved);
  });
  const [selectedDeliveryZoneId, setSelectedDeliveryZoneId] = React.useState<string>(() => {
    const zones = parseDeliveryZones(localStorage.getItem('clay_oven_delivery_zones'));
    const activeZone = zones.find((z) => z.isActive) || zones[0];
    return activeZone ? activeZone.id : 'zone-shannon-local';
  });

  // Checkout inputs
  const [customerName, setCustomerName] = React.useState('');
  const [customerPhone, setCustomerPhone] = React.useState('');
  const [customerEmail, setCustomerEmail] = React.useState('');
  const [deliveryAddress, setDeliveryAddress] = React.useState('');
  const [eirCode, setEirCode] = React.useState('');
  const [preferredTime, setPreferredTime] = React.useState('As soon as possible (approx. 30-45 mins)');
  const [deliverySchedule, setDeliverySchedule] = React.useState<DeliverySchedule>(() => {
    const saved = localStorage.getItem('clay_oven_delivery_schedule');
    return parseDeliverySchedule(saved);
  });
  const [checkoutNotes, setCheckoutNotes] = React.useState('');
  const [validationError, setValidationError] = React.useState('');
  const [isSubmittingOrder, setIsSubmittingOrder] = React.useState(false);

  const [dishSearch, setDishSearch] = React.useState('');
  const [vegOnly, setVegOnly] = React.useState(false);

  // Promo / Discount code state
  const [promoInput, setPromoInput] = React.useState('');
  const [appliedPromoCode, setAppliedPromoCode] = React.useState<string | null>(null);
  const [appliedVoucher, setAppliedVoucher] = React.useState<{
    code: string;
    discountType: 'percent' | 'fixed';
    discountValue: number;
    minSubtotal: number;
    discountTiers?: DiscountTier[] | null;
  } | null>(null);
  const [isValidatingPromo, setIsValidatingPromo] = React.useState(false);
  const [promoFeedback, setPromoFeedback] = React.useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadUserProfile = () => {
    const storedUser = localStorage.getItem('clay_oven_google_user');
    if (storedUser) {
      try {
        const user = JSON.parse(storedUser);
        if (user.name) setCustomerName(user.name);
        if (user.email) setCustomerEmail(user.email);
        if (user.phone) setCustomerPhone(user.phone);
        if (user.address) setDeliveryAddress(user.address);
        if (user.eircode) setEirCode(user.eircode);
      } catch (err) {
        console.error('Failed to parse Google user data for checkout', err);
      }
    }
  };

  // Pre-fill user data from Google Login / Profile if available
  React.useEffect(() => {
    loadUserProfile();
    window.addEventListener('profile_updated', loadUserProfile);
    return () => {
      window.removeEventListener('profile_updated', loadUserProfile);
    };
  }, []);

  // Alert customer that the site is under construction when entering checkout mode (only if notice is enabled)
  React.useEffect(() => {
    if (isCheckoutMode && noticeEnabled) {
      setShowWarningModal(true);
    }
  }, [isCheckoutMode, noticeEnabled]);
  
  // Successful order indicator
  const [placedOrder, setPlacedOrder] = React.useState<Order | null>(null);

  // Category navigation scroll controls
  const categoriesRef = React.useRef<HTMLDivElement>(null);
  const [showLeftArrow, setShowLeftArrow] = React.useState(false);
  const [showRightArrow, setShowRightArrow] = React.useState(false);

  const updateArrows = () => {
    const el = categoriesRef.current;
    if (el) {
      const { scrollLeft, scrollWidth, clientWidth } = el;
      setShowLeftArrow(scrollLeft > 2);
      setShowRightArrow(scrollLeft < scrollWidth - clientWidth - 2);
    }
  };

  React.useEffect(() => {
    updateArrows();
    window.addEventListener('resize', updateArrows);
    // Double check sizes after a small delay to make sure layouts are ready
    const timer = setTimeout(updateArrows, 150);
    return () => {
      window.removeEventListener('resize', updateArrows);
      clearTimeout(timer);
    };
  }, [selectedCategory]);

  const scrollCategories = (direction: 'left' | 'right') => {
    const el = categoriesRef.current;
    if (el) {
      const scrollAmount = 150;
      el.scrollBy({
        left: direction === 'left' ? -scrollAmount : scrollAmount,
        behavior: 'smooth'
      });
    }
  };

  // Catalog database states
  const [catalogCategories, setCatalogCategories] = React.useState<MenuCategory[]>(() =>
    CATEGORIES.map((c, i) => ({ id: i + 1, name: c, slug: c.toLowerCase().replace(/[^a-z0-9]+/g, '-'), displayOrder: i }))
  );
  const [catalogProducts, setCatalogProducts] = React.useState<MenuItem[]>(MENU_ITEMS);
  const [catalogOptionGroups, setCatalogOptionGroups] = React.useState<OptionGroup[]>([]);
  const [catalogDeals, setCatalogDeals] = React.useState<MenuDeal[]>([]);

  React.useEffect(() => {
    const fetchCatalog = async () => {
      try {
        const res = await fetch('/api/menu/full');
        if (res.ok) {
          const data = await res.json();
          if (data.categories && data.categories.length > 0) setCatalogCategories(data.categories);
          if (data.products && data.products.length > 0) setCatalogProducts(data.products.filter((p: any) => p.isActive !== false));
          if (data.optionGroups) setCatalogOptionGroups(data.optionGroups);
          if (data.deals) setCatalogDeals(data.deals.filter((d: any) => d.isActive !== false));
        }
      } catch (e) {
        console.warn('Fallback to local menu catalog:', e);
      }
    };
    fetchCatalog();
  }, []);

  // Initialize prices/sizes for items
  React.useEffect(() => {
    const initialSizes: { [itemId: string]: { name: string; price: number } } = {};
    catalogProducts.forEach((item) => {
      if (item.sizeOptions && item.sizeOptions.length > 0) {
        initialSizes[item.id] = item.sizeOptions[0];
      }
    });
    setSelectedSizes(initialSizes);
  }, [catalogProducts]);

  // Helper to retrieve all active option groups applicable for a given item
  const getOptionGroupsForItem = (item: MenuItem): OptionGroup[] => {
    const result: OptionGroup[] = [];
    const addedGroupIds = new Set<string>();

    // 1. Direct item modifier groups
    if (item.optionGroupIds && item.optionGroupIds.length > 0) {
      item.optionGroupIds.forEach(gid => {
        const grp = catalogOptionGroups.find(g => String(g.id) === String(gid));
        if (grp && !addedGroupIds.has(String(grp.id)) && grp.isActive !== false) {
          result.push(grp);
          addedGroupIds.add(String(grp.id));
        }
      });
    }

    // 2. Category modifier groups
    const cat = catalogCategories.find(c => c.name === item.category || String(c.id) === String(item.categoryId));
    if (cat && cat.optionGroupIds && cat.optionGroupIds.length > 0) {
      cat.optionGroupIds.forEach(gid => {
        const grp = catalogOptionGroups.find(g => String(g.id) === String(gid));
        if (grp && !addedGroupIds.has(String(grp.id)) && grp.isActive !== false) {
          result.push(grp);
          addedGroupIds.add(String(grp.id));
        }
      });
    }

    return result;
  };

  // Food Customization Modal States
  const [customizationItem, setCustomizationItem] = React.useState<MenuItem | null>(null);
  const [customizationSize, setCustomizationSize] = React.useState<{ name: string; price: number } | undefined>(undefined);
  const [customizationModifiers, setCustomizationModifiers] = React.useState<{ [groupId: string]: SelectedModifier[] }>({});
  const [customizationNotes, setCustomizationNotes] = React.useState<string>('');
  const [customizationQuantity, setCustomizationQuantity] = React.useState<number>(1);

  // Combo Deal Customizer Modal States
  const [dealModalItem, setDealModalItem] = React.useState<MenuDeal | null>(null);
  const [dealStepSelections, setDealStepSelections] = React.useState<{ [stepIdx: number]: MenuItem[] }>({});
  const [dealNotes, setDealNotes] = React.useState<string>('');

  const handleSizeChange = (itemId: string, sizeName: string) => {
    const item = catalogProducts.find((i) => i.id === itemId);
    if (item && item.sizeOptions) {
      const selectedOption = item.sizeOptions.find((opt) => opt.name === sizeName);
      if (selectedOption) {
        setSelectedSizes((prev) => ({ ...prev, [itemId]: selectedOption }));
      }
    }
  };

  const executeAddToCart = (
    item: MenuItem,
    size?: { name: string; price: number },
    notes?: string,
    modifiers?: SelectedModifier[],
    quantity: number = 1
  ) => {
    addToCart(item, size, notes, modifiers, quantity);

    // Clear notes for this item once added to improve UX
    setCustomNotes((prev) => ({ ...prev, [item.id]: '' }));
    
    // Quick visual cue of addition
    const notification = document.getElementById(`added-notif-${item.id}`);
    if (notification) {
      notification.classList.remove('opacity-0');
      notification.classList.add('opacity-100');
      setTimeout(() => {
        notification.classList.remove('opacity-100');
        notification.classList.add('opacity-0');
      }, 2000);
    }
  };

  const handleOpenCustomization = (item: MenuItem) => {
    const applicableGroups = getOptionGroupsForItem(item);
    const hasSizes = item.sizeOptions && item.sizeOptions.length > 0;

    // If item has sizes OR modifier groups, open the interactive customization popup
    if (hasSizes || applicableGroups.length > 0) {
      setCustomizationItem(item);
      setCustomizationSize(selectedSizes[item.id] || (hasSizes ? item.sizeOptions![0] : undefined));
      setCustomizationNotes(customNotes[item.id] || '');
      setCustomizationQuantity(1);

      // Pre-select default options for mandatory groups
      const initialMods: { [groupId: string]: SelectedModifier[] } = {};
      applicableGroups.forEach(grp => {
        const defaultOpt = grp.options.find(o => o.isDefault) || (grp.minSelection > 0 ? grp.options[0] : null);
        if (defaultOpt) {
          initialMods[String(grp.id)] = [{
            groupId: grp.id,
            groupTitle: grp.title,
            optionId: defaultOpt.id,
            optionName: defaultOpt.name,
            price: defaultOpt.priceModifier || 0,
            quantity: 1
          }];
        } else {
          initialMods[String(grp.id)] = [];
        }
      });
      setCustomizationModifiers(initialMods);
      return;
    }

    // Direct add for simple standalone items with no options
    const size = selectedSizes[item.id];
    const notes = customNotes[item.id] || '';
    executeAddToCart(item, size, notes, undefined, 1);
  };

  const handleUpdateModifierQuantity = (group: OptionGroup, option: OptionItem, delta: number) => {
    const gid = String(group.id);
    const current = customizationModifiers[gid] || [];
    const existingIndex = current.findIndex(m => String(m.optionId) === String(option.id));
    const currentTotalGroupQty = current.reduce((sum, m) => sum + (m.quantity || 1), 0);

    if (existingIndex >= 0) {
      const currentQty = current[existingIndex].quantity || 1;
      const newQty = currentQty + delta;
      if (newQty <= 0) {
        // Remove item from selection
        setCustomizationModifiers(prev => ({
          ...prev,
          [gid]: current.filter((_, idx) => idx !== existingIndex)
        }));
      } else {
        if (delta > 0 && currentTotalGroupQty >= group.maxSelection) {
          return; // limit reached
        }
        const updated = [...current];
        updated[existingIndex] = {
          ...updated[existingIndex],
          quantity: newQty
        };
        setCustomizationModifiers(prev => ({
          ...prev,
          [gid]: updated
        }));
      }
    } else if (delta > 0) {
      if (currentTotalGroupQty < group.maxSelection) {
        setCustomizationModifiers(prev => ({
          ...prev,
          [gid]: [
            ...current,
            {
              groupId: group.id,
              groupTitle: group.title,
              optionId: option.id,
              optionName: option.name,
              price: option.priceModifier || 0,
              quantity: 1
            }
          ]
        }));
      }
    }
  };

  const handleToggleModifierOption = (group: OptionGroup, option: OptionItem) => {
    const gid = String(group.id);
    const current = customizationModifiers[gid] || [];
    const isAlreadySelected = current.some(m => String(m.optionId) === String(option.id));

    if (group.maxSelection === 1) {
      // Single choice radio
      setCustomizationModifiers(prev => ({
        ...prev,
        [gid]: [{
          groupId: group.id,
          groupTitle: group.title,
          optionId: option.id,
          optionName: option.name,
          price: option.priceModifier || 0,
          quantity: 1
        }]
      }));
    } else {
      // Multi-choice add-on
      const currentTotalGroupQty = current.reduce((sum, m) => sum + (m.quantity || 1), 0);
      if (isAlreadySelected) {
        setCustomizationModifiers(prev => ({
          ...prev,
          [gid]: current.filter(m => String(m.optionId) !== String(option.id))
        }));
      } else {
        if (currentTotalGroupQty < group.maxSelection) {
          setCustomizationModifiers(prev => ({
            ...prev,
            [gid]: [
              ...current,
              {
                groupId: group.id,
                groupTitle: group.title,
                optionId: option.id,
                optionName: option.name,
                price: option.priceModifier || 0,
                quantity: 1
              }
            ]
          }));
        }
      }
    }
  };

  const handleConfirmCustomization = () => {
    if (!customizationItem) return;

    // Flatten all selected modifiers from each group
    const allSelectedModifiers: SelectedModifier[] = (Object.values(customizationModifiers) as SelectedModifier[][]).flat();

    executeAddToCart(
      customizationItem,
      customizationSize,
      customizationNotes.trim() || undefined,
      allSelectedModifiers.length > 0 ? allSelectedModifiers : undefined,
      customizationQuantity
    );

    setCustomizationItem(null);
    setCustomizationModifiers({});
    setCustomizationNotes('');
    setCustomizationQuantity(1);
  };

  // Combo Deal handlers
  const handleOpenDealModal = (deal: MenuDeal) => {
    setDealModalItem(deal);
    const initialSteps: { [stepIdx: number]: MenuItem[] } = {};
    deal.steps.forEach((step, idx) => {
      const stepItems = catalogProducts.filter(p => p.category === step.categoryName || String(p.categoryId) === String(step.categoryId));
      initialSteps[idx] = stepItems.slice(0, step.count || 1);
    });
    setDealStepSelections(initialSteps);
    setDealNotes('');
  };

  const handleConfirmDeal = () => {
    if (!dealModalItem) return;

    // Format choices into notes
    const stepSummaries: string[] = [];
    dealModalItem.steps.forEach((st, idx) => {
      const selected = dealStepSelections[idx] || [];
      if (selected.length > 0) {
        stepSummaries.push(`${st.stepName}: ${selected.map(s => s.name).join(', ')}`);
      }
    });

    const fullDealNotes = [
      ...stepSummaries,
      dealNotes.trim()
    ].filter(Boolean).join(' | ');

    // Add deal as special MenuItem item
    const dealAsMenuItem: MenuItem = {
      id: `DEAL-${dealModalItem.id}`,
      name: `🎁 ${dealModalItem.title}`,
      price: dealModalItem.bundlePrice,
      description: dealModalItem.description,
      category: 'Deals & Offers'
    };

    addToCart(dealAsMenuItem, undefined, fullDealNotes, undefined, 1);
    setDealModalItem(null);
    setDealStepSelections({});
    setDealNotes('');
  };

  // Auto-open customization modal if user clicked a specific dish/deal from the Festive / Special Offer banner
  React.useEffect(() => {
    const pendingDishId = localStorage.getItem('clay_oven_pending_order_dish_id');
    if (!pendingDishId || catalogProducts.length === 0) return;

    // 1. Check if target is a Deal
    if (pendingDishId.startsWith('deal-')) {
      const rawDealId = pendingDishId.replace('deal-', '');
      const matchedDeal = catalogDeals.find(d => String(d.id) === String(rawDealId));
      if (matchedDeal) {
        localStorage.removeItem('clay_oven_pending_order_dish_id');
        setSelectedCategory('🎁 Deals & Offers');
        handleOpenDealModal(matchedDeal);
        setTimeout(() => {
          const el = document.getElementById(`deal-card-${matchedDeal.id}`);
          if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 300);
        return;
      }
    }

    // 2. Check if target is a Product / Dish
    const cleanDishId = pendingDishId.startsWith('dish-') ? pendingDishId.replace('dish-', '') : pendingDishId;
    const matchedProduct = catalogProducts.find(p => String(p.id) === String(cleanDishId) || String(p.id) === String(pendingDishId));
    if (matchedProduct) {
      localStorage.removeItem('clay_oven_pending_order_dish_id');
      if (matchedProduct.category) {
        setSelectedCategory(matchedProduct.category);
      }
      const preferredTimeStored = localStorage.getItem('clay_oven_preferred_platter_time');
      if (preferredTimeStored) {
        setPreferredTime(preferredTimeStored);
        setCustomNotes(prev => ({
          ...prev,
          [matchedProduct.id]: preferredTimeStored
        }));
        localStorage.removeItem('clay_oven_preferred_platter_time');
      }
      handleOpenCustomization(matchedProduct);
      setTimeout(() => {
        const el = document.getElementById(`dish-card-${matchedProduct.id}`);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 300);
    }
  }, [catalogProducts, catalogDeals]);

  // Calculations
  const subtotal = cart.reduce((acc, curr) => {
    const basePrice = curr.selectedSize ? curr.selectedSize.price : curr.menuItem.price;
    const modExtra = curr.selectedModifiers
      ? curr.selectedModifiers.reduce((mAcc, m) => mAcc + (m.price || 0) * (m.quantity || 1), 0)
      : 0;
    return acc + (basePrice + modExtra) * curr.quantity;
  }, 0);
  
  const activeDeliveryZone = React.useMemo(() => {
    return deliveryZones.find((z) => z.id === selectedDeliveryZoneId) || deliveryZones.find((z) => z.isActive) || deliveryZones[0];
  }, [deliveryZones, selectedDeliveryZoneId]);

  const packagingFee = subtotal > 0 ? takeawayCharges : 0.00;
  const deliveryCharges = serviceType === 'delivery' ? (activeDeliveryZone ? activeDeliveryZone.fee : deliveryChargesSetting) : 0.00;
  const activePromo = React.useMemo(() => {
    if (!appliedPromoCode) {
      return { valid: false, code: null, discountAmount: 0, discountPercent: 0, error: null };
    }
    if (appliedVoucher && appliedVoucher.code === appliedPromoCode) {
      const computed = computeVoucherDiscount({
        subtotal,
        discountType: appliedVoucher.discountType,
        discountValue: appliedVoucher.discountValue,
        minSubtotal: appliedVoucher.minSubtotal,
        discountTiers: appliedVoucher.discountTiers,
      });
      if (!computed.valid) {
        return {
          valid: false,
          code: null,
          discountAmount: 0,
          discountPercent: 0,
          nextTier: null as DiscountTier | null,
          error: `Minimum menu subtotal of €${computed.minSubtotal.toFixed(2)} is required for voucher ${appliedVoucher.code} (current: €${subtotal.toFixed(2)}).`,
        };
      }
      const activeTier = computed.activeTier;
      return {
        valid: true,
        code: appliedVoucher.code,
        discountAmount: computed.discountAmount,
        discountPercent: activeTier?.discountType === 'percent' ? activeTier.discountValue : 0,
        nextTier: computed.nextTier || null,
        error: null,
      };
    }
    return { ...evaluatePromoCode(appliedPromoCode, subtotal), nextTier: null as DiscountTier | null };
  }, [appliedPromoCode, appliedVoucher, subtotal]);
  const discountAmount = activePromo.valid ? activePromo.discountAmount : 0;
  const total = Math.max(0, subtotal - discountAmount) + packagingFee + deliveryCharges;

  // Automatically revoke applied promo code if cart subtotal drops below the minimum,
  // or refresh feedback when a tiered voucher switches tiers.
  React.useEffect(() => {
    if (!appliedPromoCode) return;
    if (!activePromo.valid && activePromo.error) {
      setAppliedPromoCode(null);
      setAppliedVoucher(null);
      setPromoFeedback({ type: 'error', text: activePromo.error });
      return;
    }
    if (activePromo.valid && appliedVoucher?.discountTiers && appliedVoucher.discountTiers.length > 0) {
      const nextHint = activePromo.nextTier
        ? ` Add €${Math.max(0, activePromo.nextTier.minSubtotal - subtotal).toFixed(2)} more for €${activePromo.nextTier.discountValue.toFixed(2)} off (€${activePromo.nextTier.minSubtotal.toFixed(0)}+).`
        : '';
      setPromoFeedback({
        type: 'success',
        text: `${appliedVoucher.code} applied! (-€${activePromo.discountAmount.toFixed(2)}).${nextHint}`,
      });
    }
  }, [appliedPromoCode, activePromo, appliedVoucher, subtotal]);

  const handleApplyPromoCode = async () => {
    const trimmed = promoInput.trim().toUpperCase();
    if (!trimmed) {
      setPromoFeedback({ type: 'error', text: 'Please enter a promo or voucher code.' });
      return;
    }

    setIsValidatingPromo(true);
    try {
      const res = await fetch('/api/vouchers/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: trimmed, subtotal }),
      });
      const data = await res.json().catch(() => null);

      if (!res.ok || !data?.valid) {
        setAppliedPromoCode(null);
        setAppliedVoucher(null);
        setPromoFeedback({ type: 'error', text: data?.error || 'Invalid promo or voucher code.' });
        return;
      }

      setAppliedPromoCode(data.code);
      setAppliedVoucher({
        code: data.code,
        discountType: data.discountType === 'fixed' ? 'fixed' : 'percent',
        discountValue: Number(data.discountValue) || 0,
        minSubtotal: Number(data.minSubtotal) || 0,
        discountTiers: Array.isArray(data.discountTiers) ? data.discountTiers : null,
      });
      setPromoInput(data.code || trimmed);
      const discountDesc =
        data.discountType === 'fixed'
          ? `€${Number(data.discountValue).toFixed(2)} off`
          : `${data.discountValue}% off`;
      const nextHint = data.nextTier
        ? ` Add €${Math.max(0, Number(data.nextTier.minSubtotal) - subtotal).toFixed(2)} more for €${Number(data.nextTier.discountValue).toFixed(2)} off (€${Number(data.nextTier.minSubtotal).toFixed(0)}+).`
        : '';
      setPromoFeedback({
        type: 'success',
        text: `${data.code} applied! ${discountDesc} (-€${Number(data.discountAmount).toFixed(2)}).${nextHint}`,
      });
    } catch {
      // Fallback to local static promo code evaluation if network is unavailable
      const result = evaluatePromoCode(trimmed, subtotal);
      if (!result.valid) {
        setAppliedPromoCode(null);
        setAppliedVoucher(null);
        setPromoFeedback({ type: 'error', text: result.error || 'Invalid promo code.' });
        return;
      }
      setAppliedPromoCode(result.code);
      setAppliedVoucher(null);
      setPromoInput(result.code || trimmed);
      setPromoFeedback({
        type: 'success',
        text: `${result.code} applied! ${result.discountPercent}% off (-€${result.discountAmount.toFixed(2)}).`,
      });
    } finally {
      setIsValidatingPromo(false);
    }
  };

  const handleRemovePromoCode = () => {
    setAppliedPromoCode(null);
    setAppliedVoucher(null);
    setPromoInput('');
    setPromoFeedback(null);
  };

  const handleQuickApply10ClayOven = () => {
    setPromoInput('10CLAYOVEN');
    const result = evaluatePromoCode('10CLAYOVEN', subtotal);
    if (!result.valid) {
      setAppliedPromoCode(null);
      setAppliedVoucher(null);
      setPromoFeedback({ type: 'error', text: result.error || 'Minimum €15.00 subtotal required.' });
      return;
    }
    setAppliedPromoCode(result.code);
    setAppliedVoucher(null);
    setPromoFeedback({
      type: 'success',
      text: `${result.code} applied! ${result.discountPercent}% off (-€${result.discountAmount.toFixed(2)}).`,
    });
  };

  const renderPromoCodeBox = (idSuffix: string) => (
    <div className="border-t border-brand-dark/10 pt-3 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={`checkout-promo-input-${idSuffix}`} className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-brand-dark font-bold">
          <Tag className="w-3.5 h-3.5 text-brand-accent" />
          <span>Promo / Discount Code</span>
        </label>
        {!appliedPromoCode && (
          <button
            type="button"
            onClick={handleQuickApply10ClayOven}
            className="text-[11px] font-mono font-bold text-brand-accent hover:text-brand-dark bg-brand-accent/10 hover:bg-brand-accent/20 px-2 py-0.5 rounded-md transition-colors cursor-pointer"
          >
            Tap to apply: 10CLAYOVEN
          </button>
        )}
      </div>
      <div className="flex gap-2">
        <input
          id={`checkout-promo-input-${idSuffix}`}
          type="text"
          value={promoInput}
          onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleApplyPromoCode();
            }
          }}
          disabled={Boolean(appliedPromoCode)}
          placeholder="Enter code (e.g. 10CLAYOVEN)"
          className="flex-1 min-w-0 bg-brand-beige/60 border border-brand-dark/15 rounded-xl px-3 py-2 text-xs font-mono uppercase text-brand-dark placeholder:text-brand-muted/60 focus:outline-none focus:border-brand-accent disabled:opacity-70"
        />
        {appliedPromoCode ? (
          <button
            type="button"
            id={`checkout-promo-remove-btn-${idSuffix}`}
            onClick={handleRemovePromoCode}
            className="px-3.5 py-2 bg-stone-200 hover:bg-stone-300 text-brand-dark text-xs font-mono font-bold uppercase rounded-xl transition-colors cursor-pointer shrink-0"
          >
            Remove
          </button>
        ) : (
          <button
            type="button"
            id={`checkout-promo-apply-btn-${idSuffix}`}
            onClick={handleApplyPromoCode}
            disabled={isValidatingPromo}
            className="px-4 py-2 bg-brand-dark hover:bg-brand-accent text-white text-xs font-mono font-bold uppercase rounded-xl transition-colors cursor-pointer shrink-0 disabled:opacity-50"
          >
            {isValidatingPromo ? 'Checking...' : 'Apply'}
          </button>
        )}
      </div>
      <p className="text-[11px] text-brand-muted">
        Get <strong>10% off</strong> on €15.00+ menu orders with code <strong className="font-mono text-brand-dark">10CLAYOVEN</strong>.
      </p>
      {promoFeedback && (
        <p className={`text-[11px] font-semibold ${promoFeedback.type === 'success' ? 'text-emerald-700' : 'text-red-600'}`}>
          {promoFeedback.text}
        </p>
      )}
    </div>
  );

  // Today's Delivery status & simple time options
  const deliveryStatusToday = React.useMemo(
    () => getTodayDeliveryStatus(deliverySchedule),
    [deliverySchedule]
  );
  const deliveryTimeOptions = React.useMemo(
    () => getTodayDeliveryTimeOptions(deliveryStatusToday),
    [deliveryStatusToday]
  );

  // Today's operating hours and Takeaway time options (applying Christmas special hours if applicable)
  const todayDayName = DAY_NAMES[new Date().getDay()];
  const regularTodayTimingStr =
    (storeSettings && storeSettings[`clay_oven_timing_${todayDayName}`]) ||
    localStorage.getItem(`clay_oven_timing_${todayDayName}`) ||
    '4:00 PM - 9:00 PM';
  const todayTimingStr = getEffectiveTimingForDate(regularTodayTimingStr);
  const storeStatus = React.useMemo(() => getStoreOperatingStatus(todayTimingStr), [todayTimingStr]);
  const takeawayTimeOptions = React.useMemo(() => getTakeawayTimeOptions(todayTimingStr), [todayTimingStr]);

  // Synchronize preferredTime when toggling between delivery and takeaway
  React.useEffect(() => {
    if (serviceType === 'delivery') {
      if (deliveryTimeOptions.length > 0) {
        const isValid = deliveryTimeOptions.some((opt) => opt.value === preferredTime && opt.isAvailable);
        if (!isValid) {
          const firstAvailable = deliveryTimeOptions.find((opt) => opt.isAvailable);
          if (firstAvailable) setPreferredTime(firstAvailable.value);
        }
      }
    } else {
      if (takeawayTimeOptions.length > 0) {
        const isValid = takeawayTimeOptions.some((opt) => opt.value === preferredTime && opt.isAvailable);
        if (!isValid) {
          const firstAvailable = takeawayTimeOptions.find((opt) => opt.isAvailable);
          if (firstAvailable) setPreferredTime(firstAvailable.value);
        }
      }
    }
  }, [serviceType, deliveryTimeOptions, takeawayTimeOptions, preferredTime]);

  // Checkout submission handler
  const handlePlaceOrderSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmittingOrder) return;
    setValidationError('');

    if (!customerName.trim()) {
      setValidationError('Please specify your name.');
      return;
    }
    if (!customerPhone.trim()) {
      setValidationError('A valid telephone number is required to contact you.');
      return;
    }
    if (!customerEmail.trim()) {
      setValidationError('An email address is required to dispatch the receipt copy.');
      return;
    }
    if (serviceType === 'delivery' && !deliveryAddress.trim()) {
      setValidationError('Please supply your local delivery address inside Shannon.');
      return;
    }
    if (serviceType === 'delivery' && !eirCode.trim()) {
      setValidationError('Please supply your Eir Code for delivery.');
      return;
    }

    if (serviceType === 'delivery') {
      if (activeDeliveryZone && activeDeliveryZone.minOrder && activeDeliveryZone.minOrder > 0 && subtotal < activeDeliveryZone.minOrder) {
        setValidationError(`Minimum order amount for delivery in "${activeDeliveryZone.name}" is €${activeDeliveryZone.minOrder.toFixed(2)}. Your current item subtotal is €${subtotal.toFixed(2)}.`);
        return;
      }
      if (!deliveryStatusToday.isDeliveryDay) {
        setValidationError(`Home delivery is available on ${deliveryStatusToday.activeDaysLabel}. Please choose Collection for your order today.`);
        return;
      }
      if (deliveryStatusToday.isAfterClose) {
        setValidationError(`Home delivery has ended for tonight (closed at ${deliveryStatusToday.endTimeLabel}). Please choose Collection.`);
        return;
      }
      if (!preferredTime) {
        setValidationError('Please select a preferred delivery time.');
        return;
      }
    } else {
      if (storeStatus.isAfterClose) {
        setValidationError('The kitchen is currently closed for takeaway collection today.');
        return;
      }
      if (!preferredTime) {
        setValidationError('Please select a preferred collection time.');
        return;
      }
    }

    const finalPreferredTime = preferredTime;

    // Compose structural order object
    const finalOrder: Order = {
      id: 'CO-' + Math.floor(100000 + Math.random() * 900000),
      items: cart.map((item) => {
        const basePrice = item.selectedSize ? item.selectedSize.price : item.menuItem.price;
        const modExtra = item.selectedModifiers
          ? item.selectedModifiers.reduce((acc, m) => acc + (m.price || 0) * (m.quantity || 1), 0)
          : 0;
        return {
          id: item.menuItem.id,
          name: item.menuItem.name,
          quantity: item.quantity,
          price: basePrice + modExtra,
          size: item.selectedSize?.name,
          modifiers: item.selectedModifiers,
          notes: item.notes
        };
      }),
      packagingFee,
      deliveryFee: serviceType === 'delivery' ? deliveryCharges : 0,
      deliveryZone: serviceType === 'delivery' && activeDeliveryZone ? activeDeliveryZone.name : undefined,
      discountCode: activePromo.valid && activePromo.code ? activePromo.code : undefined,
      discountAmount: discountAmount > 0 ? discountAmount : 0,
      subtotal,
      total,
      serviceType,
      customerInfo: {
        name: customerName,
        email: customerEmail,
        phone: customerPhone,
        address: serviceType === 'delivery' ? `${deliveryAddress}, Eir Code: ${eirCode}${activeDeliveryZone ? ` [${activeDeliveryZone.name}]` : ''}` : undefined,
        preferredTime: finalPreferredTime,
        notes: checkoutNotes
      },
      status: 'Received',
      createdAt: new Date().toISOString()
    };

    setIsSubmittingOrder(true);
    try {
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(finalOrder)
      });
      const resData = await response.json().catch(() => null);
      if (!response.ok) {
        const msg = resData?.error || 'Could not submit your order to the kitchen. Please try again or call us directly.';
        setValidationError(msg);
        if (response.status === 400 && appliedPromoCode) {
          setAppliedPromoCode(null);
          setAppliedVoucher(null);
          setPromoFeedback({ type: 'error', text: msg });
        }
        return;
      }
      if (resData?.orderId) finalOrder.id = resData.orderId;
      if (typeof resData?.subtotal === 'number') finalOrder.subtotal = resData.subtotal;
      if (typeof resData?.packagingFee === 'number') finalOrder.packagingFee = resData.packagingFee;
      if (typeof resData?.deliveryFee === 'number') finalOrder.deliveryFee = resData.deliveryFee;
      if (typeof resData?.discountAmount === 'number') finalOrder.discountAmount = resData.discountAmount;
      if (resData?.discountCode) finalOrder.discountCode = resData.discountCode;
      if (typeof resData?.total === 'number') finalOrder.total = resData.total;
    } catch (err) {
      console.error('Failed to submit order to server:', err);
      setValidationError('Network error while sending your order to the kitchen. Please check your connection and try again.');
      return;
    } finally {
      setIsSubmittingOrder(false);
    }

    // Store in LocalStorage as secondary backup / cache
    const existingOrdersJson = localStorage.getItem('clay_oven_orders');
    const existingOrders = existingOrdersJson ? JSON.parse(existingOrdersJson) : [];
    existingOrders.unshift(finalOrder); // Insert newest at beginning
    localStorage.setItem('clay_oven_orders', JSON.stringify(existingOrders));

    // Sync customer details to local storage and database
    const storedUser = localStorage.getItem('clay_oven_google_user');
    let existingUser = {};
    if (storedUser) {
      try {
        existingUser = JSON.parse(storedUser);
      } catch (err) {
        console.error('Failed to parse existing user', err);
      }
    }

    const updatedUser = {
      ...existingUser,
      name: customerName,
      email: customerEmail,
      phone: customerPhone,
      address: deliveryAddress || (existingUser as any).address || '',
      eircode: eirCode || (existingUser as any).eircode || '',
      picture: (existingUser as any).picture || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=120'
    };

    // Save to local storage
    localStorage.setItem('clay_oven_google_user', JSON.stringify(updatedUser));

    // Save to database
    try {
      await fetch('/api/users', {
        method: 'POST',
        headers: userAuthHeaders(),
        body: JSON.stringify(updatedUser)
      });
    } catch (err) {
      console.error('Failed to upsert user profile to server', err);
    }

    // Reset current Cart and trigger state success
    setCart([]);
    setPlacedOrder(finalOrder);
    setIsCheckoutMode(false);
    setAppliedPromoCode(null);
    setPromoInput('');
    setPromoFeedback(null);

    // Notify all views of the profile update
    window.dispatchEvent(new Event('profile_updated'));
  };

  // Reset variables for starting a new order
  const handleOrderAgain = () => {
    setPlacedOrder(null);
    setCustomNotes({});
    setCheckoutNotes('');
  };

  const normalizedDishSearch = dishSearch.trim().toLowerCase();
  const isSearchingDishes = normalizedDishSearch.length > 0;
  const filteredItems = React.useMemo(() => {
    const active = catalogProducts.filter((item) => item.isActive !== false);
    const bySearchOrCat = isSearchingDishes
      ? active.filter(
          (item) =>
            item.name.toLowerCase().includes(normalizedDishSearch) ||
            (item.description && item.description.toLowerCase().includes(normalizedDishSearch)) ||
            (item.category && item.category.toLowerCase().includes(normalizedDishSearch))
        )
      : active.filter((item) => item.category === selectedCategory);
    return vegOnly ? bySearchOrCat.filter((item) => item.isVeg) : bySearchOrCat;
  }, [catalogProducts, isSearchingDishes, normalizedDishSearch, selectedCategory, vegOnly]);

  if (placedOrder) {
    const trackerSteps = [
      { key: 'Received', label: 'Order Received' },
      { key: 'Preparing', label: 'Preparing' },
      { key: 'Ready', label: placedOrder.serviceType === 'delivery' ? 'Out for Delivery' : 'Ready' },
      { key: 'Completed', label: 'Completed' },
    ];
    return (
      <div className="min-h-[75dvh] flex items-center justify-center px-4 py-6 pb-28 lg:pb-12 animate-fade-in" id="order-success-screen">
        <div className="max-w-xl w-full space-y-5">
          <div className="bg-white rounded-2xl border border-brand-dark/[0.08] shadow-[0_4px_20px_rgba(44,38,33,0.06)] p-5 sm:p-8 space-y-6">
            <div className="text-center space-y-2.5">
              <div className="w-14 h-14 bg-emerald-600 text-white rounded-full flex items-center justify-center mx-auto shadow-sm">
                <Check className="w-7 h-7 stroke-[2.5]" />
              </div>
              <span className="text-[11px] tracking-wider text-emerald-700 uppercase font-bold px-2.5 py-1 bg-emerald-50 border border-emerald-200 rounded-md inline-block">
                Order Sent to Kitchen
              </span>
              <h1 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-brand-dark">
                Thank You For Your Order!
              </h1>
              <p className="text-xs sm:text-sm text-brand-muted">
                Reference: <span className="font-mono text-brand-dark font-bold">{placedOrder.id}</span>
              </p>
            </div>

            {/* 4-Step Visual Order Progress Tracker */}
            <nav aria-label="Order progress" className="bg-brand-beige/70 border border-brand-dark/[0.06] rounded-2xl p-4">
              <ol className="grid grid-cols-4 gap-1.5 text-center">
                {trackerSteps.map((step, idx) => {
                  const isCurrent = idx === 0;
                  return (
                    <li
                      key={step.key}
                      aria-current={isCurrent ? 'step' : undefined}
                      className="flex flex-col items-center gap-1.5"
                    >
                      <span
                        className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold tabular-nums ${
                          isCurrent
                            ? 'bg-brand-accent text-white ring-4 ring-brand-accent/20'
                            : 'bg-white border border-brand-dark/15 text-brand-muted'
                        }`}
                      >
                        {isCurrent ? <Check className="w-3.5 h-3.5 stroke-[2.5]" /> : idx + 1}
                      </span>
                      <span className={`text-[11px] leading-tight ${isCurrent ? 'font-bold text-brand-dark' : 'text-brand-muted'}`}>
                        {step.label}
                      </span>
                    </li>
                  );
                })}
              </ol>
            </nav>

            <div className="border-t border-b border-brand-dark/[0.08] py-4 text-left space-y-2 text-xs sm:text-sm text-brand-muted">
              <div className="flex justify-between font-bold text-brand-dark">
                <span>Fulfillment</span>
                <span className="uppercase">{placedOrder.serviceType === 'delivery' ? 'Home Delivery' : 'Collection'}</span>
              </div>
              <div className="flex justify-between">
                <span>Customer</span>
                <span className="text-brand-dark font-semibold">{placedOrder.customerInfo.name}</span>
              </div>
              <div className="flex justify-between">
                <span>Preferred Time</span>
                <span className="text-brand-dark font-semibold">{placedOrder.customerInfo.preferredTime}</span>
              </div>

              {placedOrder.customerInfo.address && (
                <div className="border-t border-brand-dark/[0.06] pt-2">
                  <span className="font-semibold text-brand-dark block mb-0.5">Deliver To</span>
                  <span className="text-brand-muted">{placedOrder.customerInfo.address}</span>
                </div>
              )}
            </div>

            <div className="space-y-2.5 text-left">
              <h2 className="text-sm font-bold text-brand-dark">Order Summary</h2>
              <div className="text-xs sm:text-sm bg-brand-dark/[0.02] border border-brand-dark/[0.06] p-4 rounded-xl space-y-2.5">
                {placedOrder.items.map((it, idx) => (
                  <div key={idx} className="flex justify-between items-start gap-3 text-brand-muted">
                    <div className="min-w-0">
                      <span className="font-semibold text-brand-dark">
                        {it.quantity}x {it.name} {it.size ? `(${it.size})` : ''}
                      </span>
                      {(it as any).modifiers && (it as any).modifiers.length > 0 && (
                        <div className="text-[11px] text-brand-muted mt-0.5 space-y-0.5">
                          {(it as any).modifiers.map((m: any, mi: number) => {
                            const qty = m.quantity || 1;
                            const totalModPrice = (m.price || 0) * qty;
                            return (
                              <div key={mi}>+ {qty > 1 ? `${qty}x ` : ''}{m.optionName} {m.price > 0 ? `(+€${totalModPrice.toFixed(2)})` : '(Free)'}</div>
                            );
                          })}
                        </div>
                      )}
                      {it.notes && (
                        <span className="block text-xs text-brand-accent italic mt-0.5">
                          &ldquo;{it.notes}&rdquo;
                        </span>
                      )}
                    </div>
                    <span className="text-brand-dark font-bold shrink-0 tabular-nums">&euro;{(it.price * it.quantity).toFixed(2)}</span>
                  </div>
                ))}
                <div className="border-t border-brand-dark/[0.08] pt-2.5 space-y-1.5 text-xs">
                  <div className="flex justify-between text-brand-muted">
                    <span>Menu Subtotal</span>
                    <span className="tabular-nums">&euro;{placedOrder.subtotal.toFixed(2)}</span>
                  </div>
                  {placedOrder.discountAmount && placedOrder.discountAmount > 0 && (
                    <div className="flex justify-between text-emerald-700 font-semibold">
                      <span>Discount ({placedOrder.discountCode || 'PROMO'})</span>
                      <span className="tabular-nums">-&euro;{placedOrder.discountAmount.toFixed(2)}</span>
                    </div>
                  )}
                  {placedOrder.packagingFee > 0 && (
                    <div className="flex justify-between text-brand-muted">
                      <span>Packaging Fee</span>
                      <span className="tabular-nums">&euro;{placedOrder.packagingFee.toFixed(2)}</span>
                    </div>
                  )}
                  {placedOrder.serviceType === 'delivery' && (
                    <div className="flex justify-between text-brand-muted">
                      <span>Delivery Fee ({placedOrder.deliveryZone || 'Standard'})</span>
                      <span className="tabular-nums">&euro;{(placedOrder.deliveryFee !== undefined ? placedOrder.deliveryFee : Math.max(0, placedOrder.total - placedOrder.subtotal - placedOrder.packagingFee)).toFixed(2)}</span>
                    </div>
                  )}
                  <div className="border-t border-brand-dark/[0.08] pt-2 font-bold flex justify-between text-brand-dark text-sm sm:text-base">
                    <span>Total</span>
                    <span className="tabular-nums">&euro;{placedOrder.total.toFixed(2)}</span>
                  </div>
                </div>
              </div>
            </div>

            <p className="text-xs sm:text-sm text-brand-muted leading-relaxed text-center">
              We are preparing your dishes fresh on our charcoal fires (typical wait ~35 mins). Questions? Call{' '}
              <a href={`tel:${businessInfo.phone.replace(/\s+/g, '')}`} className="font-bold text-brand-accent hover:underline">
                {businessInfo.phone}
              </a>.
            </p>

            <button
              type="button"
              id="order-again-btn"
              onClick={handleOrderAgain}
              className="w-full bg-brand-dark hover:bg-brand-accent text-white py-3.5 text-xs sm:text-sm uppercase tracking-wider font-bold rounded-full shadow-sm transition-all active:scale-[0.98] min-h-[48px]"
            >
              Start a New Order
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Takeaway configurations are handled via synchronized React state hooks defined at the top of the view.

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-36 lg:pb-20 animate-fade-in" id="order-takeaway-view">
      
      {/* Mobile-First Ordering Header: Collection/Delivery Switcher + Slim Promo Strip */}
      {!isCheckoutMode && takeawayEnabled && (
        <div className="space-y-3 pt-3 sm:pt-5 mb-4 sm:mb-6">
          {/* Upfront Service Mode Toggle (Uber Eats / Deliveroo standard) */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h1 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-brand-dark leading-tight">
                Order Online
              </h1>
              <p className="text-xs sm:text-sm text-brand-muted mt-0.5">
                Fresh charcoal-fired Pakistani cuisine &bull; 100% Halal
              </p>
            </div>

            <div
              role="group"
              aria-label="Choose Collection or Delivery"
              className="grid grid-cols-2 bg-white border border-brand-dark/[0.08] p-1 rounded-full shadow-[0_2px_8px_rgba(44,38,33,0.04)] w-full sm:w-auto sm:min-w-[290px]"
            >
              <button
                type="button"
                onClick={() => setServiceType('takeaway')}
                className={`flex items-center justify-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold transition-all min-h-[40px] ${
                  serviceType === 'takeaway'
                    ? 'bg-brand-dark text-white shadow-xs'
                    : 'text-brand-muted hover:text-brand-dark'
                }`}
              >
                <Store className="w-3.5 h-3.5 shrink-0" />
                <span>Collection</span>
                <span className={`text-[10px] font-medium ${serviceType === 'takeaway' ? 'text-white/75' : 'text-brand-muted'}`}>
                  ~35m
                </span>
              </button>
              <button
                type="button"
                onClick={() => setServiceType('delivery')}
                className={`flex items-center justify-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold transition-all min-h-[40px] ${
                  serviceType === 'delivery'
                    ? 'bg-brand-dark text-white shadow-xs'
                    : 'text-brand-muted hover:text-brand-dark'
                }`}
              >
                <Bike className="w-3.5 h-3.5 shrink-0" />
                <span>Delivery</span>
                <span className={`text-[10px] font-medium ${serviceType === 'delivery' ? 'text-white/75' : 'text-brand-muted'}`}>
                  {deliveryStatusToday.isDeliveryDay ? '~45m' : 'Thu–Sun'}
                </span>
              </button>
            </div>
          </div>

          {/* Slim Promo Progress Strip (16px radius, 12px-16px padding) */}
          <div
            id="takeaway-promo-banner"
            className="bg-brand-dark text-white rounded-2xl px-4 py-3 shadow-[0_2px_10px_rgba(44,38,33,0.08)] border border-brand-accent/25 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="bg-brand-accent text-white p-2 rounded-xl shrink-0 inline-flex">
                <Tag className="w-4 h-4" />
              </span>
              <div className="text-xs sm:text-sm leading-snug">
                <span className="font-bold text-amber-300 mr-1.5">
                  10% OFF €15+
                </span>
                <span className="text-brand-beige/90">
                  Code <strong className="font-mono bg-white/15 px-1.5 py-0.5 rounded-md text-white">10CLAYOVEN</strong>
                  {subtotal > 0 && subtotal < 15 && (
                    <span className="ml-1.5 text-amber-200 tabular-nums">
                      &bull; Add <strong>&euro;{(15 - subtotal).toFixed(2)}</strong> more
                    </span>
                  )}
                </span>
              </div>
            </div>

            {subtotal >= 15 && (
              appliedPromoCode === '10CLAYOVEN' ? (
                <span className="inline-flex items-center gap-1.5 bg-emerald-600 text-white text-xs font-bold px-3.5 py-1.5 rounded-full shrink-0 tabular-nums">
                  <Check className="w-3.5 h-3.5" />
                  Applied (-&euro;{discountAmount.toFixed(2)})
                </span>
              ) : (
                <button
                  type="button"
                  onClick={handleQuickApply10ClayOven}
                  className="bg-brand-accent hover:bg-amber-500 text-white hover:text-stone-950 text-xs font-bold px-4 py-2 rounded-full transition-colors cursor-pointer shrink-0 tabular-nums min-h-[36px]"
                >
                  Apply 10% Off (-&euro;{(subtotal * 0.10).toFixed(2)})
                </button>
              )
            )}
          </div>
        </div>
      )}

      {!takeawayEnabled && (
        <div className="mb-6 rounded-2xl bg-amber-500/10 p-4 sm:p-5 text-left animate-fade-in shadow-xs" id="takeaway-disabled-banner">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="space-y-1">
              <span className="text-xs text-brand-accent font-extrabold uppercase tracking-widest block">★ ONLINE ORDERING PAUSED</span>
              <h2 className="text-base sm:text-lg font-bold tracking-tight text-brand-dark">
                We are actively taking orders over the phone!
              </h2>
              <p className="text-xs sm:text-sm text-brand-muted leading-normal font-medium">
                {takeawayNotice}
              </p>
            </div>
            <div className="shrink-0 pt-1 md:pt-0">
              <a
                href={`tel:${noticePhone.replace(/\s+/g, '')}`}
                className="w-max max-w-full inline-flex items-center justify-center bg-brand-accent hover:bg-brand-dark text-white font-bold text-xs uppercase tracking-wider px-4 py-2.5 rounded-full shadow-sm active:scale-95 transition-all"
              >
                <Phone className="w-3.5 h-3.5 mr-1.5" />
                Call to Order Now: {noticePhone}
              </a>
            </div>
          </div>
        </div>
      )}     {isCheckoutMode ? (
        
        /* CHECKOUT EXPERIENCE STEP */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start max-w-5xl mx-auto pt-2 sm:pt-6" id="checkout-container">
          
          {/* Back button */}
          <div className="lg:col-span-12">
            <button
              type="button"
              id="back-to-shop-btn"
              onClick={() => setIsCheckoutMode(false)}
              className="inline-flex items-center text-xs sm:text-sm font-bold tracking-wider text-brand-dark hover:text-brand-accent uppercase space-x-2 py-1.5 px-3.5 bg-white shadow-xs rounded-full hover:shadow-sm active:scale-95 transition-all"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back To Menu</span>
            </button>
          </div>

          {/* Mobile Order Summary Accordion (Top on Mobile) */}
          <div className="lg:hidden col-span-1 bg-white rounded-2xl shadow-sm p-4 space-y-3">
            <button
              type="button"
              onClick={() => setShowMobileOrderSummary(prev => !prev)}
              className="w-full flex items-center justify-between text-base font-bold text-brand-dark cursor-pointer text-left"
              aria-expanded={showMobileOrderSummary}
            >
              <span className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-brand-accent/10 text-brand-accent flex items-center justify-center">
                  <CookingPot className="w-3.5 h-3.5" />
                </div>
                <span>Order Summary ({cart.reduce((acc, curr) => acc + curr.quantity, 0)} items)</span>
              </span>
              <span className="flex items-center gap-1.5 text-sm text-brand-dark font-extrabold">
                <span>&euro;{total.toFixed(2)}</span>
                {showMobileOrderSummary ? <ChevronUp className="w-4 h-4 text-brand-accent" /> : <ChevronDown className="w-4 h-4 text-brand-accent" />}
              </span>
            </button>

            {showMobileOrderSummary && (
              <div className="pt-3 border-t border-brand-dark/5 space-y-3 animate-fade-in">
                <div className="divide-y divide-brand-dark/5 max-h-56 overflow-y-auto space-y-2.5 pr-1">
                  {cart.map((item) => {
                    const basePrice = item.selectedSize ? item.selectedSize.price : item.menuItem.price;
                    const modExtra = item.selectedModifiers
                      ? item.selectedModifiers.reduce((acc, m) => acc + (m.price || 0) * (m.quantity || 1), 0)
                      : 0;
                    const itemTotal = (basePrice + modExtra) * item.quantity;
                    return (
                      <div key={item.id} className="pt-2 flex justify-between items-start gap-3 text-xs sm:text-sm">
                        <div>
                          <span className="font-bold text-brand-dark block">
                            {item.quantity}x {item.menuItem.name}
                          </span>
                          {item.selectedSize && (
                            <span className="block text-xs text-brand-muted">
                              Size: {item.selectedSize.name}
                            </span>
                          )}
                          {item.selectedModifiers && item.selectedModifiers.length > 0 && (
                            <div className="space-y-0.5 mt-0.5">
                              {item.selectedModifiers.map((m, mIdx) => {
                                const qty = m.quantity || 1;
                                const totalModPrice = (m.price || 0) * qty;
                                return (
                                  <span key={mIdx} className="block text-[11px] font-mono text-brand-dark/80">
                                    + {qty > 1 ? `${qty}x ` : ''}{m.optionName} {m.price > 0 ? `(+€${totalModPrice.toFixed(2)})` : '(Free)'}
                                  </span>
                                );
                              })}
                            </div>
                          )}
                          {item.notes && (
                            <span className="block text-xs text-brand-accent italic truncate max-w-[200px] mt-0.5">
                              &ldquo;{item.notes}&rdquo;
                            </span>
                          )}
                        </div>
                        <span className="text-brand-dark font-bold shrink-0">&euro;{itemTotal.toFixed(2)}</span>
                      </div>
                    );
                  })}
                </div>

                <div className="border-t border-brand-dark/5 pt-2.5 space-y-1.5 text-xs sm:text-sm text-brand-muted">
                  <div className="flex justify-between">
                    <span>Menu Subtotal</span>
                    <span className="text-brand-dark font-semibold">&euro;{subtotal.toFixed(2)}</span>
                  </div>
                  {discountAmount > 0 && (
                    <div className="flex justify-between text-emerald-700 font-semibold">
                      <span>Discount ({appliedPromoCode})</span>
                      <span>-&euro;{discountAmount.toFixed(2)}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span>Statutory Packaging Fee</span>
                    <span className="text-brand-dark font-semibold">&euro;{packagingFee.toFixed(2)}</span>
                  </div>
                  {serviceType === 'delivery' && (
                    <div className="flex justify-between">
                      <span>Delivery ({activeDeliveryZone ? activeDeliveryZone.name : 'Standard'})</span>
                      <span className="text-brand-dark font-semibold">&euro;{deliveryCharges.toFixed(2)}</span>
                    </div>
                  )}
                  <div className="border-t border-dashed border-brand-dark/10 pt-2 font-bold text-sm sm:text-base flex justify-between text-brand-dark">
                    <span>TOTAL</span>
                    <span>&euro;{total.toFixed(2)}</span>
                  </div>
                </div>
              </div>
            )}

            {/* Always-visible Promo Code Box on Mobile */}
            {renderPromoCodeBox('mobile')}
          </div>

          {/* Form Side - Standard 16px Card, 12px Controls, 16px Mobile Inputs (zero iOS zoom) */}
          <form
            id="checkout-order-form"
            onSubmit={handlePlaceOrderSubmit}
            aria-labelledby="checkout-form-heading"
            className="lg:col-span-7 bg-white rounded-2xl border border-brand-dark/[0.08] shadow-[0_2px_12px_rgba(44,38,33,0.04)] p-4 sm:p-6 space-y-5"
          >
            <h2 id="checkout-form-heading" className="text-lg sm:text-xl font-bold tracking-tight text-brand-dark">
              Fulfillment &amp; Customer Details
            </h2>

            {validationError && (
              <div
                role="alert"
                aria-live="assertive"
                className="p-3.5 bg-red-50 border border-red-200 text-red-800 text-xs sm:text-sm font-semibold rounded-xl"
                id="checkout-error-banner"
              >
                {validationError}
              </div>
            )}

            {/* Service Selection */}
            <div className="space-y-2">
              <span className="block text-xs font-bold text-brand-accent uppercase tracking-wider">
                Fulfillment Method
              </span>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  id="checkout-option-takeaway"
                  onClick={() => setServiceType('takeaway')}
                  className={`py-3 px-4 rounded-xl border text-xs sm:text-sm font-bold transition-all flex flex-col items-center justify-center gap-1 min-h-[54px] active:scale-[0.98] ${
                    serviceType === 'takeaway'
                      ? 'bg-brand-dark text-white border-brand-dark shadow-xs'
                      : 'bg-white text-brand-dark border-brand-dark/15 hover:border-brand-dark/30'
                  }`}
                >
                  <Store className="w-4 h-4" />
                  <span>Collection</span>
                </button>
                <button
                  type="button"
                  id="checkout-option-delivery"
                  onClick={() => setServiceType('delivery')}
                  className={`py-3 px-4 rounded-xl border text-xs sm:text-sm font-bold transition-all flex flex-col items-center justify-center gap-1 min-h-[54px] active:scale-[0.98] ${
                    serviceType === 'delivery'
                      ? 'bg-brand-dark text-white border-brand-dark shadow-xs'
                      : 'bg-white text-brand-dark border-brand-dark/15 hover:border-brand-dark/30'
                  }`}
                >
                  <Bike className="w-4 h-4" />
                  <span>Delivery</span>
                  {!deliveryStatusToday.isDeliveryDay && (
                    <span className={`text-[11px] font-normal ${serviceType === 'delivery' ? 'text-white/80' : 'text-brand-muted'}`}>
                      ({deliveryStatusToday.activeDaysLabel})
                    </span>
                  )}
                </button>
              </div>
            </div>

            {/* Contact Inputs (16px base prevents iOS zoom, full autofill & keyboard hints) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="chk-custname" className="block text-xs font-bold text-brand-dark">
                  Full Name <span className="text-brand-accent" aria-hidden="true">*</span>
                </label>
                <input
                  id="chk-custname"
                  name="name"
                  type="text"
                  autoComplete="name"
                  enterKeyHint="next"
                  required
                  placeholder="e.g. Liam O'Brien"
                  value={customerName}
                  onChange={(e) => {
                    setCustomerName(e.target.value);
                    if (validationError) setValidationError('');
                  }}
                  className="w-full bg-white border border-brand-dark/15 focus:border-brand-accent focus:ring-2 focus:ring-brand-accent/15 px-3.5 py-3 text-base outline-none rounded-xl min-h-[48px] transition-all"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="chk-custphone" className="block text-xs font-bold text-brand-dark">
                  Telephone Number <span className="text-brand-accent" aria-hidden="true">*</span>
                </label>
                <input
                  id="chk-custphone"
                  name="tel"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  enterKeyHint="next"
                  required
                  placeholder="e.g. 087 123 4567"
                  value={customerPhone}
                  onChange={(e) => {
                    setCustomerPhone(e.target.value);
                    if (validationError) setValidationError('');
                  }}
                  className="w-full bg-white border border-brand-dark/15 focus:border-brand-accent focus:ring-2 focus:ring-brand-accent/15 px-3.5 py-3 text-base outline-none rounded-xl min-h-[48px] transition-all"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="chk-custemail" className="block text-xs font-bold text-brand-dark">
                Email Address <span className="text-brand-accent" aria-hidden="true">*</span>
              </label>
              <input
                id="chk-custemail"
                name="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                enterKeyHint="next"
                required
                placeholder="e.g. liam@example.ie"
                value={customerEmail}
                onChange={(e) => {
                  setCustomerEmail(e.target.value);
                  if (validationError) setValidationError('');
                }}
                className="w-full bg-white border border-brand-dark/15 focus:border-brand-accent focus:ring-2 focus:ring-brand-accent/15 px-3.5 py-3 text-base outline-none rounded-xl min-h-[48px] transition-all"
              />
            </div>

            {serviceType === 'delivery' && (
              <div className="space-y-4 animate-fade-in" id="delivery-address-area">
                {/* Tiered Delivery Zone Selector */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="block text-xs font-bold text-brand-dark">
                      Select Delivery Area / Zone <span className="text-brand-accent" aria-hidden="true">*</span>
                    </span>
                    <span className="text-[11px] text-brand-muted font-medium">Tiered Pricing</span>
                  </div>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {deliveryZones.filter(z => z.isActive).map((zone) => {
                      const isSelected = (activeDeliveryZone?.id === zone.id);
                      return (
                        <button
                          key={zone.id}
                          type="button"
                          onClick={() => setSelectedDeliveryZoneId(zone.id)}
                          className={`text-left p-3.5 rounded-2xl border-2 transition-all flex flex-col justify-between ${
                            isSelected
                              ? 'border-brand-accent bg-brand-accent/[0.04] shadow-xs'
                              : 'border-brand-dark/[0.1] hover:border-brand-dark/25 bg-white'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="font-bold text-xs sm:text-sm text-brand-dark flex items-center gap-2">
                              <span className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${isSelected ? 'border-brand-accent bg-brand-accent' : 'border-gray-400'}`}>
                                {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-white"></span>}
                              </span>
                              <span>{zone.name}</span>
                            </span>
                            <span className="font-bold text-xs sm:text-sm px-2 py-0.5 rounded-md bg-brand-accent/10 text-brand-accent shrink-0 tabular-nums">
                              &euro;{zone.fee.toFixed(2)}
                            </span>
                          </div>
                          {zone.areas && (
                            <p className="text-[11px] text-brand-muted mt-1.5 leading-relaxed pl-6">
                              {zone.areas}
                            </p>
                          )}
                          <div className="mt-2 text-[11px] text-brand-dark/70 pl-6 flex items-center gap-2 font-medium tabular-nums">
                            {zone.minOrder && zone.minOrder > 0 ? (
                              <span>Min order: &euro;{zone.minOrder.toFixed(2)}</span>
                            ) : null}
                            {zone.estimatedTime ? (
                              <span>&bull; Est: {zone.estimatedTime}</span>
                            ) : null}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label htmlFor="chk-custaddress" className="block text-xs font-bold text-brand-dark">
                      Street Address <span className="text-brand-accent" aria-hidden="true">*</span>
                    </label>
                    <textarea
                      id="chk-custaddress"
                      name="street-address"
                      autoComplete="street-address"
                      rows={2}
                      required
                      placeholder="House number, Street, Estate"
                      value={deliveryAddress}
                      onChange={(e) => {
                        setDeliveryAddress(e.target.value);
                        if (validationError) setValidationError('');
                      }}
                      className="w-full bg-white border border-brand-dark/15 focus:border-brand-accent focus:ring-2 focus:ring-brand-accent/15 px-3.5 py-3 text-base outline-none rounded-xl transition-all"
                    ></textarea>
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="chk-custeircode" className="block text-xs font-bold text-brand-dark">
                      Eircode <span className="text-brand-accent" aria-hidden="true">*</span>
                    </label>
                    <input
                      id="chk-custeircode"
                      name="postal-code"
                      type="text"
                      autoComplete="postal-code"
                      autoCorrect="off"
                      spellCheck={false}
                      enterKeyHint="next"
                      required
                      placeholder="e.g. V14 AW71"
                      value={eirCode}
                      onChange={(e) => {
                        setEirCode(e.target.value);
                        if (validationError) setValidationError('');
                      }}
                      className="w-full bg-white border border-brand-dark/15 focus:border-brand-accent focus:ring-2 focus:ring-brand-accent/15 px-3.5 py-3 text-base outline-none uppercase rounded-xl min-h-[48px] transition-all"
                    />
                  </div>
                </div>
              </div>
            )}

            {serviceType === 'delivery' ? (
              !deliveryStatusToday.isDeliveryDay ? (
                <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl text-xs sm:text-sm text-amber-900 space-y-1">
                  <div className="font-bold uppercase tracking-wider flex items-center gap-1.5 text-amber-900">
                    <Clock className="w-3.5 h-3.5 text-amber-700" />
                    <span>Home Delivery Unavailable Today</span>
                  </div>
                  <p className="text-xs sm:text-sm text-amber-800 leading-relaxed font-medium">
                    Home delivery runs on <strong>{deliveryStatusToday.activeDaysLabel}</strong> ({deliveryStatusToday.startTimeLabel || '4:30 PM'} – {deliveryStatusToday.endTimeLabel || '9:00 PM'}). Please switch to <strong>Collection</strong> for your order today!
                  </p>
                </div>
              ) : deliveryStatusToday.isAfterClose ? (
                <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-2xl text-xs sm:text-sm font-semibold text-rose-800 text-center">
                  Delivery has ended for tonight (closed at {deliveryStatusToday.endTimeLabel}). Please select Collection or order on our next delivery day.
                </div>
              ) : (
                <div className="space-y-1.5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                    <label htmlFor="chk-custtime" className="block text-xs font-bold text-brand-dark">
                      Preferred Delivery Time
                    </label>
                    <span className="text-xs text-brand-muted">
                      Delivery hours: {deliveryStatusToday.startTimeLabel} – {deliveryStatusToday.endTimeLabel}
                    </span>
                  </div>

                  {deliveryStatusToday.isBeforeOpen && (
                    <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs sm:text-sm text-amber-900 flex items-center gap-2">
                      <Clock className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                      <span>Delivery starts at <strong>{deliveryStatusToday.startTimeLabel}</strong> today. Select your delivery time below:</span>
                    </div>
                  )}

                  <select
                    id="chk-custtime"
                    name="preferredTime"
                    value={preferredTime}
                    onChange={(e) => setPreferredTime(e.target.value)}
                    className="w-full bg-white border border-brand-dark/15 focus:border-brand-accent focus:ring-2 focus:ring-brand-accent/15 px-3.5 py-3 text-base outline-none rounded-xl min-h-[48px] transition-all"
                  >
                    {deliveryTimeOptions.map((opt) => (
                      <option key={opt.value} value={opt.value} disabled={!opt.isAvailable}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              )
            ) : (
              <div className="space-y-1.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                  <label htmlFor="chk-custtime" className="block text-xs font-bold text-brand-dark">
                    Preferred Collection Time
                  </label>
                  <span className="text-xs text-brand-muted">
                    Kitchen hours: {storeStatus.todayTiming}
                  </span>
                </div>

                {storeStatus.isBeforeOpen && (
                  <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs sm:text-sm text-amber-900 flex items-center gap-2">
                    <Clock className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                    <span>Kitchen opens at <strong>{storeStatus.opensAtLabel}</strong> today. Select your collection time below:</span>
                  </div>
                )}

                {storeStatus.isAfterClose ? (
                  <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-2xl text-xs sm:text-sm font-semibold text-rose-800 text-center">
                    Kitchen is closed for collection today (closed at {storeStatus.closesAtLabel}).
                  </div>
                ) : (
                  <select
                    id="chk-custtime"
                    name="preferredTime"
                    value={preferredTime}
                    onChange={(e) => setPreferredTime(e.target.value)}
                    className="w-full bg-white border border-brand-dark/15 focus:border-brand-accent focus:ring-2 focus:ring-brand-accent/15 px-3.5 py-3 text-base outline-none rounded-xl min-h-[48px] transition-all"
                  >
                    {takeawayTimeOptions.map((opt) => (
                      <option key={opt.value} value={opt.value} disabled={!opt.isAvailable}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="chk-custnotes" className="block text-xs font-bold text-brand-dark">
                Special Instructions <span className="text-brand-muted font-normal">(optional — allergies, spice level, gate code)</span>
              </label>
              <textarea
                id="chk-custnotes"
                name="notes"
                rows={2}
                placeholder="Spiciness requests, gate codes, allergies..."
                value={checkoutNotes}
                onChange={(e) => setCheckoutNotes(e.target.value)}
                className="w-full bg-white border border-brand-dark/15 focus:border-brand-accent focus:ring-2 focus:ring-brand-accent/15 px-3.5 py-3 text-base outline-none rounded-xl transition-all"
              ></textarea>
            </div>

            <button
              type="submit"
              id="confirm-checkout-btn"
              disabled={isSubmittingOrder}
              className="w-full bg-brand-accent text-white hover:bg-brand-dark py-4 px-6 text-sm uppercase tracking-wider font-bold transition-all rounded-full min-h-[52px] shadow-md hover:shadow-lg active:scale-[0.98] flex items-center justify-center gap-2 disabled:opacity-60 tabular-nums"
            >
              <span>{isSubmittingOrder ? 'Sending Order to Kitchen...' : `Place Order • €${total.toFixed(2)}`}</span>
              {!isSubmittingOrder && <ArrowRight className="w-4 h-4" />}
            </button>
          </form>

          {/* Sticky Mobile Checkout CTA Bar (always reachable with one thumb) */}
          <div
            className="lg:hidden fixed left-4 right-4 z-40"
            style={{ bottom: 'calc(68px + env(safe-area-inset-bottom, 0px))' }}
          >
            <button
              type="submit"
              form="checkout-order-form"
              disabled={isSubmittingOrder}
              className="w-full bg-brand-accent hover:bg-brand-dark text-white px-5 py-3.5 rounded-full shadow-[0_10px_30px_rgba(44,38,33,0.28)] active:scale-[0.98] transition-all flex items-center justify-between gap-3 min-h-[54px] disabled:opacity-60"
            >
              <span className="text-sm font-bold tracking-tight">
                {isSubmittingOrder ? 'Sending to Kitchen...' : 'Place Order Now'}
              </span>
              <span className="flex items-center gap-1.5 text-sm font-extrabold tabular-nums">
                <span>&euro;{total.toFixed(2)}</span>
                <ArrowRight className="w-4 h-4" />
              </span>
            </button>
          </div>

          {/* Cart Summary Side (Desktop) */}
          <div className="hidden lg:block lg:col-span-5 bg-white rounded-3xl shadow-[0_4px_20px_rgba(0,0,0,0.03)] p-6 sm:p-8 space-y-6">
            <h3 className="text-base sm:text-lg font-bold text-brand-dark">Order Breakdown</h3>
            
            <div className="divide-y divide-brand-dark/5 space-y-3">
              {cart.map((item) => {
                const basePrice = item.selectedSize ? item.selectedSize.price : item.menuItem.price;
                const modExtra = item.selectedModifiers
                  ? item.selectedModifiers.reduce((acc, m) => acc + (m.price || 0) * (m.quantity || 1), 0)
                  : 0;
                const itemTotal = (basePrice + modExtra) * item.quantity;
                return (
                  <div key={item.id} className="pt-3 flex justify-between gap-4 text-sm">
                    <div>
                      <span className="font-bold text-brand-dark">
                        {item.quantity}x {item.menuItem.name}
                      </span>
                      {item.selectedSize && (
                        <span className="block text-xs text-brand-muted italic mt-0.5">
                          Size: {item.selectedSize.name}
                        </span>
                      )}
                      {item.selectedModifiers && item.selectedModifiers.length > 0 && (
                        <div className="space-y-0.5 mt-1">
                          {item.selectedModifiers.map((m, mIdx) => (
                            <span key={mIdx} className="block text-[11px] font-mono text-brand-dark/80">
                              + {m.optionName} {m.price > 0 ? `(+€${m.price.toFixed(2)})` : '(Free)'}
                            </span>
                          ))}
                        </div>
                      )}
                      {item.notes && (
                        <span className="block text-xs text-brand-accent italic truncate max-w-[200px] mt-0.5">
                          &ldquo;{item.notes}&rdquo;
                        </span>
                      )}
                    </div>
                    <span className="text-brand-dark font-bold">&euro;{itemTotal.toFixed(2)}</span>
                  </div>
                );
              })}
            </div>

            {renderPromoCodeBox('desktop')}

            {/* Calculations block */}
            <div className="border-t border-brand-dark/5 pt-4 space-y-2 text-xs sm:text-sm text-brand-muted">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="text-brand-dark font-semibold">&euro;{subtotal.toFixed(2)}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700 font-semibold">
                  <span>Discount ({appliedPromoCode})</span>
                  <span>-&euro;{discountAmount.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="flex items-center">
                  Packaging Fee <span className="ml-1 text-[11px] bg-brand-dark/5 px-1.5 py-0.5 rounded-md font-sans">Statutory</span>
                </span>
                <span className="text-brand-dark font-semibold">&euro;{packagingFee.toFixed(2)}</span>
              </div>
              {serviceType === 'delivery' && (
                <div className="flex justify-between">
                  <span>Delivery ({activeDeliveryZone ? activeDeliveryZone.name : 'Standard'})</span>
                  <span className="text-brand-dark font-semibold">&euro;{deliveryCharges.toFixed(2)}</span>
                </div>
              )}
              <div className="border-t border-dashed border-brand-dark/10 pt-3 font-bold text-base flex justify-between text-brand-dark">
                <span>GRAND TOTAL</span>
                <span>&euro;{total.toFixed(2)}</span>
              </div>
            </div>
          </div>

        </div>

      ) : (

        /* MENU SELECTION & ACTIVE CART SPLIT SCREEN */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 items-start">
          
          {/* Sticky Search + Veg Filter + Categories Rail (Pinned below top header on mobile) */}
          <div className="lg:col-span-3 space-y-2.5 sticky top-[56px] sm:top-[72px] z-20 -mx-4 px-4 py-2.5 bg-brand-beige/95 backdrop-blur-md border-b border-brand-dark/[0.06] lg:static lg:mx-0 lg:px-0 lg:py-0 lg:bg-transparent lg:border-0">
            {/* Search & Veg Filter Bar */}
            <div className="flex items-center gap-2">
              <div className="relative flex-1 min-w-0">
                <Search className="w-4 h-4 text-brand-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={dishSearch}
                  onChange={(e) => setDishSearch(e.target.value)}
                  placeholder="Search dishes, naan, biryani..."
                  aria-label="Search menu dishes"
                  className="w-full pl-9 pr-8 py-2.5 bg-white border border-brand-dark/[0.1] rounded-full text-sm text-brand-dark placeholder:text-brand-muted/70 focus:outline-none focus:border-brand-accent focus:ring-2 focus:ring-brand-accent/15 min-h-[42px]"
                />
                {dishSearch && (
                  <button
                    type="button"
                    onClick={() => setDishSearch('')}
                    aria-label="Clear dish search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-brand-muted hover:text-brand-dark rounded-full"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => setVegOnly((v) => !v)}
                aria-pressed={vegOnly}
                className={`shrink-0 inline-flex items-center gap-1 px-3 py-2.5 rounded-full text-xs font-bold border transition-colors min-h-[42px] ${
                  vegOnly
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                    : 'bg-white text-brand-dark border-brand-dark/[0.1] hover:border-emerald-600/40'
                }`}
              >
                <Leaf className="w-3.5 h-3.5" />
                <span>Veg</span>
              </button>
            </div>

            <span className="hidden lg:block font-sans text-xs text-brand-accent tracking-wider font-extrabold uppercase pt-2">
              Menu Sections
            </span>
            <div className="relative flex items-center lg:block">
              {/* Left Gradient Fade Mask - Mobile only */}
              {showLeftArrow && (
                <div className="pointer-events-none absolute left-0 top-0 bottom-0 w-10 bg-gradient-to-r from-brand-beige to-transparent z-10 lg:hidden animate-fade-in" />
              )}
              
              {/* Left Arrow Button */}
              {showLeftArrow && (
                <button
                  type="button"
                  onClick={() => scrollCategories('left')}
                  className="absolute left-0 z-20 bg-brand-dark/90 text-white hover:bg-brand-dark w-8 h-8 rounded-full flex items-center justify-center lg:hidden shadow-md active:scale-90 transition-all"
                  aria-label="Scroll categories left"
                >
                  <ChevronLeft className="w-4 h-4 stroke-[2.5]" />
                </button>
              )}

              {/* Scrollable Container */}
              <div 
                ref={categoriesRef}
                onScroll={updateArrows}
                className="flex lg:flex-col overflow-x-auto lg:overflow-visible gap-2 pb-2 lg:pb-0 scrollbar-none w-full scroll-smooth px-1 lg:px-0 py-1"
              >
                {catalogDeals && catalogDeals.length > 0 && (
                  <button
                    type="button"
                    id="order-category-btn-deals"
                    onClick={(e) => {
                      setDishSearch('');
                      setSelectedCategory('🎁 Deals & Offers');
                      e.currentTarget.scrollIntoView({
                        behavior: 'smooth',
                        block: 'nearest',
                        inline: 'center'
                      });
                    }}
                    className={`text-left px-4 py-2 lg:px-4 lg:py-2.5 text-xs font-sans tracking-wide transition-all duration-200 lg:w-full whitespace-nowrap lg:whitespace-normal font-bold group relative flex items-center justify-between gap-2 shrink-0 rounded-full active:scale-95 min-h-[38px] border ${
                      !isSearchingDishes && (selectedCategory === '🎁 Deals & Offers' || selectedCategory === 'Deals & Offers')
                        ? 'bg-brand-accent text-white border-brand-accent shadow-xs'
                        : 'bg-amber-50 text-amber-900 border-amber-200 hover:bg-amber-100'
                    }`}
                  >
                    <span className="flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Deals &amp; Combos</span>
                    </span>
                    <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full tabular-nums ${
                      !isSearchingDishes && (selectedCategory === '🎁 Deals & Offers' || selectedCategory === 'Deals & Offers')
                        ? 'bg-white/20 text-white'
                        : 'bg-amber-200/80 text-amber-950'
                    }`}>
                      {catalogDeals.length}
                    </span>
                  </button>
                )}

                {catalogCategories.map((cat) => {
                  const isActive = !isSearchingDishes && selectedCategory === cat.name;
                  return (
                    <button
                      type="button"
                      id={`order-category-btn-${cat.slug || cat.name.replace(/\s+/g, '-').toLowerCase()}`}
                      key={cat.id || cat.name}
                      onClick={(e) => {
                        setDishSearch('');
                        setSelectedCategory(cat.name);
                        e.currentTarget.scrollIntoView({
                          behavior: 'smooth',
                          block: 'nearest',
                          inline: 'center'
                        });
                      }}
                      className={`text-left px-4 py-2 lg:px-4 lg:py-2.5 text-xs font-sans tracking-wide transition-all duration-200 lg:w-full whitespace-nowrap lg:whitespace-normal font-bold group relative flex items-center justify-between shrink-0 rounded-full active:scale-95 min-h-[38px] border ${
                        isActive
                          ? 'bg-brand-dark text-white border-brand-dark shadow-xs'
                          : 'bg-white text-brand-muted border-brand-dark/[0.08] hover:text-brand-dark hover:border-brand-dark/20'
                      }`}
                    >
                      <span>{cat.name}</span>
                      {isActive && (
                        <span className="w-2 h-2 rounded-full bg-brand-accent shrink-0 ml-2 hidden lg:inline-block animate-pulse"></span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Right Gradient Fade Mask - Mobile only */}
              {showRightArrow && (
                <div className="pointer-events-none absolute right-0 top-0 bottom-0 w-10 bg-gradient-to-l from-brand-beige to-transparent z-10 lg:hidden animate-fade-in" />
              )}

              {/* Right Arrow Button */}
              {showRightArrow && (
                <button
                  type="button"
                  onClick={() => scrollCategories('right')}
                  className="absolute right-0 z-20 bg-brand-dark/90 text-white hover:bg-brand-dark w-8 h-8 rounded-full flex items-center justify-center lg:hidden shadow-md active:scale-90 transition-all"
                  aria-label="Scroll categories right"
                >
                  <ChevronRight className="w-4 h-4 stroke-[2.5]" />
                </button>
              )}
            </div>
          </div>

          {/* Menu Items Grid Column */}
          <div className="lg:col-span-5 space-y-3 sm:space-y-4">
            <div className="flex justify-between items-baseline gap-2">
              <h2 className="text-lg sm:text-xl font-bold tracking-tight text-brand-dark">
                {isSearchingDishes ? `Results for "${dishSearch.trim()}"` : selectedCategory}
              </h2>
              <span className="text-xs text-brand-muted font-medium shrink-0 tabular-nums">
                {!isSearchingDishes && (selectedCategory === '🎁 Deals & Offers' || selectedCategory === 'Deals & Offers')
                  ? `${catalogDeals.length} deals`
                  : `${filteredItems.length} item${filteredItems.length === 1 ? '' : 's'}`}
              </span>
            </div>

            {/* If Deals & Combos is selected (and not actively searching dishes) */}
            {!isSearchingDishes && (selectedCategory === '🎁 Deals & Offers' || selectedCategory === 'Deals & Offers') ? (
              <div className="space-y-3.5 sm:space-y-4 animate-slide-up" id="deal-items-scrollable">
                {catalogDeals.map((deal) => (
                  <div 
                    key={deal.id}
                    id={`deal-card-${deal.id}`}
                    className="p-4 sm:p-6 bg-gradient-to-br from-amber-500/5 to-transparent border border-amber-500/20 rounded-3xl shadow-[0_2px_12px_rgba(0,0,0,0.03)] hover:shadow-[0_8px_24px_rgba(0,0,0,0.06)] transition-all space-y-4"
                  >
                    <div className="flex justify-between items-start gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 bg-brand-accent text-white text-[10px] font-bold uppercase tracking-wider rounded-full">
                            {deal.badgeText || 'SPECIAL OFFER'}
                          </span>
                        </div>
                        <h3 className="text-base sm:text-lg font-bold text-brand-dark">
                          {deal.title}
                        </h3>
                        {deal.description && (
                          <p className="text-xs sm:text-sm text-brand-muted leading-relaxed font-normal">
                            {deal.description}
                          </p>
                        )}
                      </div>
                      <div className="text-right shrink-0">
                        <span className="text-base sm:text-lg font-black text-brand-accent block">
                          &euro;{deal.bundlePrice.toFixed(2)}
                        </span>
                      </div>
                    </div>

                    {/* Step overview */}
                    {deal.steps && deal.steps.length > 0 && (
                      <div className="bg-white/80 p-3 rounded-2xl border border-brand-dark/5 space-y-1 text-xs">
                        <span className="font-bold text-brand-dark uppercase tracking-wider text-[11px] block">
                          Package Includes:
                        </span>
                        <ul className="space-y-0.5 text-brand-muted">
                          {deal.steps.map((st, sIdx) => (
                            <li key={sIdx} className="flex items-center gap-1.5">
                              <span className="w-1.5 h-1.5 rounded-full bg-brand-accent"></span>
                              <span>{st.stepName} ({st.count || 1} item{st.count > 1 ? 's' : ''})</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    <div className="pt-1 flex justify-end">
                      <button
                        type="button"
                        onClick={() => handleOpenDealModal(deal)}
                        className="w-full sm:w-auto bg-brand-accent text-white hover:bg-brand-dark px-6 py-3 text-xs sm:text-sm font-bold uppercase tracking-wider transition-all rounded-full shadow-md active:scale-95 flex items-center justify-center gap-2 min-h-[44px]"
                      >
                        <Sparkles className="w-4 h-4" />
                        <span>CUSTOMIZE DEAL &bull; &euro;{deal.bundlePrice.toFixed(2)}</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              /* Regular category food list — Standard Deliveroo / Uber Eats Compact Horizontal Cards */
              <div className="space-y-3 animate-slide-up" key={isSearchingDishes ? `search-${normalizedDishSearch}` : selectedCategory} id="order-items-scrollable">
                {filteredItems.length === 0 ? (
                  <div className="text-center py-12 bg-white rounded-2xl border border-brand-dark/[0.08] p-6 space-y-2">
                    <p className="text-sm font-semibold text-brand-dark">No matching dishes found</p>
                    <p className="text-xs text-brand-muted">
                      {isSearchingDishes ? 'Try a different keyword or clear the Veg filter.' : 'Try another menu section or clear filters.'}
                    </p>
                    {(isSearchingDishes || vegOnly) && (
                      <button
                        type="button"
                        onClick={() => {
                          setDishSearch('');
                          setVegOnly(false);
                        }}
                        className="mt-2 inline-flex items-center px-4 py-2 rounded-full bg-brand-dark text-white text-xs font-bold"
                      >
                        Reset Filters
                      </button>
                    )}
                  </div>
                ) : (
                  filteredItems.map((item) => {
                    const activeSize = selectedSizes[item.id];
                    const activePrice = activeSize ? activeSize.price : item.price;
                    const applicableGroups = getOptionGroupsForItem(item);
                    const hasCustomizations = (item.sizeOptions && item.sizeOptions.length > 0) || applicableGroups.length > 0;

                    // Find matching cart items for live quantity stepper / badge
                    const matchingCartItems = cart.filter((c) => String(c.menuItem.id) === String(item.id));
                    const totalQtyInCart = matchingCartItems.reduce((sum, c) => sum + c.quantity, 0);
                    const simpleCartEntry = !hasCustomizations ? matchingCartItems[0] : undefined;
                    const hasImage = Boolean(item.imageUrl && item.imageUrl.trim());

                    return (
                      <div 
                        key={item.id} 
                        id={`dish-card-${item.id}`}
                        onClick={() => {
                          if (!item.isSoldOut && hasCustomizations) {
                            handleOpenCustomization(item);
                          }
                        }}
                        className={`p-4 bg-white rounded-2xl border border-brand-dark/[0.08] shadow-[0_2px_10px_rgba(44,38,33,0.04)] hover:shadow-[0_6px_20px_rgba(44,38,33,0.08)] transition-all duration-200 flex items-stretch justify-between gap-3.5 ${
                          item.isSoldOut ? 'opacity-60 bg-stone-50' : hasCustomizations ? 'cursor-pointer' : ''
                        }`}
                      >
                        {/* Left Info Column */}
                        <div className="flex-1 min-w-0 flex flex-col justify-between gap-2">
                          <div className="space-y-1">
                            <div className="flex items-start gap-1.5 flex-wrap">
                              <h3 className="text-[15px] sm:text-base font-bold text-brand-dark leading-snug">
                                {item.name}
                              </h3>
                              {item.isVeg && (
                                <span
                                  className="inline-flex items-center gap-0.5 text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded-md shrink-0 mt-0.5"
                                  title="Vegetarian"
                                >
                                  <Leaf className="w-2.5 h-2.5" />
                                  Veg
                                </span>
                              )}
                              {item.isSoldOut && (
                                <span className="inline-block text-[10px] font-bold uppercase tracking-wider text-rose-700 bg-rose-50 border border-rose-200 px-1.5 py-0.5 rounded-md shrink-0 mt-0.5">
                                  Sold Out
                                </span>
                              )}
                            </div>

                            {item.description && (
                              <p className="text-[13px] text-brand-muted leading-relaxed line-clamp-2">
                                {item.description}
                              </p>
                            )}
                          </div>

                          <div className="flex items-center flex-wrap gap-2 pt-0.5">
                            <span className="text-sm sm:text-[15px] font-extrabold text-brand-dark tabular-nums">
                              &euro;{activePrice.toFixed(2)}
                            </span>

                            {hasCustomizations && !item.isSoldOut && (
                              <span className="text-[11px] font-medium text-brand-muted bg-brand-dark/[0.04] px-2 py-0.5 rounded-md inline-flex items-center gap-1">
                                <Sliders className="w-2.5 h-2.5 text-brand-accent" />
                                Customisable
                              </span>
                            )}

                            {totalQtyInCart > 0 && hasCustomizations && (
                              <span className="text-[11px] font-bold text-brand-accent bg-brand-accent/10 px-2 py-0.5 rounded-md tabular-nums">
                                {totalQtyInCart} in basket
                              </span>
                            )}

                            <span
                              id={`added-notif-${item.id}`}
                              className="text-[11px] font-bold text-emerald-600 opacity-0 transition-opacity duration-300"
                            >
                              ✓ Added
                            </span>
                          </div>
                        </div>

                        {/* Right Column: Optional Dish Thumbnail (12px inner radius) + Compact Action / Stepper */}
                        <div
                          className={`shrink-0 flex flex-col items-end ${hasImage ? 'justify-between' : 'justify-center'}`}
                          onClick={(e) => e.stopPropagation()}
                        >
                          {hasImage ? (
                            <div className="relative w-[92px] sm:w-[104px] aspect-square rounded-xl overflow-hidden bg-brand-beige border border-brand-dark/[0.06]">
                              <img
                                src={item.imageUrl}
                                alt={item.name}
                                loading="lazy"
                                className="w-full h-full object-cover"
                              />
                              {!item.isSoldOut && (
                                <div className="absolute bottom-1.5 right-1.5 left-1.5 flex justify-end">
                                  {simpleCartEntry ? (
                                    <div className="inline-flex items-center bg-brand-dark text-white rounded-full p-0.5 shadow-md">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          simpleCartEntry.quantity <= 1
                                            ? removeFromCart(simpleCartEntry.id)
                                            : updateQuantity(simpleCartEntry.id, -1)
                                        }
                                        className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-white/15 active:scale-90 transition-all"
                                        aria-label={`Remove one ${item.name}`}
                                      >
                                        <Minus className="w-3.5 h-3.5" />
                                      </button>
                                      <span className="text-xs font-bold px-1.5 tabular-nums min-w-[18px] text-center">
                                        {simpleCartEntry.quantity}
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() => updateQuantity(simpleCartEntry.id, 1)}
                                        className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-white/15 active:scale-90 transition-all"
                                        aria-label={`Add one more ${item.name}`}
                                      >
                                        <Plus className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  ) : (
                                    <button
                                      type="button"
                                      id={`add-to-cart-btn-${item.id}`}
                                      onClick={() => handleOpenCustomization(item)}
                                      aria-label={`Add ${item.name} to basket`}
                                      className="w-8 h-8 rounded-full bg-white text-brand-dark hover:bg-brand-accent hover:text-white border border-brand-dark/10 shadow-md flex items-center justify-center active:scale-90 transition-all"
                                    >
                                      <Plus className="w-4 h-4 stroke-[2.5]" />
                                    </button>
                                  )}
                                </div>
                              )}
                            </div>
                          ) : (
                            /* Text-only compact card action */
                            !item.isSoldOut && (
                              simpleCartEntry ? (
                                <div className="inline-flex items-center bg-brand-dark text-white rounded-full p-1 shadow-xs">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      simpleCartEntry.quantity <= 1
                                        ? removeFromCart(simpleCartEntry.id)
                                        : updateQuantity(simpleCartEntry.id, -1)
                                    }
                                    className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-white/15 active:scale-90 transition-all"
                                    aria-label={`Remove one ${item.name}`}
                                  >
                                    <Minus className="w-3.5 h-3.5" />
                                  </button>
                                  <span className="text-xs font-bold px-2 tabular-nums min-w-[22px] text-center">
                                    {simpleCartEntry.quantity}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => updateQuantity(simpleCartEntry.id, 1)}
                                    className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-white/15 active:scale-90 transition-all"
                                    aria-label={`Add one more ${item.name}`}
                                  >
                                    <Plus className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  id={`add-to-cart-btn-${item.id}`}
                                  onClick={() => handleOpenCustomization(item)}
                                  className="inline-flex items-center gap-1 px-4 py-2 rounded-full bg-brand-dark text-white hover:bg-brand-accent text-xs font-bold shadow-xs active:scale-95 transition-all min-h-[40px]"
                                >
                                  <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                                  <span>{hasCustomizations ? 'Choose' : 'Add'}</span>
                                </button>
                              )
                            )
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </div>

          {/* Right Checkout Basket Column (Desktop only — mobile uses floating dock) */}
          <div className="hidden lg:block lg:col-span-4 bg-white rounded-2xl border border-brand-dark/[0.08] shadow-[0_4px_20px_rgba(44,38,33,0.04)] p-5 space-y-4 lg:sticky lg:top-24">
            <div className="flex items-center justify-between border-b border-brand-dark/5 pb-3.5">
              <div className="flex items-center space-x-2.5">
                <div className="w-8 h-8 rounded-xl bg-brand-accent/10 text-brand-accent flex items-center justify-center">
                  <CookingPot className="w-4 h-4" />
                </div>
                <h3 className="text-base font-bold text-brand-dark">
                  Shopping Basket
                </h3>
              </div>
              
              <div className="flex items-center space-x-2">
                <span className="text-xs bg-brand-dark text-white px-2.5 py-1 rounded-full font-bold">
                  {cart.reduce((acc, curr) => acc + curr.quantity, 0)}
                </span>
                {cart.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setCart([])}
                    className="text-xs text-brand-muted hover:text-red-600 font-medium px-2.5 py-1 rounded-full hover:bg-red-50 transition-colors"
                    title="Clear entire basket"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>

            {cart.length === 0 ? (
              <div className="text-center py-12 px-4 space-y-3" id="empty-basket-message">
                <div className="w-14 h-14 rounded-2xl bg-brand-dark/[0.03] text-brand-muted flex items-center justify-center mx-auto">
                  <CookingPot className="w-7 h-7 stroke-[1.5]" />
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-bold text-brand-dark">Your basket is empty</p>
                  <p className="text-xs text-brand-muted leading-relaxed max-w-[200px] mx-auto">
                    Select dishes on the left to start building your feast.
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-5">
                
                {/* Active items scroll box with modern cardlets */}
                <div className="max-h-[340px] overflow-y-auto space-y-2.5 pr-1 scrollbar-thin" id="cart-items-scroller">
                  {cart.map((cartItem) => {
                    const basePrice = cartItem.selectedSize ? cartItem.selectedSize.price : cartItem.menuItem.price;
                    const modExtra = cartItem.selectedModifiers
                      ? cartItem.selectedModifiers.reduce((acc, m) => acc + (m.price || 0) * (m.quantity || 1), 0)
                      : 0;
                    const itemTotal = (basePrice + modExtra) * cartItem.quantity;
                    return (
                      <div 
                        key={cartItem.id} 
                        className="bg-brand-dark/[0.02] hover:bg-brand-dark/[0.04] p-3.5 rounded-2xl space-y-2.5 transition-all"
                      >
                        <div className="flex justify-between items-start gap-3">
                          <div className="space-y-1 flex-1 min-w-0">
                            <span className="text-sm font-bold text-brand-dark block leading-snug">
                              {cartItem.menuItem.name}
                            </span>
                            
                            <div className="flex flex-col gap-0.5">
                              {cartItem.selectedSize && (
                                <span className="text-[11px] font-semibold bg-brand-dark/5 text-brand-dark px-2 py-0.5 rounded-md w-max">
                                  {cartItem.selectedSize.name}
                                </span>
                              )}
                              {cartItem.selectedModifiers && cartItem.selectedModifiers.length > 0 && (
                                <div className="space-y-0.5 mt-0.5">
                                  {cartItem.selectedModifiers.map((m, mIdx) => {
                                    const qty = m.quantity || 1;
                                    const totalModPrice = (m.price || 0) * qty;
                                    return (
                                      <span key={mIdx} className="block text-[11px] font-mono text-brand-dark/80 leading-snug">
                                        + {qty > 1 ? `${qty}x ` : ''}{m.optionName} {m.price > 0 ? `(+€${totalModPrice.toFixed(2)})` : '(Free)'}
                                      </span>
                                    );
                                  })}
                                </div>
                              )}
                              {cartItem.notes && (
                                <span className="text-xs text-brand-accent italic block mt-0.5 break-words">
                                  &ldquo;{cartItem.notes}&rdquo;
                                </span>
                              )}
                            </div>
                          </div>
                          
                          <span className="text-sm font-extrabold text-brand-dark shrink-0">
                            &euro;{itemTotal.toFixed(2)}
                          </span>
                        </div>

                        {/* Adjust qty panel with capsule stepper */}
                        <div className="flex items-center justify-between pt-1 border-t border-brand-dark/5">
                          <button
                            type="button"
                            id={`remove-cart-item-btn-${cartItem.id}`}
                            onClick={() => removeFromCart(cartItem.id)}
                            className="text-xs text-brand-muted hover:text-red-600 font-medium flex items-center space-x-1 px-2 py-1 rounded-full hover:bg-red-50 transition-all"
                            aria-label={`Remove ${cartItem.menuItem.name} from cart`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Remove</span>
                          </button>

                          <div className="flex items-center space-x-1.5 bg-brand-dark/[0.06] p-1 rounded-full">
                            <button
                              type="button"
                              id={`decrease-qty-btn-${cartItem.id}`}
                              onClick={() => updateQuantity(cartItem.id, -1)}
                              className="w-6 h-6 rounded-full flex items-center justify-center text-brand-dark hover:bg-white active:scale-90 transition-all"
                              disabled={cartItem.quantity <= 1}
                              aria-label="Decrease quantity"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="text-xs font-bold text-brand-dark px-1.5 min-w-[20px] text-center">
                              {cartItem.quantity}
                            </span>
                            <button
                              type="button"
                              id={`increase-qty-btn-${cartItem.id}`}
                              onClick={() => updateQuantity(cartItem.id, 1)}
                              className="w-6 h-6 rounded-full flex items-center justify-center text-brand-dark hover:bg-white active:scale-90 transition-all"
                              aria-label="Increase quantity"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Calculation breakdown */}
                <div className="bg-brand-dark/[0.02] p-4 rounded-2xl space-y-2 text-xs text-brand-muted">
                  <div className="flex justify-between">
                    <span className="font-medium">Menu Subtotal</span>
                    <span className="text-brand-dark font-bold">&euro;{subtotal.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="flex items-center font-medium">
                      Packaging Fee <span className="ml-1 text-[10px] bg-brand-dark/5 px-1.5 py-0.2 rounded font-sans">Statutory</span>
                    </span>
                    <span className="text-brand-dark font-bold">&euro;{packagingFee.toFixed(2)}</span>
                  </div>
                  <div className="border-t border-brand-dark/5 pt-2.5 flex justify-between items-baseline text-brand-dark">
                    <span className="font-bold text-sm">Total</span>
                    <span className="font-extrabold text-base">&euro;{total.toFixed(2)}</span>
                  </div>
                </div>

                {/* Apple Pay / Samsung style checkout pill button */}
                <button
                  type="button"
                  id="start-checkout-btn"
                  onClick={() => {
                    if (!takeawayEnabled) {
                      setShowTakeawayWarningModal(true);
                    } else {
                      setIsCheckoutMode(true);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }
                  }}
                  className={`w-full py-4 px-6 font-bold text-xs sm:text-sm uppercase tracking-wider text-center transition-all rounded-full flex items-center justify-between shadow-md hover:shadow-lg active:scale-[0.98] ${
                    !takeawayEnabled
                      ? 'bg-red-700 hover:bg-red-800 text-white'
                      : 'bg-brand-accent text-white hover:bg-brand-dark'
                  }`}
                >
                  <span>{!takeawayEnabled ? 'ONLINE ORDER CLOSED' : 'PROCEED TO DETAILS'}</span>
                  <span className="bg-white/20 px-3 py-1 rounded-full text-xs font-extrabold flex items-center gap-1.5">
                    <span>&euro;{total.toFixed(2)}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </button>

              </div>
            )}

          </div>

        </div>
      )}

      {/* Custom Warning Modal Dialog */}
      {showWarningModal && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in overflow-y-auto">
          <div className="relative my-auto w-full max-w-md bg-white rounded-3xl p-6 sm:p-8 space-y-4 shadow-2xl animate-scale-up max-h-[90vh] overflow-y-auto">
            
            {/* Close Button X */}
            <button
              type="button"
              onClick={() => setShowWarningModal(false)}
              className="absolute top-4 right-4 p-2 text-brand-muted hover:text-brand-dark rounded-full hover:bg-brand-dark/5 transition-all"
              aria-label="Close warning"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Warning Content */}
            <div className="text-center space-y-2.5 pt-1">
              <div className="w-12 h-12 bg-brand-accent/10 text-brand-accent flex items-center justify-center rounded-2xl mx-auto">
                <Sparkles className="w-6 h-6 animate-pulse" />
              </div>
              <h3 className="text-lg sm:text-xl font-bold tracking-tight text-brand-dark">
                Online Ordering Notice
              </h3>
              <p className="text-xs sm:text-sm text-brand-muted leading-relaxed font-normal text-center">
                {noticeText}
              </p>
              <p className="text-xl sm:text-2xl font-extrabold text-brand-dark tracking-tight">
                {noticePhone}
              </p>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
              <a
                href={`tel:${noticePhone.replace(/\s+/g, '')}`}
                className="flex-1 bg-brand-accent hover:bg-brand-dark text-white py-3 text-xs sm:text-sm font-bold uppercase tracking-wider text-center rounded-full shadow-sm active:scale-95 transition-all flex items-center justify-center space-x-2"
              >
                <Phone className="w-4 h-4" />
                <span>Call Now</span>
              </a>
              <button
                type="button"
                onClick={() => setShowWarningModal(false)}
                className="flex-1 bg-brand-dark/5 hover:bg-brand-dark/10 text-brand-dark py-3 text-xs sm:text-sm font-bold uppercase tracking-wider text-center rounded-full transition-all"
              >
                Dismiss
              </button>
            </div>

          </div>
        </div>,
        document.body
      )}

      {/* Custom Takeaway Closed Warning Modal Dialog */}
      {showTakeawayWarningModal && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs animate-fade-in overflow-y-auto" id="takeaway-disabled-modal">
          <div className="relative my-auto w-full max-w-sm sm:max-w-md bg-white rounded-3xl p-5 sm:p-6 space-y-4 shadow-2xl animate-scale-up max-h-[90vh] overflow-y-auto">
            
            {/* Close Button X */}
            <button
              type="button"
              onClick={() => setShowTakeawayWarningModal(false)}
              className="absolute top-3 right-3 p-2 text-brand-muted hover:text-brand-dark rounded-full hover:bg-brand-dark/5 transition-all"
              aria-label="Close warning"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Warning Content */}
            <div className="text-center space-y-2.5 pt-1">
              <div className="w-10 h-10 bg-red-100 text-red-700 flex items-center justify-center rounded-2xl mx-auto">
                <ShoppingBag className="w-5 h-5 animate-pulse" />
              </div>
              <h3 className="text-base sm:text-lg font-bold tracking-tight text-brand-dark">
                Online Ordering Paused
              </h3>
              <p className="text-xs sm:text-sm text-brand-muted leading-relaxed font-normal text-center">
                {takeawayNotice}
              </p>
              <p className="text-xs text-brand-accent font-bold uppercase tracking-wider">
                We are actively taking orders by phone! Please dial:
              </p>
              <p className="text-xl sm:text-2xl font-extrabold text-brand-dark tracking-tight">
                {noticePhone}
              </p>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-2 pt-1">
              <a
                href={`tel:${noticePhone.replace(/\s+/g, '')}`}
                className="flex-1 bg-brand-accent hover:bg-brand-dark text-white py-3 text-xs sm:text-sm font-bold uppercase tracking-wider text-center rounded-full shadow-sm active:scale-95 transition-all flex items-center justify-center space-x-2"
              >
                <Phone className="w-3.5 h-3.5" />
                <span>Call Us Now</span>
              </a>
              <button
                type="button"
                onClick={() => setShowTakeawayWarningModal(false)}
                className="flex-1 bg-brand-dark/5 hover:bg-brand-dark/10 text-brand-dark py-3 text-xs sm:text-sm font-bold uppercase tracking-wider text-center rounded-full transition-all"
              >
                Browse Menu
              </button>
            </div>

          </div>
        </div>,
        document.body
      )}

      {/* Interactive Food Customization & Upsell Popup Modal (Deliveroo / UberEats style) */}
      {/* Dish Customization Bottom Sheet (Native <dialog> with sticky footer) */}
      {customizationItem && (() => {
        const applicableGroups = getOptionGroupsForItem(customizationItem);
        const baseItemPrice = customizationSize ? customizationSize.price : customizationItem.price;
        const allSelectedMods: SelectedModifier[] = (Object.values(customizationModifiers) as SelectedModifier[][]).flat();
        const modsExtra = allSelectedMods.reduce((acc: number, m: SelectedModifier) => acc + (m.price || 0) * (m.quantity || 1), 0);
        const customizationTotal = (baseItemPrice + modsExtra) * customizationQuantity;

        const isMandatorySatisfied = applicableGroups.every(grp => {
          if (grp.minSelection <= 0) return true;
          const count = (customizationModifiers[String(grp.id)] || []).reduce((sum, m) => sum + (m.quantity || 1), 0);
          return count >= grp.minSelection;
        });

        return (
          <BottomSheetDialog
            open={Boolean(customizationItem)}
            onClose={() => setCustomizationItem(null)}
            titleId="dish-customizer-title"
            eyebrow={customizationItem.category}
            title={customizationItem.name}
            subtitle={customizationItem.description || undefined}
            headerBadge={
              customizationItem.isVeg ? (
                <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded-md">
                  <Leaf className="w-2.5 h-2.5" />
                  Veg
                </span>
              ) : undefined
            }
            footer={
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1 bg-brand-dark/[0.06] p-1 rounded-full shrink-0">
                  <button
                    type="button"
                    onClick={() => setCustomizationQuantity(q => Math.max(1, q - 1))}
                    disabled={customizationQuantity <= 1}
                    className="w-9 h-9 rounded-full flex items-center justify-center text-brand-dark bg-white hover:bg-brand-dark hover:text-white transition-all active:scale-90 disabled:opacity-40"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="text-sm font-bold text-brand-dark px-2.5 min-w-[26px] text-center tabular-nums">
                    {customizationQuantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setCustomizationQuantity(q => q + 1)}
                    className="w-9 h-9 rounded-full flex items-center justify-center text-brand-dark bg-white hover:bg-brand-dark hover:text-white transition-all active:scale-90"
                    aria-label="Increase quantity"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                <button
                  type="button"
                  disabled={!isMandatorySatisfied}
                  onClick={handleConfirmCustomization}
                  className={`flex-1 py-3.5 px-5 text-xs sm:text-sm font-bold uppercase tracking-wider rounded-full shadow-sm active:scale-[0.98] transition-all flex items-center justify-center gap-2 min-h-[48px] tabular-nums ${
                    isMandatorySatisfied
                      ? 'bg-brand-accent hover:bg-brand-dark text-white'
                      : 'bg-stone-200 text-stone-500 cursor-not-allowed'
                  }`}
                >
                  <span>{isMandatorySatisfied ? 'Add to Basket' : 'Select Required'}</span>
                  <span>&bull;</span>
                  <span>&euro;{customizationTotal.toFixed(2)}</span>
                </button>
              </div>
            }
          >
            {/* Size options if available */}
            {customizationItem.sizeOptions && customizationItem.sizeOptions.length > 0 && (
              <div className="space-y-2.5 bg-brand-beige/60 p-4 rounded-2xl border border-brand-dark/[0.06]">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold text-brand-dark uppercase tracking-wider">
                    Choose Portion Size <span className="text-brand-accent">*</span>
                  </span>
                  <span className="text-[10px] bg-brand-dark text-white px-2 py-0.5 rounded-md font-bold uppercase">
                    Required
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {customizationItem.sizeOptions.map((opt) => {
                    const isSelected = customizationSize?.name === opt.name;
                    return (
                      <button
                        key={opt.name}
                        type="button"
                        onClick={() => setCustomizationSize(opt)}
                        className={`py-2.5 px-3 text-xs sm:text-sm font-semibold transition-all rounded-xl border flex flex-col items-center justify-center active:scale-95 min-h-[52px] ${
                          isSelected
                            ? 'bg-brand-dark text-white border-brand-dark shadow-xs'
                            : 'bg-white border-brand-dark/10 text-brand-dark hover:border-brand-dark/25'
                        }`}
                      >
                        <span>{opt.name}</span>
                        <span className={`text-[11px] tabular-nums ${isSelected ? 'text-white/80' : 'text-brand-muted'}`}>
                          &euro;{opt.price.toFixed(2)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Option Groups (Modifiers, Sauces, Included Drinks/Sides, Addons) */}
            {applicableGroups.map((group) => {
              const gid = String(group.id);
              const selectedInGroup = customizationModifiers[gid] || [];
              const groupTotalQty = selectedInGroup.reduce((sum, m) => sum + (m.quantity || 1), 0);
              const isMandatory = group.minSelection > 0;
              const isSatisfied = groupTotalQty >= group.minSelection;

              return (
                <div key={group.id} className="space-y-2.5 bg-brand-beige/60 p-4 rounded-2xl border border-brand-dark/[0.06]">
                  <div className="flex justify-between items-baseline gap-2">
                    <div>
                      <h2 className="text-xs sm:text-sm font-bold text-brand-dark uppercase tracking-wider">
                        {group.title}
                        {isMandatory && <span className="text-brand-accent ml-1">*</span>}
                      </h2>
                      <span className="text-[11px] text-brand-muted">
                        {isMandatory
                          ? `Select ${group.minSelection === 1 ? '1 option' : `at least ${group.minSelection} options`}`
                          : `Optional (up to ${group.maxSelection})`}
                      </span>
                    </div>
                    <span className={`text-[10px] px-2 py-0.5 rounded-md font-bold uppercase tracking-wider ${
                      isSatisfied
                        ? 'bg-emerald-100 text-emerald-800'
                        : isMandatory
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-brand-dark/[0.06] text-brand-muted'
                    }`}>
                      {isSatisfied ? 'Done' : isMandatory ? 'Required' : 'Optional'}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-0.5">
                    {group.options.map((option) => {
                      const selectedMod = selectedInGroup.find(m => String(m.optionId) === String(option.id));
                      const isSelected = Boolean(selectedMod);
                      const optQty = selectedMod?.quantity || 1;
                      const price = option.priceModifier || 0;
                      const totalOptionPrice = price * optQty;

                      return (
                        <div
                          key={option.id}
                          onClick={() => {
                            if (group.maxSelection === 1) {
                              handleToggleModifierOption(group, option);
                            } else if (!isSelected) {
                              handleUpdateModifierQuantity(group, option, 1);
                            }
                          }}
                          className={`p-3 rounded-xl border text-left transition-all flex items-center justify-between gap-2 cursor-pointer min-h-[48px] ${
                            isSelected
                              ? 'bg-brand-dark text-white border-brand-dark shadow-xs'
                              : 'bg-white border-brand-dark/10 text-brand-dark hover:border-brand-dark/25'
                          }`}
                        >
                          <div className="flex items-center space-x-2.5 min-w-0 flex-1">
                            <span className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] shrink-0 ${
                              isSelected
                                ? 'bg-white text-brand-dark font-bold'
                                : 'border border-brand-dark/30 text-transparent'
                            }`}>
                              ✓
                            </span>
                            <div className="min-w-0">
                              <span className="text-xs sm:text-sm font-semibold leading-snug block break-words">
                                {option.name}
                              </span>
                              {isSelected && group.maxSelection > 1 && optQty > 1 && (
                                <span className="text-[10px] text-amber-300 font-bold">
                                  {optQty} selected
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            {group.maxSelection > 1 && isSelected ? (
                              <div 
                                className="flex items-center space-x-1 bg-white/20 p-1 rounded-full shrink-0" 
                                onClick={(e) => e.stopPropagation()}
                              >
                                <button
                                  type="button"
                                  onClick={() => handleUpdateModifierQuantity(group, option, -1)}
                                  className="w-6 h-6 rounded-full flex items-center justify-center bg-white text-brand-dark hover:bg-rose-50 hover:text-rose-700 transition-all font-bold text-xs"
                                  aria-label="Decrease quantity"
                                >
                                  -
                                </button>
                                <span className="text-xs font-bold text-white px-1.5 min-w-[16px] text-center tabular-nums">
                                  {optQty}
                                </span>
                                <button
                                  type="button"
                                  disabled={groupTotalQty >= group.maxSelection}
                                  onClick={() => handleUpdateModifierQuantity(group, option, 1)}
                                  className="w-6 h-6 rounded-full flex items-center justify-center bg-white text-brand-dark hover:bg-brand-accent hover:text-white transition-all font-bold text-xs disabled:opacity-40"
                                  aria-label="Increase quantity"
                                >
                                  +
                                </button>
                              </div>
                            ) : (
                              <span className={`text-xs tabular-nums shrink-0 ${
                                isSelected ? 'text-white/90' : price > 0 ? 'text-brand-accent font-bold' : 'text-brand-muted'
                              }`}>
                                {price > 0 ? `+€${price.toFixed(2)}` : 'Free'}
                              </span>
                            )}
                            {group.maxSelection > 1 && isSelected && price > 0 && (
                              <span className="text-xs tabular-nums text-white/90 shrink-0 font-bold">
                                +€{totalOptionPrice.toFixed(2)}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}

            {/* Special Instructions for Chef */}
            <div className="space-y-1.5">
              <label htmlFor="modal-custom-notes" className="block text-xs font-bold text-brand-dark">
                Special Instructions for Chef <span className="text-brand-muted font-normal">(optional)</span>
              </label>
              <input
                id="modal-custom-notes"
                name="customNotes"
                type="text"
                placeholder="e.g., extra crispy, sauce on side, mild chili..."
                value={customizationNotes}
                onChange={(e) => setCustomizationNotes(e.target.value)}
                className="w-full text-base px-3.5 py-2.5 bg-white border border-brand-dark/15 focus:border-brand-accent focus:ring-2 focus:ring-brand-accent/15 outline-none rounded-xl min-h-[48px] placeholder:text-brand-muted/60 transition-all"
              />
            </div>
          </BottomSheetDialog>
        );
      })()}

      {/* Combo Deal Customizer Bottom Sheet (Native <dialog> with sticky footer) */}
      {dealModalItem && (
        <BottomSheetDialog
          open={Boolean(dealModalItem)}
          onClose={() => setDealModalItem(null)}
          titleId="deal-customizer-title"
          eyebrow={dealModalItem.badgeText || 'Combo Deal'}
          title={dealModalItem.title}
          subtitle={dealModalItem.description || undefined}
          footer={
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setDealModalItem(null)}
                className="px-5 py-3.5 text-xs sm:text-sm font-bold uppercase tracking-wider bg-brand-dark/[0.06] hover:bg-brand-dark/10 text-brand-dark rounded-full transition-colors min-h-[48px]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeal}
                className="flex-1 py-3.5 px-5 text-xs sm:text-sm font-bold uppercase tracking-wider bg-brand-accent text-white hover:bg-brand-dark rounded-full shadow-sm active:scale-[0.98] transition-all flex items-center justify-center gap-1.5 min-h-[48px] tabular-nums"
              >
                <span>Add Deal to Basket</span>
                <span>&bull;</span>
                <span>&euro;{dealModalItem.bundlePrice.toFixed(2)}</span>
              </button>
            </div>
          }
        >
          {/* Deal Steps */}
          <div className="space-y-4">
            {dealModalItem.steps.map((step, idx) => {
              const stepProducts = catalogProducts.filter(p => p.category === step.categoryName || String(p.categoryId) === String(step.categoryId));
              const currentSelected = dealStepSelections[idx] || [];

              return (
                <div key={idx} className="space-y-2.5 bg-brand-beige/60 p-4 rounded-2xl border border-brand-dark/[0.06]">
                  <div className="flex justify-between items-baseline">
                    <h2 className="text-xs sm:text-sm font-bold text-brand-dark uppercase tracking-wider">
                      {step.stepName}
                    </h2>
                    <span className="text-[11px] text-brand-muted font-semibold tabular-nums">
                      {currentSelected.length}/{step.count || 1} chosen
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-0.5 max-h-52 overflow-y-auto pr-1">
                    {stepProducts.map((p) => {
                      const isChosen = currentSelected.some(s => s.id === p.id);
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            if (step.count === 1) {
                              setDealStepSelections(prev => ({ ...prev, [idx]: [p] }));
                            } else {
                              if (isChosen) {
                                setDealStepSelections(prev => ({ ...prev, [idx]: currentSelected.filter(s => s.id !== p.id) }));
                              } else {
                                if (currentSelected.length < (step.count || 1)) {
                                  setDealStepSelections(prev => ({ ...prev, [idx]: [...currentSelected, p] }));
                                }
                              }
                            }
                          }}
                          className={`p-3 rounded-xl border text-left transition-all flex items-center justify-between gap-2 active:scale-95 cursor-pointer min-h-[46px] ${
                            isChosen
                              ? 'bg-brand-dark text-white border-brand-dark shadow-xs'
                              : 'bg-white border-brand-dark/10 text-brand-dark hover:border-brand-dark/25'
                          }`}
                        >
                          <span className="text-xs sm:text-sm font-semibold leading-snug break-words">{p.name}</span>
                          <span className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] shrink-0 ${
                            isChosen ? 'bg-white text-brand-dark font-bold' : 'border border-brand-dark/30 text-transparent'
                          }`}>
                            ✓
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Deal Chef Notes */}
          <div className="space-y-1.5">
            <label htmlFor="deal-notes" className="block text-xs font-bold text-brand-dark">
              Instructions for Deal <span className="text-brand-muted font-normal">(optional)</span>
            </label>
            <input
              id="deal-notes"
              name="dealNotes"
              type="text"
              placeholder="e.g. no onions on burger, garlic naan preferred..."
              value={dealNotes}
              onChange={(e) => setDealNotes(e.target.value)}
              className="w-full text-base px-3.5 py-2.5 bg-white border border-brand-dark/15 focus:border-brand-accent focus:ring-2 focus:ring-brand-accent/15 outline-none rounded-xl min-h-[48px] placeholder:text-brand-muted/60 transition-all"
            />
          </div>
        </BottomSheetDialog>
      )}

      {/* Floating Delivery-App Mobile Basket Dock (positioned cleanly above Bottom Tab Bar) */}
      {cart.length > 0 && !isCheckoutMode && (
        <div
          className="lg:hidden fixed left-4 right-4 z-40 animate-slide-up"
          style={{ bottom: 'calc(68px + env(safe-area-inset-bottom, 0px))' }}
        >
          <button
            type="button"
            id="mobile-sticky-checkout-btn"
            onClick={() => {
              if (!takeawayEnabled) {
                setShowTakeawayWarningModal(true);
              } else {
                setIsCheckoutMode(true);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }
            }}
            className="w-full bg-brand-dark hover:bg-brand-accent text-white px-4 py-3 rounded-full shadow-[0_10px_30px_rgba(44,38,33,0.28)] active:scale-[0.98] transition-all flex items-center justify-between gap-3 min-h-[54px]"
          >
            <div className="flex items-center gap-2.5">
              <span className="bg-brand-accent text-white text-xs font-extrabold min-w-[26px] h-[26px] px-1.5 rounded-full flex items-center justify-center tabular-nums">
                {cart.reduce((acc, curr) => acc + curr.quantity, 0)}
              </span>
              <span className="text-sm font-bold tracking-tight">View Basket &amp; Checkout</span>
            </div>

            <span className="flex items-center gap-1.5 text-sm font-extrabold tabular-nums shrink-0">
              <span>&euro;{total.toFixed(2)}</span>
              <ArrowRight className="w-4 h-4" />
            </span>
          </button>
        </div>
      )}

    </div>
  );
};
