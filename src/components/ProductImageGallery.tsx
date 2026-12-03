import React, { useRef, useCallback, useState, memo } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Share,
  Share2,
  ShoppingCart,
  Heart,
  Crown,
  Play,
  Image as ImageIcon,
} from 'lucide-react';
import { clsx } from 'clsx';

interface ProductImageGalleryProps {
  images: string[];
  selectedImageIndex: number;
  onSelectImage: (index: number) => void;
  productName: string;
  favorited: boolean;
  onToggleWishlist: () => void;
  onShare: () => void;
  onBack?: () => void;
  onGoToCart?: () => void;
  cartItemCount?: number;
  isCartBouncing?: boolean;
  parsedVideo?: {
    type: 'youtube' | 'vimeo' | 'direct';
    embedUrl: string;
  } | null;
  isVideoActive?: boolean;
  onToggleVideo?: (active: boolean) => void;
}

export const ProductImageGallery: React.FC<ProductImageGalleryProps> = memo(({
  images,
  selectedImageIndex,
  onSelectImage,
  productName,
  favorited,
  onToggleWishlist,
  onShare,
  onBack,
  onGoToCart,
  cartItemCount = 0,
  isCartBouncing = false,
  parsedVideo,
  isVideoActive = false,
  onToggleVideo,
}) => {
  const displayImages = images.length > 0 ? images : [''];
  const safeIndex = Math.min(Math.max(selectedImageIndex, 0), displayImages.length - 1);
  const activeImage = displayImages[safeIndex] || displayImages[0] || '';
  const [brokenImages, setBrokenImages] = useState<Record<number, boolean>>({});

  const markImageBroken = useCallback((idx: number) => {
    setBrokenImages((prev) => (prev[idx] ? prev : { ...prev, [idx]: true }));
  }, []);

  const handlePrev = useCallback(() => {
    if (displayImages.length <= 1) return;
    const newIdx = (safeIndex - 1 + displayImages.length) % displayImages.length;
    onSelectImage(newIdx);
    if (onToggleVideo) onToggleVideo(false);
  }, [displayImages.length, safeIndex, onSelectImage, onToggleVideo]);

  const handleNext = useCallback(() => {
    if (displayImages.length <= 1) return;
    const newIdx = (safeIndex + 1) % displayImages.length;
    onSelectImage(newIdx);
    if (onToggleVideo) onToggleVideo(false);
  }, [displayImages.length, safeIndex, onSelectImage, onToggleVideo]);

  // Touch swipe support for mobile
  const touchStartX = useRef<number>(0);
  const touchStartY = useRef<number>(0);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    const touchEndX = e.changedTouches[0].clientX;
    const touchEndY = e.changedTouches[0].clientY;
    const diffX = touchStartX.current - touchEndX;
    const diffY = Math.abs(touchStartY.current - touchEndY);

    if (Math.abs(diffX) > 36 && Math.abs(diffX) > diffY) {
      if (diffX > 0) {
        handleNext();
      } else {
        handlePrev();
      }
    }
  };

  const handleProgressBarClick = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (displayImages.length <= 1) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0) return;
    const ratio = Math.min(0.9999, Math.max(0, (e.clientX - rect.left) / rect.width));
    const targetIdx = Math.floor(ratio * displayImages.length);
    onSelectImage(targetIdx);
    if (onToggleVideo) onToggleVideo(false);
  }, [displayImages.length, onSelectImage, onToggleVideo]);

  const segmentWidthPct = 100 / Math.max(displayImages.length, 1);

  return (
    <div
      id="product-image-gallery-section"
      className="w-full bg-white select-none"
    >
      {/* ========================================================= */}
      {/* MOBILE GALLERY (< md): FULL-BLEED PHOTO + PROGRESS BAR    */}
      {/* ========================================================= */}
      <div className="md:hidden w-full bg-white">
        <div
          className="relative w-full aspect-[12/11] sm:aspect-[5/4] overflow-hidden bg-[#F5F5F4] touch-pan-y"
          onTouchStart={!isVideoActive ? handleTouchStart : undefined}
          onTouchEnd={!isVideoActive ? handleTouchEnd : undefined}
        >
          {/* Floating Top Overlay Controls: Back | Share + Cart */}
          <div className="absolute top-3.5 inset-x-4 z-20 flex items-center justify-between pointer-events-none">
            {/* Top-Left: Circular Back Button */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onBack?.();
              }}
              aria-label="Go back"
              className="w-11 h-11 rounded-full bg-white/95 hover:bg-white backdrop-blur-xs shadow-sm border border-black/5 flex items-center justify-center text-neutral-900 active:scale-90 transition-transform pointer-events-auto cursor-pointer"
            >
              <ChevronLeft size={22} strokeWidth={2.2} className="-ml-0.5" />
            </button>

            {/* Top-Right: Share & Cart with Live Badge */}
            <div className="flex items-center gap-2.5 pointer-events-auto">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onShare();
                }}
                aria-label="Share product"
                className="w-11 h-11 rounded-full bg-white/95 hover:bg-white backdrop-blur-xs shadow-sm border border-black/5 flex items-center justify-center text-neutral-900 active:scale-90 transition-transform cursor-pointer"
              >
                <Share size={18} strokeWidth={2} />
              </button>

              <button
                id="product-mobile-cart-icon"
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onGoToCart?.();
                }}
                aria-label={`View cart (${cartItemCount} items)`}
                className={clsx(
                  'w-11 h-11 rounded-full bg-white/95 hover:bg-white backdrop-blur-xs shadow-sm border border-black/5 flex items-center justify-center text-neutral-900 relative active:scale-90 transition-transform cursor-pointer',
                  isCartBouncing && 'scale-115 ring-2 ring-neutral-900/20'
                )}
              >
                <ShoppingCart size={18} strokeWidth={2} />
                {cartItemCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[19px] h-[19px] px-1 bg-[#DC2626] text-white text-[10px] font-bold tabular-nums rounded-full flex items-center justify-center ring-2 ring-white shadow-xs">
                    {cartItemCount > 99 ? '99+' : cartItemCount}
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* Media Stage: Video Mode OR Swipeable Full-Bleed Photo Carousel */}
          {isVideoActive && parsedVideo ? (
            <div className="w-full h-full bg-neutral-950 flex items-center justify-center">
              {parsedVideo.type === 'youtube' || parsedVideo.type === 'vimeo' ? (
                <iframe
                  src={`${parsedVideo.embedUrl}${parsedVideo.embedUrl.includes('?') ? '&' : '?'}autoplay=1&controls=1&playsinline=1&rel=0`}
                  title={productName || 'Product Video'}
                  className="w-full h-full border-0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                />
              ) : (
                <video
                  src={parsedVideo.embedUrl}
                  controls
                  autoPlay
                  playsInline
                  className="w-full h-full object-contain bg-black"
                >
                  আপনার ব্রাউজারে ভিডিও প্লেব্যাক সাপোর্ট নেই।
                </video>
              )}
            </div>
          ) : (
            <div
              className="flex w-full h-full transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform"
              style={{ transform: `translateX(-${safeIndex * 100}%)` }}
            >
              {displayImages.map((img, idx) => (
                <div
                  key={`${img}-${idx}`}
                  className="w-full h-full shrink-0 bg-[#F5F5F4] flex items-center justify-center overflow-hidden"
                >
                  {img && !brokenImages[idx] ? (
                    <img
                      src={img}
                      alt={`${productName}${displayImages.length > 1 ? ` - ${idx + 1}` : ''}`}
                      loading={idx === 0 ? 'eager' : 'lazy'}
                      decoding="async"
                      referrerPolicy="no-referrer"
                      onError={() => markImageBroken(idx)}
                      className="w-full h-full object-cover object-center select-none pointer-events-none"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-neutral-400 px-6 text-center">
                      <ImageIcon size={32} strokeWidth={1.5} />
                      <span className="text-xs font-medium text-neutral-500 line-clamp-1">
                        {productName || 'কোন ছবি নেই'}
                      </span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Floating Bottom Overlay Controls: Conditional Video Toggle (Left) + Wishlist Heart (Right) */}
          <div className="absolute bottom-3.5 inset-x-4 z-20 flex items-center justify-between pointer-events-none">
            {parsedVideo && onToggleVideo ? (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleVideo(!isVideoActive);
                }}
                aria-label={isVideoActive ? 'ছবি দেখুন' : 'ভিডিও দেখুন'}
                className={clsx(
                  'h-10 px-3.5 rounded-full backdrop-blur-md text-xs font-semibold flex items-center gap-1.5 shadow-sm active:scale-95 transition-transform pointer-events-auto cursor-pointer whitespace-nowrap',
                  isVideoActive
                    ? 'bg-white/95 text-neutral-900 border border-black/5'
                    : 'bg-neutral-900/75 text-white border border-white/15'
                )}
              >
                {isVideoActive ? (
                  <>
                    <ImageIcon size={14} strokeWidth={2} />
                    <span>ছবি দেখুন</span>
                  </>
                ) : (
                  <>
                    <Play size={12} className="fill-white" />
                    <span>ভিডিও</span>
                  </>
                )}
              </button>
            ) : (
              <div />
            )}

            {/* Bottom-Right: Circular Wishlist Heart Button */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleWishlist();
              }}
              aria-label={favorited ? 'Remove from wishlist' : 'Add to wishlist'}
              className="w-11 h-11 rounded-full bg-white/95 hover:bg-white backdrop-blur-xs shadow-sm border border-black/5 flex items-center justify-center active:scale-90 transition-transform pointer-events-auto cursor-pointer"
            >
              <Heart
                size={19}
                strokeWidth={2}
                className={favorited ? 'text-[#E11D48] fill-[#E11D48]' : 'text-neutral-900'}
              />
            </button>
          </div>
        </div>

        {/* Minimalist Horizontal Slide Progress Bar directly under the hero media */}
        <div className="px-4 pt-3 pb-1 bg-white">
          <div
            role={displayImages.length > 1 ? 'slider' : undefined}
            aria-label="Product gallery slide"
            aria-valuemin={displayImages.length > 1 ? 1 : undefined}
            aria-valuemax={displayImages.length > 1 ? displayImages.length : undefined}
            aria-valuenow={displayImages.length > 1 ? safeIndex + 1 : undefined}
            onClick={handleProgressBarClick}
            className={clsx(
              'py-2 -my-2',
              displayImages.length > 1 ? 'cursor-pointer' : 'cursor-default'
            )}
          >
            <div className="w-full h-[2.5px] bg-neutral-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-neutral-900 rounded-full transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform"
                style={{
                  width: `${segmentWidthPct}%`,
                  transform: `translateX(${safeIndex * 100}%)`,
                }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================= */}
      {/* DESKTOP GALLERY (md+): PRESERVED VERTICAL THUMBNAIL LAYOUT */}
      {/* ========================================================= */}
      <div className="hidden md:flex items-start gap-4 w-full">
        {/* 1. LEFT COLUMN: VERTICAL THUMBNAIL GALLERY */}
        <div
          className="w-18 lg:w-20 shrink-0 flex flex-col gap-3 max-h-[560px] overflow-y-auto no-scrollbar py-0.5"
          onTouchStart={(e) => e.stopPropagation()}
          onTouchMove={(e) => e.stopPropagation()}
        >
          {displayImages.map((img, idx) => {
            const isActive = safeIndex === idx && !isVideoActive;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  onSelectImage(idx);
                  if (onToggleVideo) onToggleVideo(false);
                }}
                className={clsx(
                  'w-18 h-18 lg:w-20 lg:h-20 aspect-square rounded-[18px] overflow-hidden p-1 transition-all duration-200 cursor-pointer relative shrink-0 flex items-center justify-center',
                  isActive
                    ? 'border-2 border-[#5B46E8] ring-2 ring-[#5B46E8]/20 bg-white shadow-xs scale-[1.02] z-10'
                    : 'border border-neutral-200/90 bg-white hover:border-neutral-300 opacity-80 hover:opacity-100'
                )}
                title={`ছবি ${idx + 1}`}
                aria-label={`Select image ${idx + 1}`}
              >
                {img ? (
                  <img
                    src={img}
                    alt={`Thumbnail ${idx + 1}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain rounded-xl select-none"
                    loading="lazy"
                    decoding="async"
                  />
                ) : (
                  <div className="w-full h-full bg-neutral-100 rounded-xl" />
                )}
              </button>
            );
          })}

          {/* Video Thumbnail Button (if video exists) */}
          {parsedVideo && onToggleVideo && (
            <button
              type="button"
              onClick={() => onToggleVideo(true)}
              className={clsx(
                'w-18 h-18 lg:w-20 lg:h-20 aspect-square rounded-[18px] overflow-hidden p-0.5 transition-all duration-200 cursor-pointer relative shrink-0 flex items-center justify-center group',
                isVideoActive
                  ? 'border-2 border-[#5B46E8] ring-2 ring-[#5B46E8]/20 bg-white shadow-xs scale-[1.02] z-10'
                  : 'border border-neutral-200/90 bg-white hover:border-neutral-300 opacity-80 hover:opacity-100'
              )}
              title="প্রোডাক্ট ভিডিও দেখুন"
              aria-label="View product video"
            >
              {displayImages[0] ? (
                <img
                  src={displayImages[0]}
                  alt="Video thumbnail"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain rounded-xl select-none opacity-85"
                  loading="lazy"
                  decoding="async"
                />
              ) : (
                <div className="w-full h-full bg-neutral-100 rounded-xl" />
              )}
              <div className="absolute inset-0 flex items-center justify-center bg-black/15 rounded-xl">
                <div className="w-7 h-7 rounded-full bg-[#E11D48] text-white flex items-center justify-center group-hover:scale-110 transition-transform shadow-xs">
                  <Play size={10} className="fill-white translate-x-0.5" />
                </div>
              </div>
            </button>
          )}
        </div>

        {/* 2. RIGHT/MAIN COLUMN: PHOTO MODE vs VIDEO MODE */}
        {isVideoActive && parsedVideo ? (
          <div className="flex-1 min-w-0 flex flex-col items-center">
            <div className="w-full relative aspect-square rounded-[28px] overflow-hidden bg-[#F9FAFB] border border-neutral-200/50 shadow-xs flex items-center justify-center select-none">
              <div className="absolute top-3 left-3 z-20 bg-white/95 backdrop-blur-xs px-3 py-1.5 rounded-full shadow-xs border border-neutral-200/60 flex items-center gap-1.5 select-none pointer-events-none">
                <Crown size={12} className="text-[#2563EB] fill-[#2563EB]" />
                <span className="text-xs font-bold text-[#2563EB] tracking-tight whitespace-nowrap">
                  Premium Quality
                </span>
              </div>

              <div className="absolute top-3 right-3 z-20 flex items-center gap-2">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onShare();
                  }}
                  aria-label="Share"
                  className="w-[42px] h-[42px] rounded-full bg-white/95 hover:bg-white text-neutral-700 shadow-xs border border-neutral-200/60 flex items-center justify-center transition-all hover:scale-105 active:scale-95 cursor-pointer"
                  title="শেয়ার করুন"
                >
                  <Share2 size={16} strokeWidth={2} />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleWishlist();
                  }}
                  aria-label="Wishlist"
                  className="w-[42px] h-[42px] rounded-full bg-white/95 hover:bg-white text-neutral-700 shadow-xs border border-neutral-200/60 flex items-center justify-center transition-all hover:scale-105 active:scale-95 cursor-pointer"
                  title="উইশলিস্টে যুক্ত করুন"
                >
                  <Heart
                    size={16}
                    strokeWidth={2}
                    className={favorited ? 'text-rose-500 fill-rose-500' : 'text-neutral-700 hover:text-rose-500'}
                  />
                </button>
              </div>

              <div className="relative w-full h-full flex items-center justify-center overflow-hidden">
                {parsedVideo.type === 'youtube' || parsedVideo.type === 'vimeo' ? (
                  <div className="h-full aspect-[9/16] max-w-full flex items-center justify-center relative shadow-xs overflow-hidden rounded-[18px] bg-black">
                    <iframe
                      src={`${parsedVideo.embedUrl}${parsedVideo.embedUrl.includes('?') ? '&' : '?'}autoplay=1&controls=1&playsinline=1&rel=0`}
                      title={productName || 'Product Video'}
                      className="w-full h-full border-0 select-none"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                      allowFullScreen
                    />
                  </div>
                ) : (
                  <div className="h-full aspect-[9/16] max-w-full flex items-center justify-center relative shadow-xs overflow-hidden rounded-[18px] bg-black">
                    <video
                      src={parsedVideo.embedUrl}
                      controls
                      autoPlay
                      playsInline
                      className="w-full h-full object-contain bg-black select-none"
                    >
                      আপনার ব্রাউজারে ভিডিও প্লেব্যাক সাপোর্ট নেই।
                    </video>
                  </div>
                )}
              </div>
            </div>

            <div className="w-full flex justify-center pt-3">
              <button
                type="button"
                onClick={() => onToggleVideo && onToggleVideo(false)}
                className="bg-[#2D3748] hover:bg-neutral-900 text-white text-sm font-semibold px-6 py-2.5 rounded-full flex items-center gap-1.5 shadow-sm hover:shadow active:scale-95 transition-all cursor-pointer select-none"
                aria-label="ছবির গ্যালারিতে ফিরে যান"
              >
                <span>ছবি দেখুন</span>
                <ChevronDown size={15} className="translate-y-0.5" />
              </button>
            </div>
          </div>
        ) : (
          <div
            className="flex-1 min-w-0 relative aspect-square rounded-[28px] overflow-hidden bg-[#F9FAFB] border border-neutral-200/50 shadow-xs flex items-center justify-center select-none touch-pan-y"
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
          >
            <div className="absolute top-3 left-3 z-20 bg-white/95 backdrop-blur-xs px-3 py-1.5 rounded-full shadow-xs border border-neutral-200/60 flex items-center gap-1.5 select-none pointer-events-none">
              <Crown size={12} className="text-[#2563EB] fill-[#2563EB]" />
              <span className="text-xs font-bold text-[#2563EB] tracking-tight whitespace-nowrap">
                Premium Quality
              </span>
            </div>

            <div className="absolute top-3 right-3 z-20 flex items-center gap-2">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onShare();
                }}
                aria-label="Share"
                className="w-[44px] h-[44px] rounded-full bg-white/95 backdrop-blur-xs shadow-xs border border-neutral-200/60 flex items-center justify-center text-neutral-600 hover:text-black active:scale-90 transition-all cursor-pointer"
              >
                <Share2 size={16} strokeWidth={2} />
              </button>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleWishlist();
                }}
                aria-label="Wishlist"
                className="w-[44px] h-[44px] rounded-full bg-white/95 backdrop-blur-xs shadow-xs border border-neutral-200/60 flex items-center justify-center active:scale-90 transition-all cursor-pointer"
              >
                <Heart
                  size={17}
                  strokeWidth={2}
                  className={favorited ? 'text-rose-500 fill-rose-500' : 'text-neutral-600 hover:text-rose-500'}
                />
              </button>
            </div>

            {displayImages.length > 1 && !isVideoActive && (
              <>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handlePrev();
                  }}
                  aria-label="Previous Image"
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 z-20 w-[38px] h-[38px] bg-white/95 backdrop-blur-xs shadow-sm border border-neutral-200/60 rounded-full flex items-center justify-center text-neutral-700 hover:text-[#5B46E8] active:scale-90 transition-all cursor-pointer"
                >
                  <ChevronLeft size={18} strokeWidth={2.2} />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleNext();
                  }}
                  aria-label="Next Image"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 z-20 w-[38px] h-[38px] bg-white/95 backdrop-blur-xs shadow-sm border border-neutral-200/60 rounded-full flex items-center justify-center text-neutral-700 hover:text-[#5B46E8] active:scale-90 transition-all cursor-pointer"
                >
                  <ChevronRight size={18} strokeWidth={2.2} />
                </button>
              </>
            )}

            <div className="w-full h-full flex items-center justify-center p-5">
              {activeImage ? (
                <img
                  key={activeImage}
                  src={activeImage}
                  alt={productName}
                  decoding="async"
                  loading="eager"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain select-none pointer-events-none transition-opacity duration-200 ease-out"
                />
              ) : (
                <div className="w-full h-full bg-neutral-100 rounded-2xl flex items-center justify-center text-neutral-400 text-xs font-medium">
                  কোন ছবি নেই
                </div>
              )}
            </div>

            {displayImages.length > 1 && !isVideoActive && (
              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 select-none">
                {displayImages.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectImage(idx);
                    }}
                    aria-label={`Go to slide ${idx + 1}`}
                    className={clsx(
                      'transition-all duration-300 rounded-full cursor-pointer',
                      safeIndex === idx
                        ? 'w-5 h-1.5 bg-[#5B46E8]'
                        : 'w-1.5 h-1.5 bg-neutral-300/90 hover:bg-neutral-400'
                    )}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
});

ProductImageGallery.displayName = 'ProductImageGallery';
