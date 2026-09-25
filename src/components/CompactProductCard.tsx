import React from 'react';
import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { Product } from '../types';
import { LazyImage } from './LazyImage';
import { useWishlistStore } from '../store/useWishlistStore';
import { calculateDiscount, formatPrice, getProductPath, getProductComparePrice } from '../utils/productUtils';

interface CompactProductCardProps {
  product: Product;
}

export const CompactProductCard: React.FC<CompactProductCardProps> = React.memo(({ product }) => {
  const favorited = useWishlistStore(React.useCallback((state) => state.wishlistIds.includes(product.id), [product.id]));
  const toggleWishlist = useWishlistStore((state) => state.toggleWishlist);
  const discountPct = calculateDiscount(product);
  const comparePrice = getProductComparePrice(product);

  const cardImage = React.useMemo(() => {
    if (product.images && Array.isArray(product.images) && product.images.length > 0 && product.images[0]?.trim()) {
      return product.images[0].trim();
    }
    if (product.image && typeof product.image === 'string' && product.image.trim()) {
      return product.image.trim();
    }
    if (product.colorImageMap && typeof product.colorImageMap === 'object') {
      const first = Object.values(product.colorImageMap).find(v => typeof v === 'string' && (v as string).trim());
      if (typeof first === 'string') return first.trim();
    }
    return '';
  }, [product]);

  const handleWishlistClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    toggleWishlist(product.id);
  };

  return (
    <div className="w-[86px] sm:w-[98px] md:w-[108px] shrink-0 flex flex-col select-none group">
      {/* Unified Compact Minimal Card with natural soft rounded corners */}
      <div className="relative w-full rounded-md sm:rounded-lg overflow-hidden bg-[#F2F2F6] border border-neutral-200/60 group-hover:border-neutral-300 transition-all duration-300 flex flex-col">
        
        {/* Top Image Container with Fixed 4/5 Aspect Ratio */}
        <Link to={getProductPath(product)} className="block relative w-full aspect-[4/5] overflow-hidden bg-[#F2F2F6]">
          {cardImage ? (
            <>
              <LazyImage
                src={cardImage}
                alt={product.name}
                className="w-full h-full object-cover object-top group-hover:scale-104 transition-transform duration-300 ease-out"
                containerClassName="w-full h-full"
              />
              {/* Soft Smoky Mist Gradient */}
              <div className="absolute inset-x-0 bottom-0 h-[25%] bg-gradient-to-t from-[#F2F2F6] to-transparent pointer-events-none" />
            </>
          ) : (
            <div className="w-full h-full flex items-center justify-center text-neutral-400 text-[9px] font-medium">
              No Image
            </div>
          )}

          {/* Floating Micro Capsule Badge */}
          {discountPct && discountPct > 0 ? (
            <div className="absolute bottom-1 left-1 z-10 pointer-events-none">
              <span className="inline-flex items-center px-1 py-0.5 rounded bg-white/95 text-neutral-950 text-[7px] sm:text-[8px] font-black shadow-xs border border-neutral-200/80 tracking-tight leading-none">
                -{discountPct}%
              </span>
            </div>
          ) : (product.isNew || product.daily_drop) ? (
            <div className="absolute bottom-1 left-1 z-10 pointer-events-none">
              <span className="inline-flex items-center px-1 py-0.5 rounded bg-white/95 text-neutral-900 text-[7px] sm:text-[8px] font-bold shadow-xs border border-neutral-200/80 tracking-tight leading-none">
                New
              </span>
            </div>
          ) : null}

          {/* Top-Right Floating Wishlist Heart */}
          <button 
            type="button"
            onClick={handleWishlistClick}
            aria-label={favorited ? "Remove from Wishlist" : "Add to Wishlist"}
            className={`absolute top-1 right-1 z-20 w-5 h-5 sm:w-6 sm:h-6 rounded-full flex items-center justify-center transition-all duration-200 cursor-pointer ${
              favorited 
                ? 'bg-white text-red-500 shadow-xs border border-red-200 scale-105' 
                : 'bg-white/90 hover:bg-white text-neutral-800 hover:text-red-500 shadow-xs border border-neutral-200/80 active:scale-90'
            }`}
          >
            <Heart 
              size={10} 
              strokeWidth={favorited ? 0 : 2} 
              className={`transition-colors ${favorited ? "text-red-500 fill-red-500" : "text-neutral-800"}`} 
            />
          </button>
        </Link>

        {/* Bottom Meta Container: Strictly One Line Name with Ellipsis (...) */}
        <div className="px-1.5 py-1 sm:py-1.5 flex flex-col justify-center min-w-0 bg-[#F2F2F6]">
          <Link to={getProductPath(product)} className="block w-full group/title">
            <h3 
              title={product.name}
              className="text-[10px] sm:text-[11px] font-semibold text-neutral-900 group-hover/title:text-black truncate transition-colors leading-tight tracking-tight text-center"
            >
              {product.name}
            </h3>
          </Link>
        </div>

      </div>
    </div>
  );
});

