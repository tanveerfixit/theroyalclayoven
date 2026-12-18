import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

declare global {
  interface Window {
    dataLayer: any[];
    gtag: (...args: any[]) => void;
  }
}

// Initialize dataLayer and Consent Mode v2 synchronously, then defer loading external gtag.js until idle/interaction
if (typeof window !== 'undefined') {
  window.dataLayer = window.dataLayer || [];
  window.gtag = function (...args: any[]) {
    window.dataLayer.push(args);
  };
  window.gtag('js', new Date());

  let hasConsent = { analytics: false, marketing: false };
  try {
    const saved = localStorage.getItem('clay_oven_cookie_consent');
    if (saved) {
      hasConsent = JSON.parse(saved);
    }
  } catch (err) {
    console.error('Failed to read cookie consent from storage:', err);
  }

  window.gtag('consent', 'default', {
    ad_storage: hasConsent.marketing ? 'granted' : 'denied',
    ad_user_data: hasConsent.marketing ? 'granted' : 'denied',
    ad_personalization: hasConsent.marketing ? 'granted' : 'denied',
    analytics_storage: hasConsent.analytics ? 'granted' : 'denied',
    wait_for_update: 500,
  });

  window.gtag('config', 'G-DDQKPQ4NSE');

  let gtagScriptInjected = false;
  const loadGtagScript = () => {
    if (gtagScriptInjected) return;
    gtagScriptInjected = true;
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=G-DDQKPQ4NSE';
    document.head.appendChild(script);
  };

  if (hasConsent.analytics || hasConsent.marketing) {
    const scheduleGtagLoad = () => {
      setTimeout(loadGtagScript, 1500);
    };
    if (document.readyState === 'complete') {
      scheduleGtagLoad();
    } else {
      window.addEventListener('load', scheduleGtagLoad, { once: true });
    }
  }

  window.addEventListener('clay_oven_consent_granted', loadGtagScript, { once: true });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
