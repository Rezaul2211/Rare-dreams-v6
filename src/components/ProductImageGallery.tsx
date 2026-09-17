import React, { useRef, useCallback } from 'react';
import { 
  ChevronLeft, 
  ChevronRight, 
  ChevronDown,
  Share2, 
  Heart, 
  Crown, 
  Play, 
  X, 
  Image as ImageIcon 
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { clsx } from 'clsx';

interface ProductImageGalleryProps {
  images: string[];
  selectedImageIndex: number;
  onSelectImage: (index: number) => void;
  productName: string;
  favorited: boolean;
  onToggleWishlist: () => void;
  onShare: () => void;
  parsedVideo?: {
    type: 'youtube' | 'vimeo' | 'direct';
    embedUrl: string;
  } | null;
  isVideoActive?: boolean;
  onToggleVideo?: (active: boolean) => void;
}

export const ProductImageGallery: React.FC<ProductImageGalleryProps> = ({
  images,
  selectedImageIndex,
  onSelectImage,
  productName,
  favorited,
  onToggleWishlist,
  onShare,
  parsedVideo,
  isVideoActive = false,
  onToggleVideo,
}) => {
  const displayImages = images.length > 0 ? images : [''];
  const activeImage = displayImages[selectedImageIndex] || displayImages[0] || '';

  const handlePrev = useCallback(() => {
    if (displayImages.length <= 1) return;
    const newIdx = (selectedImageIndex - 1 + displayImages.length) % displayImages.length;
    onSelectImage(newIdx);
    if (onToggleVideo) onToggleVideo(false);
  }, [displayImages.length, selectedImageIndex, onSelectImage, onToggleVideo]);

  const handleNext = useCallback(() => {
    if (displayImages.length <= 1) return;
    const newIdx = (selectedImageIndex + 1) % displayImages.length;
    onSelectImage(newIdx);
    if (onToggleVideo) onToggleVideo(false);
  }, [displayImages.length, selectedImageIndex, onSelectImage, onToggleVideo]);

  // Touch swipe support for mobile
  const touchStartX = useRef<number>(0);
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    const touchEndX = e.changedTouches[0].clientX;
    const diff = touchStartX.current - touchEndX;
    if (diff > 40) {
      handleNext();
    } else if (diff < -40) {
      handlePrev();
    }
  };

  return (
    <div 
      id="product-image-gallery-section"
      className="w-full bg-white p-2 sm:p-3.5 md:p-0 sm:rounded-t-[32px] md:rounded-none sm:border-x sm:border-t md:border-none border-neutral-100 select-none"
    >
      <div className="flex items-start gap-2 sm:gap-3 md:gap-4 w-full">
        
        {/* ========================================================= */}
        {/* 1. LEFT COLUMN: VERTICAL THUMBNAIL GALLERY                */}
        {/* ========================================================= */}
        <div 
          className="w-13 sm:w-15 md:w-18 lg:w-20 shrink-0 flex flex-col gap-2 sm:gap-2.5 md:gap-3 max-h-[380px] sm:max-h-[460px] md:max-h-[560px] overflow-y-auto no-scrollbar py-0.5"
          onTouchStart={(e) => e.stopPropagation()}
          onTouchMove={(e) => e.stopPropagation()}
        >
          {displayImages.map((img, idx) => {
            const isActive = selectedImageIndex === idx && !isVideoActive;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  onSelectImage(idx);
                  if (onToggleVideo) onToggleVideo(false);
                }}
                className={clsx(
                  "w-13 h-13 sm:w-15 sm:h-15 md:w-18 md:h-18 lg:w-20 lg:h-20 aspect-square rounded-[14px] sm:rounded-[16px] md:rounded-[18px] overflow-hidden p-1 transition-all duration-200 cursor-pointer relative shrink-0 flex items-center justify-center",
                  isActive
                    ? "border-2 border-[#5B46E8] ring-2 ring-[#5B46E8]/20 bg-white shadow-xs scale-[1.02] z-10"
                    : "border border-neutral-200/90 bg-white hover:border-neutral-300 opacity-80 hover:opacity-100"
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
                "w-13 h-13 sm:w-15 sm:h-15 md:w-18 md:h-18 lg:w-20 lg:h-20 aspect-square rounded-[14px] sm:rounded-[16px] md:rounded-[18px] overflow-hidden p-0.5 transition-all duration-200 cursor-pointer relative shrink-0 flex items-center justify-center group",
                isVideoActive
                  ? "border-2 border-[#5B46E8] ring-2 ring-[#5B46E8]/20 bg-white shadow-xs scale-[1.02] z-10"
                  : "border border-neutral-200/90 bg-white hover:border-neutral-300 opacity-80 hover:opacity-100"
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
                />
              ) : (
                <div className="w-full h-full bg-neutral-100 rounded-xl" />
              )}
              <div className="absolute inset-0 flex items-center justify-center bg-black/15 rounded-xl">
                <div className="w-6 h-6 md:w-7 md:h-7 rounded-full bg-[#E11D48] text-white flex items-center justify-center group-hover:scale-110 transition-transform shadow-xs">
                  <Play size={10} className="fill-white translate-x-0.5" />
                </div>
              </div>
            </button>
          )}
        </div>

        {/* ========================================================= */}
        {/* 2. RIGHT/MAIN COLUMN: PHOTO MODE vs VIDEO MODE             */}
        {/* ========================================================= */}
        {isVideoActive && parsedVideo ? (
          <div className="flex-1 min-w-0 flex flex-col items-center">
            {/* 1. Main Video Container: EXACT same outer dimensions & style as Photo Mode */}
            <div 
              className="w-full relative aspect-square rounded-[22px] sm:rounded-[24px] md:rounded-[28px] overflow-hidden bg-[#F9FAFB] border border-neutral-200/50 shadow-xs flex items-center justify-center select-none"
            >
              {/* Upper-Left: Floating "Premium Quality" Badge */}
              <div className="absolute top-2.5 sm:top-3 left-2.5 sm:left-3 z-20 bg-white/95 backdrop-blur-xs px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full shadow-xs border border-neutral-200/60 flex items-center gap-1.5 select-none pointer-events-none">
                <Crown size={12} className="text-[#2563EB] fill-[#2563EB]" />
                <span className="text-[11px] sm:text-xs font-bold text-[#2563EB] tracking-tight whitespace-nowrap">
                  Premium Quality
                </span>
              </div>

              {/* Upper-Right: Compact Circular Share & Wishlist Buttons */}
              <div className="absolute top-2.5 sm:top-3 right-2.5 sm:right-3 z-20 flex items-center gap-1.5 sm:gap-2">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onShare();
                  }}
                  aria-label="Share"
                  className="w-[38px] h-[38px] sm:w-[42px] sm:h-[42px] rounded-full bg-white/95 hover:bg-white text-neutral-700 shadow-xs border border-neutral-200/60 flex items-center justify-center transition-all hover:scale-105 active:scale-95 cursor-pointer"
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
                  className="w-[38px] h-[38px] sm:w-[42px] sm:h-[42px] rounded-full bg-white/95 hover:bg-white text-neutral-700 shadow-xs border border-neutral-200/60 flex items-center justify-center transition-all hover:scale-105 active:scale-95 cursor-pointer"
                  title="উইশলিস্টে যুক্ত করুন"
                >
                  <Heart 
                    size={16} 
                    strokeWidth={2}
                    className={favorited ? "text-rose-500 fill-rose-500" : "text-neutral-700 hover:text-rose-500"} 
                  />
                </button>
              </div>

              {/* Center: Video Player (Original Vertical 9:16 Aspect Ratio, Centered, No Distortion, Responsive) */}
              <div className="relative w-full h-full flex items-center justify-center overflow-hidden">
                {parsedVideo.type === 'youtube' || parsedVideo.type === 'vimeo' ? (
                  <div className="h-full aspect-[9/16] max-w-full flex items-center justify-center relative shadow-xs overflow-hidden rounded-[14px] sm:rounded-[18px] bg-black">
                    <iframe
                      src={`${parsedVideo.embedUrl}${parsedVideo.embedUrl.includes('?') ? '&' : '?'}autoplay=1&controls=1&playsinline=1&rel=0`}
                      title={productName || "Product Video"}
                      className="w-full h-full border-0 select-none"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                      allowFullScreen
                    />
                  </div>
                ) : (
                  <div className="h-full aspect-[9/16] max-w-full flex items-center justify-center relative shadow-xs overflow-hidden rounded-[14px] sm:rounded-[18px] bg-black">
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

            {/* 2. "ছবি দেখুন ⌵" Button (Direct toggle back to Photo Gallery) */}
            <div className="w-full flex justify-center pt-2.5 sm:pt-3">
              <button
                type="button"
                onClick={() => onToggleVideo && onToggleVideo(false)}
                className="bg-[#2D3748] hover:bg-neutral-900 text-white text-xs sm:text-sm font-semibold px-5 sm:px-6 py-2 sm:py-2.5 rounded-full flex items-center gap-1.5 shadow-sm hover:shadow active:scale-95 transition-all cursor-pointer select-none"
                aria-label="ছবির গ্যালারিতে ফিরে যান"
              >
                <span>ছবি দেখুন</span>
                <ChevronDown size={15} className="translate-y-0.5" />
              </button>
            </div>
          </div>
        ) : (
          /* ========================================================= */
          /* PHOTO MODE: EXACT ORIGINAL SPECIFICATIONS (UNTOUCHED)     */
          /* ========================================================= */
          <div 
            className="flex-1 min-w-0 relative aspect-square rounded-[22px] sm:rounded-[24px] md:rounded-[28px] overflow-hidden bg-[#F9FAFB] border border-neutral-200/50 shadow-xs flex items-center justify-center select-none touch-pan-y"
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
          >
            {/* Upper-Left Floating "Premium Quality" Badge */}
            <div className="absolute top-2.5 sm:top-3 left-2.5 sm:left-3 z-20 bg-white/95 backdrop-blur-xs px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full shadow-xs border border-neutral-200/60 flex items-center gap-1.5 select-none pointer-events-none">
              <Crown size={12} className="text-[#2563EB] fill-[#2563EB]" />
              <span className="text-[11px] sm:text-xs font-bold text-[#2563EB] tracking-tight whitespace-nowrap">
                Premium Quality
              </span>
            </div>

            {/* Upper-Right Floating Action Buttons (Share & Wishlist - Compact 42-46px) */}
            <div className="absolute top-2.5 sm:top-3 right-2.5 sm:right-3 z-20 flex items-center gap-1.5 sm:gap-2">
              {/* Share Button */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onShare();
                }}
                aria-label="Share"
                className="w-[42px] h-[42px] sm:w-[44px] sm:h-[44px] rounded-full bg-white/95 backdrop-blur-xs shadow-xs border border-neutral-200/60 flex items-center justify-center text-neutral-600 hover:text-black active:scale-90 transition-all cursor-pointer"
              >
                <Share2 size={16} strokeWidth={2} />
              </button>

              {/* Wishlist Button */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleWishlist();
                }}
                aria-label="Wishlist"
                className="w-[42px] h-[42px] sm:w-[44px] sm:h-[44px] rounded-full bg-white/95 backdrop-blur-xs shadow-xs border border-neutral-200/60 flex items-center justify-center active:scale-90 transition-all cursor-pointer"
              >
                <Heart 
                  size={17} 
                  strokeWidth={2}
                  className={favorited ? "text-rose-500 fill-rose-500" : "text-neutral-600 hover:text-rose-500"} 
                />
              </button>
            </div>

            {/* Left & Right Circular Navigation Arrows (Compact 36–40px) */}
            {displayImages.length > 1 && !isVideoActive && (
              <>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handlePrev();
                  }}
                  aria-label="Previous Image"
                  className="absolute left-2 sm:left-2.5 top-1/2 -translate-y-1/2 z-20 w-[36px] h-[36px] sm:w-[38px] sm:h-[38px] bg-white/95 backdrop-blur-xs shadow-sm border border-neutral-200/60 rounded-full flex items-center justify-center text-neutral-700 hover:text-[#5B46E8] active:scale-90 transition-all cursor-pointer"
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
                  className="absolute right-2 sm:right-2.5 top-1/2 -translate-y-1/2 z-20 w-[36px] h-[36px] sm:w-[38px] sm:h-[38px] bg-white/95 backdrop-blur-xs shadow-sm border border-neutral-200/60 rounded-full flex items-center justify-center text-neutral-700 hover:text-[#5B46E8] active:scale-90 transition-all cursor-pointer"
                >
                  <ChevronRight size={18} strokeWidth={2.2} />
                </button>
              </>
            )}

            {/* Smooth Animated Main Image */}
            <div className="w-full h-full flex items-center justify-center p-3.5 sm:p-5">
              <AnimatePresence mode="wait">
                {activeImage ? (
                  <motion.img
                    key={selectedImageIndex}
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 1.01 }}
                    transition={{ duration: 0.25, ease: "easeOut" }}
                    src={activeImage}
                    alt={productName}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain select-none pointer-events-none drop-shadow-[0_4px_16px_rgba(0,0,0,0.06)]"
                    loading="eager"
                  />
                ) : (
                  <div className="w-full h-full bg-neutral-100 rounded-2xl flex items-center justify-center text-neutral-400 text-xs font-medium">
                    কোন ছবি নেই
                  </div>
                )}
              </AnimatePresence>
            </div>

            {/* Bottom Carousel Indicator Dots */}
            {displayImages.length > 1 && !isVideoActive && (
              <div className="absolute bottom-2.5 sm:bottom-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 select-none">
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
                      "transition-all duration-300 rounded-full cursor-pointer",
                      selectedImageIndex === idx
                        ? "w-4 sm:w-5 h-1.5 bg-[#5B46E8]"
                        : "w-1.5 h-1.5 bg-neutral-300/90 hover:bg-neutral-400"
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
};
