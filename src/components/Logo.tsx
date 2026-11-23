import React from 'react';
import { useStoreConfigStore } from '../store/useStoreConfigStore';
import { getPreloadedStoreConfig } from '../lib/siteBootstrap';

interface LogoProps {
  variant?: 'light' | 'dark';
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  showText?: boolean;
}

const LEGACY_DEFAULT_LOGO = '/brand_logos/rare_dreams_horizontal_transparent.png';

export const Logo: React.FC<LogoProps> = ({
  size = 'md',
  className = '',
}) => {
  const { config, hasLoadedRemote } = useStoreConfigStore();
  const [imgError, setImgError] = React.useState(false);

  // Synchronous immediate logo retrieval to prevent any 0-100ms flash
  const effectiveLogoUrl = React.useMemo(() => {
    const clean = (u?: string | null) => {
      if (!u || typeof u !== 'string') return '';
      const t = u.trim();
      return t && t !== LEGACY_DEFAULT_LOGO ? t : '';
    };

    // 1. Dedicated custom uploaded logo from store/server
    const fromStore = clean(config?.logoUrl);
    if (fromStore) return fromStore;

    // 2. Preloaded inline bootstrap store_config
    const preloaded = getPreloadedStoreConfig();
    const fromPreload = clean(preloaded?.logoUrl);
    if (fromPreload) return fromPreload;

    // 3. Dedicated custom logo cached in browser storage
    try {
      const fromLs = clean(localStorage.getItem('rare_dreams_custom_logo'));
      if (fromLs) return fromLs;
    } catch {}

    // 4. Stored JSON config cache
    try {
      const stored = localStorage.getItem('rare_dreams_cached_store_config');
      if (stored) {
        const parsed = JSON.parse(stored);
        const fromJson = clean(parsed?.logoUrl);
        if (fromJson) return fromJson;
      }
    } catch {}

    return '';
  }, [config?.logoUrl]);

  // Reset imgError whenever effectiveLogoUrl changes
  React.useEffect(() => {
    setImgError(false);
  }, [effectiveLogoUrl]);

  const heightClasses = {
    sm: 'h-8 sm:h-9 max-w-[140px]',
    md: 'h-10 sm:h-11 md:h-12 max-w-[180px] sm:max-w-[220px]',
    lg: 'h-12 sm:h-14 md:h-16 max-w-[220px] sm:max-w-[280px]',
    xl: 'h-16 sm:h-20 max-w-[280px] sm:max-w-[360px]',
  }[size];

  // Wait silently while remote store_config is resolving on a fresh browser — never flash old logo
  if (!effectiveLogoUrl && !hasLoadedRemote) {
    return (
      <div
        className={`inline-flex items-center justify-center select-none bg-transparent ${heightClasses} w-24 sm:w-28 ${className}`}
        aria-label="Rare Dreams"
      />
    );
  }

  // If genuine logo is absent or failed to load, display clean brand typography instead of legacy image
  if (!effectiveLogoUrl || imgError) {
    return (
      <div className={`inline-flex items-center justify-center select-none bg-transparent ${className}`}>
        <span className="font-serif font-bold tracking-tight text-neutral-900 text-lg sm:text-xl whitespace-nowrap">
          Rare Dreams
        </span>
      </div>
    );
  }

  return (
    <div className={`inline-flex items-center justify-center select-none bg-transparent ${className}`}>
      <img
        src={effectiveLogoUrl}
        alt="Rare Dreams"
        loading="eager"
        fetchPriority="high"
        decoding="sync"
        referrerPolicy="no-referrer"
        onError={() => {
          if (!imgError) setImgError(true);
        }}
        className={`${heightClasses} w-auto object-contain transition-transform duration-200 hover:scale-[1.02]`}
      />
    </div>
  );
};

export default Logo;
