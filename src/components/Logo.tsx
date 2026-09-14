import React from 'react';
import { useStoreConfigStore } from '../store/useStoreConfigStore';

interface LogoProps {
  variant?: 'light' | 'dark';
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  showText?: boolean;
}

export const Logo: React.FC<LogoProps> = ({
  size = 'md',
  className = '',
}) => {
  const { config } = useStoreConfigStore();
  const [imgError, setImgError] = React.useState(false);

  // Synchronous immediate logo retrieval to prevent any 0-100ms flash
  const effectiveLogoUrl = React.useMemo(() => {
    // 1. Dedicated custom uploaded logo from store/server
    if (config?.logoUrl && config.logoUrl.trim().length > 0) {
      return config.logoUrl.trim();
    }

    // 2. Dedicated custom logo cached in browser storage
    try {
      const cached = localStorage.getItem('rare_dreams_custom_logo');
      if (cached && cached.trim().length > 0) return cached.trim();
    } catch {}

    // 3. Stored JSON config cache
    try {
      const stored = localStorage.getItem('rare_dreams_cached_store_config');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed?.logoUrl && typeof parsed.logoUrl === 'string' && parsed.logoUrl.trim().length > 0) {
          return parsed.logoUrl.trim();
        }
      }
    } catch {}

    // 4. Default official brand logo file
    return '/brand_logos/rare_dreams_horizontal_transparent.png';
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

  const displaySrc = imgError 
    ? '/brand_logos/rare_dreams_horizontal_transparent.png' 
    : (effectiveLogoUrl || '/brand_logos/rare_dreams_horizontal_transparent.png');

  return (
    <div className={`inline-flex items-center justify-center select-none bg-transparent ${className}`}>
      <img
        src={displaySrc}
        alt="Rare Dreams"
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
