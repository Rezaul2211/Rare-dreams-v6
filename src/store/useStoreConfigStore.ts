import { create } from 'zustand';
import { StoreConfig } from '../types';
import { getAuthHeaders } from '../lib/supabase';
import { safeLocalStorageGetItem, safeLocalStorageSetItem } from '../lib/safeStorage';
import { getSupabaseSetting, setSupabaseSetting } from '../lib/supabaseDb';
import { getPreloadedStoreConfig, sanitizeLegacyFallbackUrl, waitForSiteBootstrap } from '../lib/siteBootstrap';

export const DEFAULT_STORE_CONFIG: StoreConfig = {
  logoUrl: '/brand_logos/rare_dreams_horizontal_transparent.png',
  facebookUrl: 'https://facebook.com/raredreamsbd',
  instagramUrl: 'https://instagram.com/raredreamsbd',
  whatsappNumber: '+8801712345678',
  youtubeUrl: 'https://youtube.com/@raredreamsbd',
  tiktokUrl: 'https://tiktok.com/@raredreamsbd',
  helplineNumber: '+880 1712-345678',
  supportEmail: 'support@raredreams.com.bd',
  tradeLicenseNo: 'TRAD/DNCC/012984/2026',
  tinNo: '849201948123',
  dbidNo: 'DBID-2026-884129',
  address: 'Level 4, Block B, Jamuna Future Park, Dhaka, Bangladesh',
  bkashNumber: '01712345678',
  nagadNumber: '01812345678',
  rocketNumber: '01912345678',
  steadfastApiKey: '',
  steadfastSecretKey: '',
  steadfastBaseUrl: 'https://portal.steadfast.com.bd/api/v1',
  steadfastEnabled: true,
  metaTitle: 'Rare Dreams | Exclusive Luxury Kids & Family Fashion Bangladesh',
  metaDescription: 'Shop premium, designer kids wear, boys panjabi, girls lehenga, baby essentials & footwear at Rare Dreams Bangladesh. 100% genuine fabrics, fast cash on delivery nationwide.',
  metaKeywords: 'Rare Dreams, kids apparel, boys panjabi, girls lehenga, baby clothes Bangladesh, footwear Dhaka, luxury kids fashion, online shopping BD, cash on delivery',
  googleSiteVerification: '',
  canonicalDomain: 'https://raredreams.com.bd',
  ogImage: '/brand_logos/rare_dreams_icon.png',
  facebookPixelId: '1502286171625978',
  facebookPageId: '',
  googleAnalyticsId: '',
  googleTagManagerId: 'GTM-N77DXKTV',
};

interface StoreConfigState {
  config: StoreConfig;
  loading: boolean;
  fetchConfig: () => void;
  updateConfig: (newConfig: Partial<StoreConfig>) => Promise<void>;
}

const STORAGE_KEY = 'rare_dreams_cached_store_config';
const LOGO_KEY = 'rare_dreams_custom_logo';

const getInitialConfig = (): StoreConfig => {
  let baseConfig = { ...DEFAULT_STORE_CONFIG };
  try {
    const cached = safeLocalStorageGetItem(STORAGE_KEY);
    if (cached) {
      const parsed = JSON.parse(cached);
      baseConfig = { ...baseConfig, ...parsed };
    }
  } catch (e) {
    console.warn("Could not read cached store config from storage", e);
  }

  const preloaded = getPreloadedStoreConfig();
  if (preloaded) {
    baseConfig = { ...baseConfig, ...preloaded };
  }

  if (baseConfig.ogImage) {
    baseConfig.ogImage = sanitizeLegacyFallbackUrl(baseConfig.ogImage) || '/brand_logos/rare_dreams_icon.png';
  }

  // Check dedicated fast logo storage
  try {
    const customLogo = safeLocalStorageGetItem(LOGO_KEY);
    if (customLogo && customLogo.trim().length > 0) {
      baseConfig.logoUrl = customLogo.trim();
    }
  } catch (e) {}

  return baseConfig;
};

export const useStoreConfigStore = create<StoreConfigState>((set, get) => ({
  config: getInitialConfig(),
  loading: false,

  fetchConfig: () => {
    // 1. Sync with zero-quota server storage first
    try {
      fetch('/api/site-settings')
        .then((res) => res.json())
        .then((data) => {
          if (data?.success) {
            const currentConfig = get().config;
            const serverLogo = data.logoUrl;
            const serverSettings = data.settings;

            const merged = { ...currentConfig, ...(serverSettings || {}) };

            if (serverLogo && serverLogo.trim().length > 0) {
              merged.logoUrl = serverLogo.trim();
              safeLocalStorageSetItem(LOGO_KEY, serverLogo.trim());
            }

            set({ config: merged, loading: false });
            safeLocalStorageSetItem(STORAGE_KEY, JSON.stringify(merged));
          }
        })
        .catch(() => {});
    } catch {}

    // 2. Pre-boot / Supabase Cloud Database Fetch
    waitForSiteBootstrap()
      .then(async (boot) => {
        const supaData = boot.storeConfig || (await getSupabaseSetting<Partial<StoreConfig>>('store_config', {}));
        if (supaData && Object.keys(supaData).length > 0) {
          const currentConfig = get().config;
          const merged = { ...DEFAULT_STORE_CONFIG, ...currentConfig, ...supaData };

          if (merged.logoUrl) {
            safeLocalStorageSetItem(LOGO_KEY, merged.logoUrl);
          }

          set({ config: merged, loading: false });
          safeLocalStorageSetItem(STORAGE_KEY, JSON.stringify(merged));
        }
      })
      .catch(() => {});
  },

  updateConfig: async (newConfig: Partial<StoreConfig>) => {
    const current = get().config;
    const updated = { ...current, ...newConfig };
    
    if (newConfig.logoUrl !== undefined) {
      if (newConfig.logoUrl && newConfig.logoUrl.trim().length > 0) {
        safeLocalStorageSetItem(LOGO_KEY, newConfig.logoUrl.trim());
      } else {
        try {
          localStorage.removeItem(LOGO_KEY);
        } catch {}
      }
    }

    set({ config: updated });
    safeLocalStorageSetItem(STORAGE_KEY, JSON.stringify(updated));

    // 1. Save to server disk
    try {
      const authHeaders = await getAuthHeaders({ 'Content-Type': 'application/json' });
      const serverRes = await fetch('/api/site-settings', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ config: updated, logoUrl: updated.logoUrl }),
      });
      const serverData = await serverRes.json();
      if (serverData?.logoUrl && serverData.logoUrl !== updated.logoUrl) {
        const withStaticUrl = { ...updated, logoUrl: serverData.logoUrl };
        set({ config: withStaticUrl });
        safeLocalStorageSetItem(LOGO_KEY, serverData.logoUrl);
        safeLocalStorageSetItem(STORAGE_KEY, JSON.stringify(withStaticUrl));
      }
    } catch (serverErr) {
      console.warn("[StoreConfig] Could not save to server disk:", serverErr);
    }

    // 2. Save to Supabase Cloud Database
    try {
      await setSupabaseSetting('store_config', updated);
    } catch (e) {
      console.warn("[StoreConfig] Error saving to Supabase:", e);
    }
  },
}));

