// Meta (Facebook) Pixel & Google Tag Manager Helper Module for Rare Dreams
import { 
  trackGTMPageView, 
  trackGTMViewItem, 
  trackGTMAddToCart, 
  trackGTMBeginCheckout, 
  trackGTMPurchase 
} from './gtm';

export const PIXEL_ID = '1502286171625978';

declare global {
  interface Window {
    fbq?: any;
    _fbq?: any;
  }
}

// Track standard PageView (Meta + GTM)
export const trackPageView = () => {
  if (typeof window !== 'undefined') {
    // 1. Meta Pixel
    if (window.fbq) {
      try {
        window.fbq('track', 'PageView');
      } catch (e) {
        console.warn('Pixel PageView tracking error:', e);
      }
    }
    // 2. Google Tag Manager / GA4 DataLayer
    try {
      trackGTMPageView();
    } catch (e) {
      console.warn('GTM PageView error:', e);
    }
  }
};

// Track ViewContent for Products & Categories (Meta + GTM view_item)
export const trackViewContent = (data: {
  content_name: string;
  content_category?: string;
  content_ids?: string[];
  value?: number;
  currency?: string;
}) => {
  if (typeof window !== 'undefined') {
    // 1. Meta Pixel
    if (window.fbq) {
      try {
        window.fbq('track', 'ViewContent', {
          content_name: data.content_name,
          content_category: data.content_category || 'Apparel',
          content_ids: data.content_ids || [],
          content_type: 'product',
          value: data.value || 0,
          currency: data.currency || 'BDT',
        });
      } catch (e) {
        console.warn('Pixel ViewContent tracking error:', e);
      }
    }
    // 2. Google Tag Manager / GA4 DataLayer
    try {
      trackGTMViewItem({
        id: data.content_ids?.[0] || 'RD-ITEM',
        name: data.content_name,
        category: data.content_category,
        price: data.value || 0,
      });
    } catch (e) {
      console.warn('GTM ViewItem error:', e);
    }
  }
};

// Track AddToCart (Meta + GTM add_to_cart)
export const trackAddToCart = (data: {
  content_name: string;
  content_ids: string[];
  value: number;
  currency?: string;
}) => {
  if (typeof window !== 'undefined') {
    // 1. Meta Pixel
    if (window.fbq) {
      try {
        window.fbq('track', 'AddToCart', {
          content_name: data.content_name,
          content_ids: data.content_ids,
          content_type: 'product',
          value: data.value,
          currency: data.currency || 'BDT',
        });
      } catch (e) {
        console.warn('Pixel AddToCart tracking error:', e);
      }
    }
    // 2. Google Tag Manager / GA4 DataLayer
    try {
      trackGTMAddToCart({
        id: data.content_ids[0] || 'RD-ITEM',
        name: data.content_name,
        price: data.value,
        quantity: 1,
      });
    } catch (e) {
      console.warn('GTM AddToCart error:', e);
    }
  }
};

// Track InitiateCheckout (Meta + GTM begin_checkout)
export const trackInitiateCheckout = (data: {
  num_items: number;
  value: number;
  currency?: string;
  items?: Array<{ id: string; name: string; price: number; quantity: number; category?: string }>;
}) => {
  if (typeof window !== 'undefined') {
    // 1. Meta Pixel
    if (window.fbq) {
      try {
        window.fbq('track', 'InitiateCheckout', {
          num_items: data.num_items,
          value: data.value,
          currency: data.currency || 'BDT',
        });
      } catch (e) {
        console.warn('Pixel InitiateCheckout tracking error:', e);
      }
    }
    // 2. Google Tag Manager / GA4 DataLayer
    try {
      trackGTMBeginCheckout({
        items: data.items || [{ id: 'checkout-cart', name: 'Order Items', price: data.value, quantity: data.num_items }],
        value: data.value,
      });
    } catch (e) {
      console.warn('GTM BeginCheckout error:', e);
    }
  }
};

// Track Purchase (Meta + GTM purchase)
export const trackPurchase = (data: {
  order_id: string;
  value: number;
  currency?: string;
  num_items?: number;
  shipping?: number;
  items?: Array<{ id: string; name: string; price: number; quantity: number; category?: string }>;
}) => {
  if (typeof window !== 'undefined') {
    // 1. Meta Pixel
    if (window.fbq) {
      try {
        window.fbq('track', 'Purchase', {
          order_id: data.order_id,
          value: data.value,
          currency: data.currency || 'BDT',
          num_items: data.num_items || 1,
        });
      } catch (e) {
        console.warn('Pixel Purchase tracking error:', e);
      }
    }
    // 2. Google Tag Manager / GA4 DataLayer
    try {
      trackGTMPurchase({
        order_id: data.order_id,
        value: data.value,
        shipping: data.shipping || 0,
        items: data.items,
      });
    } catch (e) {
      console.warn('GTM Purchase error:', e);
    }
  }
};
