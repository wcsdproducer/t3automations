'use client';

import { useEffect } from 'react';

declare global {
  interface Window {
    gtag?: (...args: any[]) => void;
  }
}

export function trackLeadConversion(source: string = 'landing-page') {
  if (typeof window !== 'undefined' && typeof window.gtag === 'function') {
    window.gtag('event', 'generate_lead', {
      event_category: 'conversion',
      event_label: source,
      page_path: window.location.pathname,
    });
  }
}

/**
 * Automatically tracks all `tel:` phone clicks across every custom-domain page
 * (homepage, service pages, brand pages, blog posts) in GA4.
 */
export function ConversionTracker() {
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      const anchor = target?.closest?.('a[href^="tel:"]') as HTMLAnchorElement | null;
      if (anchor && typeof window.gtag === 'function') {
        window.gtag('event', 'phone_click', {
          event_category: 'conversion',
          event_label: anchor.getAttribute('href') || 'tel',
          page_path: window.location.pathname,
        });
      }
    };

    document.addEventListener('click', handleClick);
    return () => document.removeEventListener('click', handleClick);
  }, []);

  return null;
}
