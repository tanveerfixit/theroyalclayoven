import React from 'react';
import { TAB_TO_PATH } from '../utils/seoMeta';

interface NotFoundViewProps {
  setCurrentTab: (tab: string) => void;
}

export const NotFoundView: React.FC<NotFoundViewProps> = ({ setCurrentTab }) => {
  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, tab: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    setCurrentTab(tab);
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-20 text-center space-y-5 animate-fade-in" id="not-found-view">
      <span className="font-mono text-xs tracking-widest text-brand-accent uppercase font-bold block">
        404 &bull; Page Not Found
      </span>
      <h1 className="font-serif text-3xl sm:text-4xl font-bold text-brand-dark">
        We couldn&rsquo;t find that page.
      </h1>
      <p className="text-sm text-brand-muted leading-relaxed">
        The link may be outdated or mistyped. Explore our 100% Halal Pakistani menu, order takeaway online, or reserve a table in Shannon, Co. Clare.
      </p>
      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
        <a
          href={TAB_TO_PATH.home}
          onClick={(e) => handleLinkClick(e, 'home')}
          className="bg-brand-dark hover:bg-brand-accent text-white text-xs font-bold uppercase tracking-wider px-6 py-3 rounded-full transition-colors"
        >
          Go to Homepage
        </a>
        <a
          href={TAB_TO_PATH.menu}
          onClick={(e) => handleLinkClick(e, 'menu')}
          className="bg-brand-accent hover:bg-brand-dark text-white text-xs font-bold uppercase tracking-wider px-6 py-3 rounded-full transition-colors"
        >
          View Menu
        </a>
        <a
          href={TAB_TO_PATH.takeaway}
          onClick={(e) => handleLinkClick(e, 'takeaway')}
          className="bg-white border border-brand-dark/15 hover:border-brand-dark text-brand-dark text-xs font-bold uppercase tracking-wider px-6 py-3 rounded-full transition-colors"
        >
          Order Online
        </a>
        <a
          href={TAB_TO_PATH.booking}
          onClick={(e) => handleLinkClick(e, 'booking')}
          className="bg-white border border-brand-dark/15 hover:border-brand-dark text-brand-dark text-xs font-bold uppercase tracking-wider px-6 py-3 rounded-full transition-colors"
        >
          Book a Table
        </a>
      </div>
    </div>
  );
};
