// Google Tag Manager (GTM) and Google Tag (GA4/gtag) helper for Rare Dreams

declare global {
  interface Window {
    dataLayer?: any[];
    gtag?: (...args: any[]) => void;
    _gtm_initialized?: boolean;
    _ga4_initialized?: boolean;
  }
}

/**
 * Initialize Google Tag Manager (GTM)
 * Injects official GTM script in <head> and iframe in <body>
 */
export function initGoogleTagManager(gtmId: string) {
  if (typeof window === 'undefined' || !gtmId) return;

  const cleanId = gtmId.trim().toUpperCase();
  if (!cleanId.startsWith('GTM-') && !cleanId.startsWith('G-')) {
    console.warn('[GTM] Invalid container ID format:', cleanId);
    return;
  }

  if (window._gtm_initialized) return;

  // Check if GTM is already injected statically (e.g. in index.html)
  if (typeof document !== 'undefined') {
    const existing = document.querySelector('script[src*="googletagmanager.com/gtm.js"]');
    if (existing) {
      window._gtm_initialized = true;
      window.dataLayer = window.dataLayer || [];
      return;
    }
  }

  window._gtm_initialized = true;

  try {
    // 1. Initialize dataLayer array
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({
      'gtm.start': new Date().getTime(),
      event: 'gtm.js',
    });

    // 2. Inject main GTM Script
    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(cleanId)}`;
    script.onerror = () => {
      console.warn('[GTM] Script failed to load.');
    };
    document.head.appendChild(script);

    // 3. Inject noscript fallback iframe into body
    const noscript = document.createElement('noscript');
    const iframe = document.createElement('iframe');
    iframe.src = `https://www.googletagmanager.com/ns.html?id=${encodeURIComponent(cleanId)}`;
    iframe.height = '0';
    iframe.width = '0';
    iframe.style.display = 'none';
    iframe.style.visibility = 'hidden';
    noscript.appendChild(iframe);
    document.body.insertBefore(noscript, document.body.firstChild);

    console.info(`[GTM] Initialized container: ${cleanId}`);
  } catch (err) {
    console.warn('[GTM] Initialization error:', err);
  }
}

/**
 * Initialize Google Analytics 4 (GA4 / gtag.js) directly
 */
export function initGoogleAnalytics4(gaId: string) {
  if (typeof window === 'undefined' || !gaId) return;

  const cleanId = gaId.trim().toUpperCase();
  if (window._ga4_initialized) return;
  window._ga4_initialized = true;

  try {
    window.dataLayer = window.dataLayer || [];
    function gtag(...args: any[]) {
      window.dataLayer?.push(args);
    }
    window.gtag = gtag;

    gtag('js', new Date());
    gtag('config', cleanId, {
      send_page_view: true,
    });

    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(cleanId)}`;
    document.head.appendChild(script);

    console.info(`[GA4] Initialized tag: ${cleanId}`);
  } catch (err) {
    console.warn('[GA4] Initialization error:', err);
  }
}

/**
 * Push arbitrary event to window.dataLayer
 */
export function pushToDataLayer(eventData: Record<string, any>) {
  if (typeof window === 'undefined') return;
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push(eventData);
}

/**
 * Track Page View for GTM
 */
export function trackGTMPageView(pagePath?: string, pageTitle?: string) {
  pushToDataLayer({
    event: 'page_view',
    page_path: pagePath || window.location.pathname,
    page_title: pageTitle || document.title,
    page_location: window.location.href,
  });
}

/**
 * Track Product View (GA4 E-commerce view_item)
 */
export function trackGTMViewItem(product: {
  id: string;
  name: string;
  category?: string;
  price: number;
}) {
  pushToDataLayer({
    event: 'view_item',
    ecommerce: {
      currency: 'BDT',
      value: product.price,
      items: [
        {
          item_id: product.id,
          item_name: product.name,
          item_category: product.category || 'Fashion',
          price: product.price,
          quantity: 1,
        },
      ],
    },
  });
}

/**
 * Track Add to Cart (GA4 E-commerce add_to_cart)
 */
export function trackGTMAddToCart(product: {
  id: string;
  name: string;
  category?: string;
  price: number;
  quantity?: number;
  size?: string;
  color?: string;
}) {
  const qty = product.quantity || 1;
  pushToDataLayer({
    event: 'add_to_cart',
    ecommerce: {
      currency: 'BDT',
      value: product.price * qty,
      items: [
        {
          item_id: product.id,
          item_name: product.name,
          item_category: product.category || 'Fashion',
          item_variant: [product.color, product.size].filter(Boolean).join(' / ') || undefined,
          price: product.price,
          quantity: qty,
        },
      ],
    },
  });
}

/**
 * Track Begin Checkout (GA4 E-commerce begin_checkout)
 */
export function trackGTMBeginCheckout(data: {
  items: Array<{ id: string; name: string; price: number; quantity: number; category?: string }>;
  value: number;
}) {
  pushToDataLayer({
    event: 'begin_checkout',
    ecommerce: {
      currency: 'BDT',
      value: data.value,
      items: data.items.map((item) => ({
        item_id: item.id,
        item_name: item.name,
        item_category: item.category || 'Fashion',
        price: item.price,
        quantity: item.quantity,
      })),
    },
  });
}

/**
 * Track Purchase (GA4 E-commerce purchase)
 */
export function trackGTMPurchase(data: {
  order_id: string;
  value: number;
  shipping?: number;
  items?: Array<{ id: string; name: string; price: number; quantity: number; category?: string }>;
}) {
  pushToDataLayer({
    event: 'purchase',
    ecommerce: {
      transaction_id: data.order_id,
      currency: 'BDT',
      value: data.value,
      shipping: data.shipping || 0,
      items: (data.items || []).map((item) => ({
        item_id: item.id,
        item_name: item.name,
        item_category: item.category || 'Fashion',
        price: item.price,
        quantity: item.quantity,
      })),
    },
  });
}
