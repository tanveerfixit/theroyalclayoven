/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect } from 'react';
import { Menu, X, CookingPot, Calendar, Home, BookOpen, LogOut, User } from 'lucide-react';
import { UserProfile } from '../types';
import { TAB_TO_PATH } from '../utils/seoMeta';

interface NavbarProps {
  currentTab: string;
  setCurrentTab: (tab: string) => void;
  cartCount: number;
  openCartDrawer: () => void;
  onOpenAuthModal: () => void;
  businessName?: string;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentTab,
  setCurrentTab,
  cartCount,
  openCartDrawer,
  onOpenAuthModal,
  businessName = 'THE ROYAL CLAY OVEN'
}) => {
  const [isOpen, setIsOpen] = React.useState(false);
  const [user, setUser] = React.useState<UserProfile | null>(null);
  const [isDropdownOpen, setIsDropdownOpen] = React.useState(false);

  const navRef = React.useRef<HTMLDivElement>(null);

  const loadUser = () => {
    const storedUser = localStorage.getItem('clay_oven_google_user');
    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser));
      } catch (e) {
        console.error('Failed to parse user', e);
      }
    } else {
      setUser(null);
    }
  };

  useEffect(() => {
    loadUser();
    window.addEventListener('profile_updated', loadUser);

    // Auto-close on scroll
    const handleScroll = () => {
      setIsOpen(false);
      setIsDropdownOpen(false);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });

    // Auto-close when clicking outside navbar
    const handleClickOutside = (event: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);

    return () => {
      window.removeEventListener('profile_updated', loadUser);
      window.removeEventListener('scroll', handleScroll);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // Listening to profile_updated handles standard session changes.

  const handleLogout = () => {
    import('@react-oauth/google').then((m) => m.googleLogout()).catch(() => {});
    setUser(null);
    localStorage.removeItem('clay_oven_google_user');
    localStorage.removeItem('clay_oven_user_token');
    localStorage.removeItem('clay_oven_admin_token');
    window.dispatchEvent(new Event('profile_updated'));
    window.dispatchEvent(new Event('admin_session_updated'));
  };

  const handleSpaNavClick = (e: React.MouseEvent<HTMLAnchorElement>, tab: string, after?: () => void) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    setCurrentTab(tab);
    if (after) after();
  };

  const navItems = [
    { id: 'home', href: TAB_TO_PATH.home, label: 'THE RESTAURANT', icon: Home },
    { id: 'menu', href: TAB_TO_PATH.menu, label: 'OUR MENU', icon: BookOpen },
    { id: 'takeaway', href: TAB_TO_PATH.takeaway, label: 'ORDER ONLINE / TAKEAWAY', icon: CookingPot },
    { id: 'booking', href: TAB_TO_PATH.booking, label: 'BOOK A TABLE', icon: Calendar }
  ];

  return (
    <nav ref={navRef} className="sticky top-0 z-50 bg-brand-beige/95 backdrop-blur-md border-b border-brand-dark/[0.08]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between min-h-[56px] sm:min-h-[72px] py-2">
          
          {/* Mobile Left: Hamburger Menu */}
          <div className="flex items-center lg:hidden">
            <button
              type="button"
              id="mobile-nav-toggle"
              onClick={() => setIsOpen(!isOpen)}
              className="p-2.5 text-brand-dark hover:bg-brand-dark/5 transition-all duration-200 rounded-xl inline-flex items-center justify-center -ml-2 min-h-[44px] min-w-[44px]"
              aria-expanded={isOpen}
              aria-label="Toggle navigation menu"
            >
              {isOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
          
          {/* Logo Brand Area (Centered on Mobile, Left on Desktop) */}
          <div className="flex-1 flex justify-center lg:justify-start lg:flex-none">
            <a 
              href={TAB_TO_PATH.home}
              id="nav-logo"
              onClick={(e) => handleSpaNavClick(e, 'home', () => setIsOpen(false))}
              className="flex flex-col text-center lg:text-left focus:outline-none group"
            >
              <span className="font-serif text-base sm:text-xl lg:text-2xl font-bold tracking-wide text-brand-dark group-hover:text-brand-accent transition-colors duration-200 leading-tight">
                {businessName}
              </span>
              <span className="hidden sm:block font-sans text-[11px] tracking-[0.18em] text-brand-muted uppercase mt-0.5 font-medium">
                Pakistani Cuisine &amp; Takeaway
              </span>
            </a>
          </div>
          
          {/* Desktop Navigation (Center) */}
          <div className="hidden lg:flex flex-grow justify-center items-center lg:space-x-1 xl:space-x-2 px-3">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentTab === item.id;
              return (
                <a
                  href={item.href}
                  id={`nav-item-desktop-${item.id}`}
                  key={item.id}
                  onClick={(e) => handleSpaNavClick(e, item.id, () => setIsOpen(false))}
                  className={`flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold tracking-wide transition-colors duration-200 rounded-full whitespace-nowrap min-h-[38px] ${
                    isActive
                      ? 'bg-brand-dark text-white shadow-xs'
                      : 'text-brand-dark/80 hover:text-brand-dark hover:bg-brand-dark/[0.06]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 stroke-[1.8] shrink-0" />
                  <span>{item.label}</span>
                </a>
              );
            })}
          </div>
          
          {/* Right Accoutrements: Auth & Cart */}
          <div className="flex items-center justify-end gap-1">
            
            {/* Unified User Account Profile Console */}
            <div className="flex items-center">
              {user ? (
                <div className="relative">
                  <button
                    onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                    className="relative flex items-center gap-2 focus:outline-none hover:opacity-85 transition-opacity p-1 rounded-full min-h-[44px]"
                    title="User Account"
                    id="profile-dropdown-trigger"
                  >
                    <img
                      src={user.picture}
                      alt={user.name}
                      className="w-8 h-8 rounded-full border border-brand-dark/15 p-0.5 bg-white shadow-[0_2px_8px_rgba(44,38,33,0.06)]"
                      referrerPolicy="no-referrer"
                    />
                    <span className="hidden sm:inline text-xs font-semibold text-brand-dark truncate max-w-[96px]">{user.name}</span>
                  </button>
                  
                  {isDropdownOpen && (
                    <div 
                      className="absolute right-0 mt-2 w-56 bg-white border border-brand-dark/[0.08] shadow-[0_12px_32px_rgba(44,38,33,0.12)] py-1.5 z-50 animate-fade-in rounded-2xl overflow-hidden"
                      id="profile-dropdown-menu"
                    >
                      {/* Header summary details */}
                      <div className="px-4 py-3 border-b border-brand-dark/[0.07]">
                        <p className="text-xs font-bold text-brand-dark truncate">{user.name}</p>
                        <p className="text-[11px] text-brand-muted truncate mt-0.5">{user.email}</p>
                      </div>
                      
                      {/* Dropdown Options */}
                      <div className="p-1.5 space-y-0.5">
                        <a
                          href={TAB_TO_PATH.profile}
                          onClick={(e) => handleSpaNavClick(e, 'profile', () => setIsDropdownOpen(false))}
                          className="w-full flex items-center px-3 py-2.5 text-left text-xs font-semibold text-brand-dark hover:bg-brand-dark/[0.05] transition-colors gap-2 rounded-xl"
                        >
                          <User className="w-4 h-4 text-brand-muted" />
                          <span>My Profile &amp; Orders</span>
                        </a>
                        
                        <button
                          onClick={() => {
                            handleLogout();
                            setIsDropdownOpen(false);
                          }}
                          className="w-full flex items-center px-3 py-2.5 text-left text-xs font-semibold text-red-600 hover:bg-red-50 transition-colors gap-2 rounded-xl"
                        >
                          <LogOut className="w-4 h-4" />
                          <span>Sign Out</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={onOpenAuthModal}
                  className="p-2 text-brand-dark hover:text-brand-accent hover:bg-brand-dark/[0.05] rounded-full transition-colors flex items-center justify-center min-h-[44px] min-w-[44px]"
                  title="Login / Signup"
                  aria-label="Login or Signup"
                >
                  <User className="w-5 h-5 stroke-[1.75]" />
                </button>
              )}
            </div>
            
            {/* Cart Indicator */}
            <button
              type="button"
              id="navbar-cart-trigger"
              onClick={openCartDrawer}
              className="relative p-2 text-brand-dark hover:text-brand-accent hover:bg-brand-dark/[0.05] rounded-full transition-colors duration-200 flex items-center justify-center min-h-[44px] min-w-[44px]"
              aria-label="Toggle Shopping Cart"
            >
              <CookingPot className="w-5 h-5 stroke-[1.75]" />
              {cartCount > 0 && (
                <span className="absolute top-1 right-0.5 bg-brand-accent text-white text-[10px] min-w-[18px] h-[18px] px-1 flex items-center justify-center font-bold rounded-full tabular-nums shadow-xs">
                  {cartCount}
                </span>
              )}
            </button>
            
          </div>
          
        </div>
      </div>
      
      {/* Mobile Drawer */}
      {isOpen && (
        <div id="mobile-menu-drawer" className="lg:hidden bg-white border-b border-brand-dark/10 animate-fade-in absolute w-full left-0 shadow-2xl z-40 max-h-[calc(100dvh-56px)] overflow-y-auto rounded-b-2xl">
          <div className="p-4 space-y-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentTab === item.id;
              return (
                <a
                  href={item.href}
                  id={`nav-item-mobile-${item.id}`}
                  key={item.id}
                  onClick={(e) => handleSpaNavClick(e, item.id, () => setIsOpen(false))}
                  className={`w-full flex items-center px-4 py-3 text-sm font-semibold text-left rounded-xl transition-all min-h-[48px] ${
                    isActive
                      ? 'bg-brand-dark text-white shadow-xs'
                      : 'text-brand-dark hover:bg-brand-dark/[0.05]'
                  }`}
                >
                  <Icon className="w-4 h-4 mr-3 stroke-[2]" />
                  {item.label}
                </a>
              );
            })}
            
            {/* Mobile Drawer Auth Panel */}
            <div className="pt-3 mt-2 border-t border-brand-dark/[0.08]">
              {user ? (
                <div className="flex flex-col space-y-3">
                  <div className="flex items-center space-x-3 px-1">
                    <img 
                      src={user.picture} 
                      alt={user.name} 
                      className="w-10 h-10 rounded-full border border-brand-dark/10 p-0.5 bg-white" 
                      referrerPolicy="no-referrer" 
                    />
                    <div className="truncate">
                      <p className="text-sm font-bold text-brand-dark truncate">{user.name}</p>
                      <p className="text-xs text-brand-muted truncate">{user.email}</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <a
                      href={TAB_TO_PATH.profile}
                      onClick={(e) => handleSpaNavClick(e, 'profile', () => setIsOpen(false))}
                      className="flex items-center justify-center px-3 py-2.5 text-xs font-semibold text-brand-dark border border-brand-dark/15 hover:bg-brand-dark hover:text-white transition-colors gap-1.5 rounded-full min-h-[44px]"
                    >
                      <User className="w-3.5 h-3.5" />
                      <span>Profile</span>
                    </a>
                    <button
                      onClick={() => {
                        handleLogout();
                        setIsOpen(false);
                      }}
                      className="flex items-center justify-center px-3 py-2.5 text-xs font-semibold text-red-600 border border-red-200 hover:bg-red-50 transition-colors gap-1.5 rounded-full min-h-[44px]"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setIsOpen(false);
                    onOpenAuthModal();
                  }}
                  className="w-full bg-brand-dark text-white hover:bg-brand-accent py-3 text-sm font-bold text-center transition-colors rounded-full min-h-[48px]"
                >
                  Login / Sign Up
                </button>
              )}
            </div>

          </div>
        </div>
      )}
    </nav>
  );
};
