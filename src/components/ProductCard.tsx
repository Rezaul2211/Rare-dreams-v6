import React from 'react';
import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { Product } from '../types';
import { LazyImage } from './LazyImage';
import { useWishlistStore } from '../store/useWishlistStore';
import { calculateDiscount, formatPrice, getProductPath, getProductComparePrice } from '../utils/productUtils';

interface ProductCardProps {
  product: Product;
  index?: number;
}

export const ProductCard: React.FC<ProductCardProps> = React.memo(({ product }) => {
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
    <div className="group flex flex-col w-full select-none">
      {/* 1. Clean Minimal Card with balanced modern soft rounded corners */}
      <div className="relative w-full rounded-lg sm:rounded-xl overflow-hidden bg-[#F2F2F6] border border-neutral-200/60 hover:border-neutral-300 transition-all duration-300 flex flex-col">
        
        {/* Top Image Container with Fixed 4/5 Aspect Ratio */}
        <Link to={getProductPath(product)} className="block relative w-full aspect-[4/5] overflow-hidden bg-[#F2F2F6]">
          {cardImage ? (
            <>
              <LazyImage
                src={cardImage}
                alt={product.name}
                className="w-full h-full object-cover object-top group-hover:scale-103 transition-transform duration-300 ease-out"
                containerClassName="w-full h-full"
              />
              {/* Soft Smoky Mist Gradient */}
              <div className="absolute inset-x-0 bottom-0 h-[40%] bg-gradient-to-t from-[#F2F2F6] via-[#F2F2F6]/80 to-transparent pointer-events-none" />
            </>
          ) : (
            <div className="w-full h-full flex items-center justify-center text-neutral-400 text-xs font-medium">
              No Image
            </div>
          )}

          {/* Floating Micro Capsule Badge (High Performance Crisp Styling) */}
          {discountPct && discountPct > 0 ? (
            <div className="absolute bottom-2 left-2.5 z-10 pointer-events-none">
              <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-white/95 text-neutral-950 text-[9.5px] sm:text-[10px] font-black shadow-xs border border-neutral-200/80 tracking-tight leading-none">
                -{discountPct}%
              </span>
            </div>
          ) : (product.isNew || product.daily_drop) ? (
            <div className="absolute bottom-2 left-2.5 z-10 pointer-events-none">
              <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-white/95 text-neutral-900 text-[9.5px] sm:text-[10px] font-bold shadow-xs border border-neutral-200/80 tracking-tight leading-none">
                New in
              </span>
            </div>
          ) : (product.rating && product.rating >= 4.7) ? (
            <div className="absolute bottom-2 left-2.5 z-10 pointer-events-none">
              <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-white/95 text-neutral-900 text-[9.5px] sm:text-[10px] font-bold shadow-xs border border-neutral-200/80 tracking-tight leading-none">
                Best Seller
              </span>
            </div>
          ) : null}

          {/* Top-Right Floating Circular Wishlist Heart */}
          <button 
            type="button"
            onClick={handleWishlistClick}
            aria-label={favorited ? "Remove from Wishlist" : "Add to Wishlist"}
            className={`absolute top-2.5 right-2.5 z-20 w-7.5 h-7.5 sm:w-8.5 sm:h-8.5 rounded-full flex items-center justify-center transition-all duration-200 cursor-pointer ${
              favorited 
                ? 'bg-white text-red-500 shadow-xs border border-red-200 scale-105' 
                : 'bg-white/90 hover:bg-white text-neutral-800 hover:text-red-500 shadow-xs border border-neutral-200/80 active:scale-90'
            }`}
          >
            <Heart 
              size={14} 
              strokeWidth={favorited ? 0 : 2} 
              className={`transition-colors ${favorited ? "text-red-500 fill-red-500" : "text-neutral-800"}`} 
            />
          </button>
        </Link>

        {/* Bottom Meta Container (Compact with zero excess empty whitespace) */}
        <div className="px-2.5 sm:px-3 pt-1.5 pb-2 sm:pb-2.5 flex flex-col justify-end min-w-0 bg-[#F2F2F6]">
          {/* Product Name (Bold, Highlighted & Crisp for optimal visibility) */}
          <Link to={getProductPath(product)} className="block w-full group/title">
            <h3 className="text-[12.5px] sm:text-[13.5px] font-bold text-neutral-900 group-hover/title:text-black truncate transition-colors leading-tight tracking-tight">
              {product.name}
            </h3>
          </Link>

          {/* Price (Prominent Bold Dark Text, perfectly positioned) */}
          <div className="flex items-baseline gap-1.5 mt-0.5 min-w-0">
            <span className="font-extrabold text-[13.5px] sm:text-[15px] text-neutral-950 tracking-tight leading-tight">
              {formatPrice(product.price)}
            </span>
            {comparePrice && comparePrice > product.price ? (
              <span className="text-[11px] sm:text-xs text-neutral-500 font-medium line-through leading-tight">
                {formatPrice(comparePrice)}
              </span>
            ) : null}
          </div>
        </div>

      </div>
    </div>
  );
});




