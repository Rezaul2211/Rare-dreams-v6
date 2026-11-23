import { supabase } from './supabase';
import type { StoreConfig } from '../types';
import type { CategoryItem } from '../store/useCategoryStore';
import type { BannerSlide } from '../pages/admin/AdminSettings';
import { safeLocalStorageGetItem, safeLocalStorageSetItem } from './safeStorage';

export interface PreloadedSiteData {
  banners: BannerSlide[] | null;
  categories: CategoryItem[] | null;
  storeConfig: Partial<StoreConfig> | null;
  resolved: boolean;
}

declare global {
  interface Window {
    __PRELOADED_SITE_DATA__?: PreloadedSiteData;
    __SITE_BOOTSTRAP_PROMISE__?: Promise<PreloadedSiteData>;
  }
}

const KNOWN_LEGACY_FALLBACK_IDS = [
  'photo-1516257984-b1b4d707412e',
  'photo-1490481651871-ab68de25d43d',
  'photo-1584917865442-de89df76afd3',
  'photo-1507679799987-c73779587ccf',
  'photo-1534528741775-53994a69daeb',
  'photo-1519457431-44ccd64a579b',
  'photo-1548036328-c9fa89d128fa',
  'photo-1549298916-b41d501d3772',
  'photo-1617137984095-74e4e5e3613f',
  'photo-1622290291468-a28f7a7dc6a8',
  'photo-1556906781-9a412961c28c',
  'photo-1441986300917-64674bd600d8',
];

export function sanitizeLegacyFallbackUrl(url?: string): string {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (KNOWN_LEGACY_FALLBACK_IDS.some((id) => trimmed.includes(id))) {
    return '';
  }
  return trimmed;
}

export function sanitizeBanners(list: BannerSlide[]): BannerSlide[] {
  return list.map((b) => ({
    ...b,
    image: sanitizeLegacyFallbackUrl(b.image),
  }));
}

export function sanitizeCategories(list: CategoryItem[]): CategoryItem[] {
  return list.map((c) => ({
    ...c,
    image: sanitizeLegacyFallbackUrl(c.image),
    bannerImage: sanitizeLegacyFallbackUrl(c.bannerImage),
  }));
}

const preloadedUrlSet = new Set<string>();

export function preloadImageUrls(urls: (string | undefined)[]) {
  if (typeof document === 'undefined') return;
  urls.forEach((rawUrl) => {
    const url = rawUrl?.trim();
    if (!url || preloadedUrlSet.has(url)) return;
    preloadedUrlSet.add(url);
    try {
      const link = document.createElement('link');
      link.rel = 'preload';
      link.as = 'image';
      link.href = url;
      link.setAttribute('fetchpriority', 'high');
      document.head.appendChild(link);
    } catch {
      // Ignore DOM append errors
    }
  });
}

export function getPreloadedBanners(): BannerSlide[] | null {
  if (typeof window !== 'undefined' && window.__PRELOADED_SITE_DATA__?.banners?.length) {
    return sanitizeBanners(window.__PRELOADED_SITE_DATA__.banners);
  }
  try {
    const cached = safeLocalStorageGetItem('rare_dreams_hero_slides');
    if (cached) {
      const parsed = JSON.parse(cached);
      if (Array.isArray(parsed) && parsed.length > 0) {
        const cleaned = sanitizeBanners(parsed).filter((b) => Boolean(b.image));
        if (cleaned.length > 0) return cleaned;
      }
    }
  } catch {
    // ignore
  }
  return null;
}

export function getPreloadedCategories(): CategoryItem[] | null {
  if (typeof window !== 'undefined' && window.__PRELOADED_SITE_DATA__?.categories?.length) {
    return sanitizeCategories(window.__PRELOADED_SITE_DATA__.categories);
  }
  try {
    const cached = safeLocalStorageGetItem('rare_dreams_categories');
    if (cached) {
      const parsed = JSON.parse(cached);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return sanitizeCategories(parsed);
      }
    }
  } catch {
    // ignore
  }
  return null;
}

export function getPreloadedStoreConfig(): Partial<StoreConfig> | null {
  if (typeof window !== 'undefined' && window.__PRELOADED_SITE_DATA__?.storeConfig) {
    return window.__PRELOADED_SITE_DATA__.storeConfig;
  }
  return null;
}

export function updateBootstrapCache(partial: Partial<PreloadedSiteData>) {
  if (typeof window === 'undefined') return;
  window.__PRELOADED_SITE_DATA__ = {
    banners: partial.banners !== undefined ? partial.banners : (window.__PRELOADED_SITE_DATA__?.banners ?? null),
    categories: partial.categories !== undefined ? partial.categories : (window.__PRELOADED_SITE_DATA__?.categories ?? null),
    storeConfig: partial.storeConfig !== undefined ? partial.storeConfig : (window.__PRELOADED_SITE_DATA__?.storeConfig ?? null),
    resolved: true,
  };
}

let inFlightBootstrap: Promise<PreloadedSiteData> | null = null;

export async function waitForSiteBootstrap(): Promise<PreloadedSiteData> {
  if (typeof window !== 'undefined') {
    if (window.__PRELOADED_SITE_DATA__?.resolved) {
      return window.__PRELOADED_SITE_DATA__;
    }
    if (window.__SITE_BOOTSTRAP_PROMISE__) {
      return window.__SITE_BOOTSTRAP_PROMISE__;
    }
  }

  if (inFlightBootstrap) return inFlightBootstrap;

  inFlightBootstrap = (async () => {
    const result: PreloadedSiteData = {
      banners: null,
      categories: null,
      storeConfig: null,
      resolved: true,
    };

    try {
      const { data, error } = await supabase
        .from('site_settings')
        .select('key, data')
        .in('key', ['homepage_banners', 'categories', 'store_config']);

      if (!error && Array.isArray(data)) {
        for (const row of data) {
          if (row.key === 'homepage_banners' && Array.isArray(row.data?.list) && row.data.list.length > 0) {
            result.banners = sanitizeBanners(row.data.list);
            safeLocalStorageSetItem('rare_dreams_hero_slides', JSON.stringify(result.banners));
          } else if (row.key === 'categories' && Array.isArray(row.data?.list) && row.data.list.length > 0) {
            result.categories = sanitizeCategories(row.data.list);
            safeLocalStorageSetItem('rare_dreams_categories', JSON.stringify(result.categories));
          } else if (row.key === 'store_config' && row.data && typeof row.data === 'object') {
            result.storeConfig = row.data;
            safeLocalStorageSetItem('rare_dreams_cached_store_config', JSON.stringify(row.data));
          }
        }
      }
    } catch {
      // Fallback handled by callers if needed
    }

    if (typeof window !== 'undefined') {
      window.__PRELOADED_SITE_DATA__ = result;
    }

    // Preload hero & top category images immediately
    const urlsToPreload: (string | undefined)[] = [];
    if (result.banners?.[0]?.image) urlsToPreload.push(result.banners[0].image);
    if (result.categories) {
      result.categories.slice(0, 4).forEach((c) => urlsToPreload.push(c.image));
    }
    preloadImageUrls(urlsToPreload);

    return result;
  })();

  if (typeof window !== 'undefined') {
    window.__SITE_BOOTSTRAP_PROMISE__ = inFlightBootstrap;
  }

  return inFlightBootstrap;
}
