/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Navbar } from './components/Navbar';
import { CartItem, MenuItem, SelectedModifier } from './types';
import { Plus, Minus, Trash2, X, ShoppingBag, Send, PhoneCall, MessageCircle, CookingPot, Home, Calendar, User } from 'lucide-react';
import { useGoogleOneTapLogin } from '@react-oauth/google';
import { jwtDecode } from 'jwt-decode';
import { CookieConsent } from './components/CookieConsent';

// Dynamic imports of views to improve mobile load speeds and reduce FCP bundle footprint
const HomeView = React.lazy(() => import('./components/HomeView').then(m => ({ default: m.HomeView })));
const MenuView = React.lazy(() => import('./components/MenuView').then(m => ({ default: m.MenuView })));
const OrderView = React.lazy(() => import('./components/OrderView').then(m => ({ default: m.OrderView })));
const BookingView = React.lazy(() => import('./components/BookingView').then(m => ({ default: m.BookingView })));
const HistoryView = React.lazy(() => import('./components/HistoryView').then(m => ({ default: m.HistoryView })));
const ProfileView = React.lazy(() => import('./components/ProfileView').then(m => ({ default: m.ProfileView })));
const AdminDashboard = React.lazy(() => import('./components/AdminDashboard').then(m => ({ default: m.AdminDashboard })));
const AuthModal = React.lazy(() => import('./components/AuthModal').then(m => ({ default: m.AuthModal })));

// Brand themed loading animation aligned with editorial/sharp style guidelines
const BrandLoader = () => (
  <div className="min-h-[60vh] w-full flex flex-col items-center justify-center space-y-4 animate-fade-in bg-brand-beige">
    <div className="relative w-10 h-10">
      <div className="absolute inset-0 border border-brand-accent/20 rounded-none"></div>
      <div className="absolute inset-0 border border-t-brand-accent border-r-brand-accent rounded-none animate-spin"></div>
    </div>
    <span className="font-mono text-[10px] font-bold tracking-[0.25em] text-brand-accent uppercase animate-pulse">
      Preparing Authenticity...
    </span>
  </div>
);

export default function App() {
  // Check if session exists or if admin view is active to determine whether to disable One Tap
  const hasUserSession = !!localStorage.getItem('clay_oven_google_user');
  const isAdminView = typeof window !== 'undefined' && (window.location.hash.includes('admin') || window.location.pathname.includes('admin'));

  useGoogleOneTapLogin({
    onSuccess: async (credentialResponse) => {
      try {
        const token = credentialResponse.credential;
        if (!token) return;

        const decoded: any = jwtDecode(token);
        const user = {
          name: decoded.name || '',
          email: decoded.email || '',
          picture: decoded.picture || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=120',
          provider: 'google'
        };

        // Save user to localStorage
        localStorage.setItem('clay_oven_google_user', JSON.stringify(user));

        // Verify Google ID token server-side and sync profile
        try {
          const response = await fetch('/api/auth/google', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ idToken: token })
          });
          if (response.ok) {
            const dbUser = await response.json();
            if (dbUser.userToken) {
              localStorage.setItem('clay_oven_user_token', dbUser.userToken);
            }
            if (dbUser.adminToken) {
              localStorage.setItem('clay_oven_admin_token', dbUser.adminToken);
              window.dispatchEvent(new Event('admin_session_updated'));
            }
            const mergedUser = {
              ...user,
              name: dbUser.name || user.name,
              picture: dbUser.picture || user.picture,
              phone: dbUser.phone || undefined,
              address: dbUser.address || undefined,
              eircode: dbUser.eircode || undefined,
              dietaryPreferences: dbUser.dietaryPreferences || undefined
            };
            localStorage.setItem('clay_oven_google_user', JSON.stringify(mergedUser));
          }
        } catch (err) {
          console.error('Failed to sync google auto-login profile with database:', err);
        }

        // Notify app components to re-load user state
        window.dispatchEvent(new Event('profile_updated'));
      } catch (err) {
        console.error('Failed to parse Google One Tap credentials:', err);
      }
    },
    onError: () => {
      // Graceful silence for dev/localhost or dismissed prompts
    },
    disabled: hasUserSession || isAdminView,
    auto_select: true,
    use_fedcm_for_prompt: true
  });

  const [businessInfo, setBusinessInfo] = React.useState({
    business_name: 'THE ROYAL CLAY OVEN',
    address: 'Ballycasey Craft And Design Center, Shannon, County Clare V14 AW71',
    maps_url: 'https://maps.google.com/?q=The+Royal+Clay+Oven+Ballycasey+Craft+And+Design+Center+Shannon+County+Clare+V14+AW71',
    phone: '086 020 3720',
    mobile: '089 489 9950',
    whatsapp: '089 489 9950',
    email: 'sales@clayoven.ie'
  });
  const [storeSettings, setStoreSettings] = React.useState<Record<string, string>>({});

  React.useEffect(() => {
    const fetchBusinessInfo = async () => {
      try {
        const res = await fetch('/api/business-info');
        if (res.ok) {
          const data = await res.json();
          setBusinessInfo({
            business_name: data.business_name || 'THE ROYAL CLAY OVEN',
            address: data.address || 'Ballycasey Craft And Design Center, Shannon, County Clare V14 AW71',
            maps_url: data.maps_url || 'https://maps.google.com/?q=The+Royal+Clay+Oven+Ballycasey+Craft+And+Design+Center+Shannon+County+Clare+V14+AW71',
            phone: data.phone || '086 020 3720',
            mobile: data.mobile || '089 489 9950',
            whatsapp: data.whatsapp || '089 489 9950',
            email: data.email || 'sales@clayoven.ie'
          });
        }
      } catch (err) {
        console.error('Failed to load business information:', err);
      }
    };
    const fetchSettings = async () => {
      try {
        const res = await fetch('/api/settings');
        if (res.ok) {
          const data = await res.json();
          setStoreSettings(data);
        }
      } catch (err) {
        console.error('Failed to load store settings:', err);
      }
    };
    fetchBusinessInfo();
    fetchSettings();
    window.addEventListener('business_info_updated', fetchBusinessInfo);
    window.addEventListener('settings_updated', fetchSettings);
    return () => {
      window.removeEventListener('business_info_updated', fetchBusinessInfo);
      window.removeEventListener('settings_updated', fetchSettings);
    };
  }, []);

  const [currentTab, setCurrentTabInternal] = React.useState<string>(() => {
    const path = window.location.pathname.replace(/^\/|\/$/g, '');
    if (['home', 'menu', 'takeaway', 'booking', 'history', 'profile', 'admin'].includes(path)) {
      return path;
    }
    return 'home';
  });

  const setCurrentTab = (tab: string) => {
    setCurrentTabInternal(tab);
    const targetPath = tab === 'home' ? '/' : `/${tab}`;
    if (window.location.pathname !== targetPath) {
      window.history.pushState(null, '', targetPath);
    }
  };

  // Always start pages cleanly at the top on initial load, tab change, or browser navigation
  React.useEffect(() => {
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, []);

  React.useEffect(() => {
    const scrollToTop = () => {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    };
    scrollToTop();
    const raf = requestAnimationFrame(scrollToTop);
    return () => cancelAnimationFrame(raf);
  }, [currentTab]);

  React.useEffect(() => {
    const handlePopState = () => {
      const path = window.location.pathname.replace(/^\/|\/$/g, '');
      if (['home', 'menu', 'takeaway', 'booking', 'history', 'profile', 'admin'].includes(path)) {
        setCurrentTabInternal(path);
      } else if (path === '') {
        setCurrentTabInternal('home');
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  React.useEffect(() => {
    const metaTitles: Record<string, string> = {
      home: 'The Royal Clay Oven | Authentic Pakistani Cuisine & Takeaway Shannon',
      menu: 'Our Menu | The Royal Clay Oven | Authentic Pakistani Dishes',
      takeaway: 'Order Takeaway Online | The Royal Clay Oven Shannon',
      booking: 'Book a Table | The Royal Clay Oven Shannon',
      history: 'Order History | The Royal Clay Oven',
      profile: 'My Profile | The Royal Clay Oven',
      admin: 'Admin Console | The Royal Clay Oven',
    };

    const metaDescriptions: Record<string, string> = {
      home: 'Enjoy authentic Pakistani cuisine, charcoal-fired clay oven tandoori, fresh flame-grilled kebabs, and pizzas from The Royal Clay Oven in Shannon, Co. Clare.',
      menu: 'Browse the menu booklet of The Royal Clay Oven. Choose from authentic biryanis, flame-grilled kebabs, tandoori clay oven specialties, and fresh pizzas.',
      takeaway: 'Order fresh Halal Pakistani food and takeaway collection online directly from The Royal Clay Oven in Shannon.',
      booking: 'Book your dining table online or reserve layouts for your events at The Royal Clay Oven in Shannon.',
      history: 'View your local takeaway orders and history at The Royal Clay Oven.',
      profile: 'Manage your user account profile and preferences at The Royal Clay Oven.',
      admin: 'Administrative dashboard for managing store settings, menus, and orders at The Royal Clay Oven.',
    };

    const title = metaTitles[currentTab] || metaTitles.home;
    const description = metaDescriptions[currentTab] || metaDescriptions.home;

    document.title = title;

    const metaDescTag = document.querySelector('meta[name="description"]');
    if (metaDescTag) {
      metaDescTag.setAttribute('content', description);
    }

    const ogTitleTag = document.querySelector('meta[property="og:title"]');
    if (ogTitleTag) {
      ogTitleTag.setAttribute('content', title);
    }

    const ogDescTag = document.querySelector('meta[property="og:description"]');
    if (ogDescTag) {
      ogDescTag.setAttribute('content', description);
    }
  }, [currentTab]);

  const [cart, setCart] = React.useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = React.useState<boolean>(false);
  const [isCartDrawerMounted, setIsCartDrawerMounted] = React.useState<boolean>(false);
  const [isCartDrawerAnimatingIn, setIsCartDrawerAnimatingIn] = React.useState<boolean>(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = React.useState<boolean>(false);

  // Drive the cart drawer's enter/exit CSS transition without the motion library
  React.useEffect(() => {
    if (isCartOpen) {
      setIsCartDrawerMounted(true); // eslint-disable-line react-hooks/set-state-in-effect
      const raf = requestAnimationFrame(() => requestAnimationFrame(() => setIsCartDrawerAnimatingIn(true)));
      return () => cancelAnimationFrame(raf);
    } else {
      setIsCartDrawerAnimatingIn(false); // eslint-disable-line react-hooks/set-state-in-effect
      const timeout = setTimeout(() => setIsCartDrawerMounted(false), 250);
      return () => clearTimeout(timeout);
    }
  }, [isCartOpen]);

  // Hydrate cart from localStorage on mount
  React.useEffect(() => {
    const savedCart = localStorage.getItem('clay_oven_active_cart');
    if (savedCart) {
      try {
        setCart(JSON.parse(savedCart)); // eslint-disable-line react-hooks/set-state-in-effect
      } catch (err) {
        console.error('Failed to parse active cart', err);
      }
    }
  }, []);

  const saveCartToStorage = (updatedCart: CartItem[]) => {
    localStorage.setItem('clay_oven_active_cart', JSON.stringify(updatedCart));
  };

  // Stateful shopping cart actions
  const addToCart = (
    item: MenuItem,
    size?: { name: string; price: number },
    notes?: string,
    modifiers?: SelectedModifier[],
    quantity: number = 1
  ) => {
    setCart((prevCart) => {
      // Formulate unique cart item ID depending on chosen size, modifiers, and custom instructions
      const modKey = modifiers && modifiers.length > 0
        ? modifiers.map(m => `${m.groupId}:${m.optionId}x${m.quantity || 1}`).sort().join('|')
        : 'none';
      const optionId = `${item.id}-${size ? size.name : 'std'}-${modKey}-${notes ? notes.trim() : 'none'}`;
      const existingIndex = prevCart.findIndex((c) => c.id === optionId);

      let newCart;
      if (existingIndex > -1) {
        newCart = prevCart.map((c, idx) =>
          idx === existingIndex ? { ...c, quantity: c.quantity + quantity } : c
        );
      } else {
        newCart = [
          ...prevCart,
          {
            id: optionId,
            menuItem: item,
            selectedSize: size,
            selectedModifiers: modifiers,
            quantity: quantity,
            notes: notes?.trim() || undefined
          }
        ];
      }
      saveCartToStorage(newCart);
      return newCart;
    });
  };

  const removeFromCart = (cartItemId: string) => {
    setCart((prevCart) => {
      const newCart = prevCart.filter((c) => c.id !== cartItemId);
      saveCartToStorage(newCart);
      return newCart;
    });
  };

  const updateQuantity = (cartItemId: string, delta: number) => {
    setCart((prevCart) => {
      const newCart = prevCart.map((c) => {
        if (c.id === cartItemId) {
          const freshQty = c.quantity + delta;
          return { ...c, quantity: freshQty < 1 ? 1 : freshQty };
        }
        return c;
      });
      saveCartToStorage(newCart);
      return newCart;
    });
  };

  const totalCartCount = cart.reduce((acc, curr) => acc + curr.quantity, 0);

  const subtotal = cart.reduce((acc, curr) => {
    const baseItemPrice = curr.selectedSize ? curr.selectedSize.price : curr.menuItem.price;
    const modifierExtra = curr.selectedModifiers
      ? curr.selectedModifiers.reduce((mAcc, m) => mAcc + (m.price || 0) * (m.quantity || 1), 0)
      : 0;
    return acc + (baseItemPrice + modifierExtra) * curr.quantity;
  }, 0);

  const takeawayCharges = parseFloat(localStorage.getItem('clay_oven_takeaway_charges') || '0.95');

  // Clear entire cart helper
  const clearCart = () => {
    setCart([]);
    localStorage.removeItem('clay_oven_active_cart');
  };

  return (
    <div className="min-h-screen bg-brand-beige flex flex-col justify-between overflow-x-hidden relative selection:bg-brand-dark selection:text-white">
      
      {/* Accessibility: Skip to main content link */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-[9999] focus:bg-brand-dark focus:text-white focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:outline-none"
      >
        Skip to main content
      </a>
      
      {/* Top Navigation */}
      <Navbar
        currentTab={currentTab}
        setCurrentTab={(tab) => {
          setCurrentTab(tab);
          // Scroll smoothly to top on tab modification
          window.scrollTo({ top: 0, behavior: 'instant' });
        }}
        cartCount={totalCartCount}
        openCartDrawer={() => setIsCartOpen(true)}
        onOpenAuthModal={() => setIsAuthModalOpen(true)}
        businessName={businessInfo.business_name}
      />

      {/* Main Responsive Canvas */}
      <main id="main-content" className="flex-grow pt-0 font-sans">
        <div key={currentTab} className="w-full animate-fade-in">
          <React.Suspense fallback={<BrandLoader />}>
            {currentTab === 'home' && <HomeView setCurrentTab={setCurrentTab} businessInfo={businessInfo} storeSettings={storeSettings} />}
            {currentTab === 'menu' && <MenuView storeSettings={storeSettings} />}
            {currentTab === 'takeaway' && (
              <OrderView
                cart={cart}
                setCart={setCart}
                addToCart={addToCart}
                removeFromCart={removeFromCart}
                updateQuantity={updateQuantity}
                businessInfo={businessInfo}
                storeSettings={storeSettings}
              />
            )}
            {currentTab === 'booking' && <BookingView businessInfo={businessInfo} storeSettings={storeSettings} />}
            {currentTab === 'history' && <HistoryView />}
            {currentTab === 'profile' && <ProfileView />}
            {currentTab === 'admin' && <AdminDashboard />}
          </React.Suspense>
        </div>
      </main>

      {/* Slide-out Shopping Tray Drawer Overlay */}
      {isCartDrawerMounted && (
          <div className="fixed inset-0 z-50 flex justify-end" id="cart-drawer-overlay">

            {/* Dark transparent Backdrop overlay */}
            <div
              onClick={() => setIsCartOpen(false)}
              className={`absolute inset-0 bg-brand-dark transition-opacity duration-[250ms] ease-out ${isCartDrawerAnimatingIn ? 'opacity-50' : 'opacity-0'}`}
            />

            {/* Right Drawer Panel (Delivery-app standard 16px radius, 16px padding, dvh height) */}
            <div
              className={`relative w-full max-w-md h-dvh bg-brand-beige border-l border-brand-dark/[0.08] flex flex-col justify-between rounded-l-2xl shadow-2xl p-4 sm:p-6 transition-transform duration-[250ms] ease-out ${isCartDrawerAnimatingIn ? 'translate-x-0' : 'translate-x-full'}`}
            >
              <div className="flex-1 flex flex-col min-h-0">
                
                {/* Header title */}
                <div className="flex items-center justify-between border-b border-brand-dark/[0.08] pb-3.5 mb-4">
                  <h3 className="text-lg font-bold text-brand-dark flex items-center gap-2">
                    <span className="w-8 h-8 rounded-xl bg-brand-accent/10 text-brand-accent flex items-center justify-center">
                      <CookingPot className="w-4 h-4" />
                    </span>
                    <span>Your Basket</span>
                  </h3>
                  <button
                    type="button"
                    onClick={() => setIsCartOpen(false)}
                    className="p-2 border border-brand-dark/[0.08] bg-white hover:bg-brand-dark hover:text-white transition-colors rounded-full min-h-[36px] min-w-[36px] flex items-center justify-center"
                    aria-label="Close basket drawer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Basket List */}
                {cart.length === 0 ? (
                  <div className="text-center py-16 text-brand-muted space-y-3 my-auto">
                    <div className="w-14 h-14 rounded-2xl bg-white border border-brand-dark/[0.06] flex items-center justify-center mx-auto shadow-xs">
                      <CookingPot className="w-7 h-7 stroke-[1.5] text-brand-muted/70" />
                    </div>
                    <p className="text-base font-semibold text-brand-dark">Your basket is empty</p>
                    <p className="text-xs text-brand-muted">Add dishes from the menu to get started.</p>
                    <button
                      type="button"
                      onClick={() => {
                        setIsCartOpen(false);
                        setCurrentTab('takeaway');
                      }}
                      className="inline-flex items-center justify-center bg-brand-accent hover:bg-brand-dark text-white text-xs font-bold uppercase tracking-wider px-5 py-2.5 rounded-full transition-colors min-h-[44px]"
                    >
                      Browse Menu
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3 overflow-y-auto pr-1 flex-1">
                    {cart.map((cartItem) => {
                      const basePrice = cartItem.selectedSize ? cartItem.selectedSize.price : cartItem.menuItem.price;
                      const modExtra = cartItem.selectedModifiers
                        ? cartItem.selectedModifiers.reduce((acc, m) => acc + (m.price || 0) * (m.quantity || 1), 0)
                        : 0;
                      const itemTotal = (basePrice + modExtra) * cartItem.quantity;
                      return (
                        <div key={cartItem.id} className="bg-white rounded-2xl p-3.5 border border-brand-dark/[0.08] shadow-[0_2px_8px_rgba(44,38,33,0.03)] space-y-2.5">
                          <div className="flex justify-between items-start gap-3">
                            <div className="min-w-0">
                              <h4 className="text-sm font-bold text-brand-dark leading-snug">
                                {cartItem.menuItem.name}
                              </h4>
                              {cartItem.selectedSize && (
                                <span className="text-[11px] font-medium bg-brand-dark/[0.05] px-2 py-0.5 rounded-md text-brand-dark mt-1 inline-block">
                                  Size: {cartItem.selectedSize.name}
                                </span>
                              )}
                              {cartItem.selectedModifiers && cartItem.selectedModifiers.length > 0 && (
                                <div className="space-y-0.5 mt-1">
                                  {cartItem.selectedModifiers.map((m, mIdx) => {
                                    const qty = m.quantity || 1;
                                    const totalModPrice = (m.price || 0) * qty;
                                    return (
                                      <span key={mIdx} className="block text-[11px] text-brand-muted leading-snug">
                                        + {qty > 1 ? `${qty}x ` : ''}{m.optionName} {m.price > 0 ? `(+€${totalModPrice.toFixed(2)})` : '(Free)'}
                                      </span>
                                    );
                                  })}
                                </div>
                              )}
                              {cartItem.notes && (
                                <span className="block text-xs text-brand-accent italic break-words mt-1">
                                  &ldquo;{cartItem.notes}&rdquo;
                                </span>
                              )}
                            </div>
                            <span className="text-sm font-bold text-brand-dark tabular-nums shrink-0">
                              &euro;{itemTotal.toFixed(2)}
                            </span>
                          </div>

                          {/* Control actions inside drawer */}
                          <div className="flex items-center justify-between pt-1.5 border-t border-brand-dark/[0.06]">
                            <button
                              type="button"
                              onClick={() => removeFromCart(cartItem.id)}
                              className="text-xs font-semibold text-red-600 hover:text-red-800 flex items-center gap-1 py-1 px-2 rounded-lg hover:bg-red-50 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Remove</span>
                            </button>

                            <div className="flex items-center gap-1 bg-brand-dark/[0.05] p-1 rounded-full">
                              <button
                                type="button"
                                onClick={() => updateQuantity(cartItem.id, -1)}
                                className="w-7 h-7 rounded-full bg-white flex items-center justify-center text-brand-dark hover:bg-brand-dark hover:text-white transition-colors disabled:opacity-40"
                                disabled={cartItem.quantity <= 1}
                                aria-label="Decrease quantity"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <span className="text-xs font-bold text-brand-dark px-2 tabular-nums min-w-[24px] text-center">
                                {cartItem.quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() => updateQuantity(cartItem.id, 1)}
                                className="w-7 h-7 rounded-full bg-white flex items-center justify-center text-brand-dark hover:bg-brand-dark hover:text-white transition-colors"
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
                )}

              </div>

              {/* Subtotal & Action checkout path */}
              {cart.length > 0 && (
                <div className="border-t border-brand-dark/[0.08] pt-4 mt-4 space-y-3 pb-safe">
                  <div className="bg-white rounded-2xl p-3.5 border border-brand-dark/[0.06] text-xs text-brand-muted space-y-1.5">
                    <div className="flex justify-between">
                      <span>Menu Subtotal</span>
                      <span className="text-brand-dark font-semibold tabular-nums">&euro;{subtotal.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Packaging Fee</span>
                      <span className="text-brand-dark font-semibold tabular-nums">&euro;{takeawayCharges.toFixed(2)}</span>
                    </div>
                    <div className="border-t border-brand-dark/[0.08] pt-2 font-bold text-sm flex justify-between text-brand-dark">
                      <span>Estimated Total</span>
                      <span className="tabular-nums">&euro;{(subtotal + takeawayCharges).toFixed(2)}</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2.5">
                    <button
                      type="button"
                      onClick={clearCart}
                      className="col-span-1 border border-red-200 bg-white text-red-600 hover:bg-red-50 py-3 text-xs font-bold uppercase tracking-wider text-center transition-all rounded-full min-h-[46px]"
                    >
                      Clear
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsCartOpen(false);
                        setCurrentTab('takeaway');
                        setTimeout(() => {
                          const checkoutBtn = document.getElementById('start-checkout-btn') || document.getElementById('mobile-sticky-checkout-btn');
                          if (checkoutBtn) checkoutBtn.click();
                        }, 100);
                      }}
                      className="col-span-2 bg-brand-accent text-white hover:bg-brand-dark py-3 text-xs font-bold uppercase tracking-wider text-center transition-all rounded-full shadow-sm min-h-[46px] tabular-nums"
                    >
                      Checkout &bull; &euro;{(subtotal + takeawayCharges).toFixed(2)}
                    </button>
                  </div>
                </div>
              )}

            </div>
          </div>
      )}

      {/* Comprehensive Footer with mobile bottom-bar clearance */}
      <footer className="bg-white border-t border-brand-dark/[0.08] mt-16 px-4 py-10 pb-24 sm:p-12 lg:p-16">
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
          
          {/* Logo & Headline */}
          <div className="md:col-span-4 space-y-3 text-left">
            <span className="font-serif text-lg font-bold tracking-widest text-brand-dark block">
              {businessInfo.business_name}
            </span>
            <p className="text-sm text-brand-muted leading-relaxed font-normal">
              Providing freshly prepared authentic Pakistani cuisine, kebabs, and pizzas meticulously flame-grilled. High-fire clay cooked under familial recipe care.
            </p>
            <div className="font-mono text-xs text-brand-accent font-bold uppercase tracking-wider">
              100% Halal Ingredients &bull; Locally Sourced Meats
            </div>
          </div>

          {/* Quick links map */}
          <div className="md:col-span-3 space-y-3 font-mono text-sm">
            <span className="font-bold text-brand-dark tracking-wider block uppercase text-sm">
              QUICK ROADS
            </span>
            <ul className="space-y-1.5 text-brand-muted uppercase">
              <li>
                <button type="button" onClick={() => setCurrentTab('home')} className="hover:text-brand-dark transition-colors">
                  The Restaurant
                </button>
              </li>
              <li>
                <button type="button" onClick={() => setCurrentTab('menu')} className="hover:text-brand-dark transition-colors">
                  Our Menu Booklet
                </button>
              </li>
              <li>
                <button type="button" onClick={() => setCurrentTab('takeaway')} className="hover:text-brand-dark transition-colors">
                  Collection Takeaway
                </button>
              </li>
              <li>
                <button type="button" onClick={() => setCurrentTab('booking')} className="hover:text-brand-dark transition-colors">
                  Book Event Layout
                </button>
              </li>
            </ul>
          </div>

          {/* Direct Address */}
          <div className="md:col-span-3 space-y-3 text-sm text-left">
            <span className="font-mono font-bold text-brand-dark tracking-wider block uppercase text-sm">
              {businessInfo.business_name}
            </span>
            <a
              href={businessInfo.maps_url}
              target="_blank"
              rel="noopener noreferrer"
              className="block group hover:text-brand-accent transition-colors"
            >
              <p className="text-brand-muted leading-relaxed font-normal group-hover:text-brand-dark transition-colors whitespace-pre-line">
                {businessInfo.address}
              </p>
            </a>
            <div className="flex flex-col text-sm text-brand-muted font-mono space-y-1.5 pt-1">
              <span>Phone: <a href={`tel:${businessInfo.phone.replace(/\s+/g, '')}`} className="hover:text-brand-accent transition-colors">{businessInfo.phone}</a></span>
              <span>Mobile: <a href={`tel:${businessInfo.mobile.replace(/\s+/g, '')}`} className="hover:text-brand-accent transition-colors">{businessInfo.mobile}</a></span>
            </div>
          </div>

        </div>
      </footer>

      {/* Dynamic Floating Messenger Button */}
      {(currentTab === 'home' || currentTab === 'menu') && (
        <a
          href={businessInfo.whatsapp.replace(/\s+/g, '').startsWith('0') ? `https://wa.me/353${businessInfo.whatsapp.replace(/\s+/g, '').substring(1)}` : `https://wa.me/${businessInfo.whatsapp.replace(/\s+/g, '')}`}
          target="_blank"
          rel="noopener noreferrer"
          className="fixed bottom-20 lg:bottom-6 right-4 lg:right-6 z-40 bg-[#25D366] hover:bg-[#20ba5a] text-white p-3.5 rounded-full shadow-lg hover:scale-110 active:scale-95 transition-all duration-200 flex items-center justify-center group"
          aria-label="Order on WhatsApp"
        >
          <MessageCircle className="w-6 h-6 text-white" />
          <span className="absolute right-16 bg-brand-dark text-white text-[11px] font-semibold tracking-wide py-1.5 px-3 rounded-full shadow-md opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none whitespace-nowrap">
            Order on WhatsApp
          </span>
        </a>
      )}

      {/* Native-Feel Mobile Bottom App Navigation Bar (hidden on desktop & admin) */}
      {currentTab !== 'admin' && (
        <nav
          aria-label="Mobile primary navigation"
          className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-brand-dark/[0.08] pb-safe shadow-[0_-4px_20px_rgba(44,38,33,0.06)]"
        >
          <div className="grid grid-cols-4 max-w-lg mx-auto px-2 py-1">
            {[
              { id: 'home', label: 'Home', icon: Home },
              { id: 'takeaway', label: 'Order', icon: CookingPot },
              { id: 'booking', label: 'Book', icon: Calendar },
              { id: 'profile', label: 'Account', icon: User },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive =
                currentTab === tab.id ||
                (tab.id === 'profile' && currentTab === 'history') ||
                (tab.id === 'takeaway' && currentTab === 'menu');
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    if (tab.id === 'profile' && !localStorage.getItem('clay_oven_google_user')) {
                      setIsAuthModalOpen(true);
                      return;
                    }
                    setCurrentTab(tab.id);
                    window.scrollTo({ top: 0, behavior: 'instant' });
                  }}
                  className={`flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded-xl min-h-[50px] transition-colors relative ${
                    isActive ? 'text-brand-accent' : 'text-brand-muted hover:text-brand-dark'
                  }`}
                >
                  <div className="relative">
                    <Icon className={`w-5 h-5 ${isActive ? 'stroke-[2.25]' : 'stroke-[1.75]'}`} />
                    {tab.id === 'takeaway' && totalCartCount > 0 && (
                      <span className="absolute -top-1.5 -right-2.5 bg-brand-accent text-white text-[10px] font-bold min-w-[16px] h-4 px-1 rounded-full flex items-center justify-center tabular-nums">
                        {totalCartCount}
                      </span>
                    )}
                  </div>
                  <span className={`text-[11px] leading-tight ${isActive ? 'font-bold' : 'font-medium'}`}>
                    {tab.label}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      )}

      <React.Suspense fallback={null}>
        <AuthModal
          isOpen={isAuthModalOpen}
          onClose={() => setIsAuthModalOpen(false)}
          onLoginSuccess={(user) => {
            localStorage.setItem('clay_oven_google_user', JSON.stringify(user));
            window.dispatchEvent(new Event('profile_updated'));
            setCurrentTab('profile');
          }}
        />
      </React.Suspense>

      <CookieConsent />
    </div>
  );
}
