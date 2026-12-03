import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { Product } from '../types';
import { useCartStore } from '../store/useCartStore';
import { useFlyToCart } from '../context/FlyToCartContext';
import { useWishlistStore } from '../store/useWishlistStore';
import { useLanguageStore } from '../store/useLanguageStore';
import { useStoreConfigStore } from '../store/useStoreConfigStore';
import { trackViewContent, trackAddToCart } from '../lib/pixel';
import { 
  ChevronLeft, 
  ChevronRight, 
  Heart, 
  ShoppingBag, 
  Star, 
  Truck, 
  ShieldCheck, 
  X, 
  Ruler, 
  Clock,
  Check,
  MessageCircle,
  Share2,
  Flame,
  Play,
  Video,
  Crown,
  Image as ImageIcon
} from 'lucide-react';
import { motion } from 'motion/react';
import { clsx } from 'clsx';
import { ProductDetailSkeleton } from '../components/ProductDetailSkeleton';
import { ProductReviews } from '../components/ProductReviews';
import { ProductDescription } from '../components/ProductDescription';
import { ProductImageGallery } from '../components/ProductImageGallery';
import SEO from '../components/SEO';
import { calculateDiscount, formatPrice, parseVideoEmbedUrl, getProductCode, getProductPath, getProductShareUrl } from '../utils/productUtils';
import { getColorSwatch } from '../utils/colorUtils';
import { usePublishedProducts, getCachedProductById, fetchSingleProduct } from '../hooks/usePublishedProducts';
import { safeRandomUUID } from '../lib/uuid';

interface RelatedProductsSubComponentProps {
  products: Product[];
  onSelectProduct: (p: Product) => void;
}

const MobileRelatedProducts = React.memo(({ products, onSelectProduct }: RelatedProductsSubComponentProps) => {
  const isWishlisted = useWishlistStore(state => state.isWishlisted);
  const toggleWishlist = useWishlistStore(state => state.toggleWishlist);

  if (products.length === 0) return null;

  return (
    <div className="pt-3 space-y-2.5" style={{ contentVisibility: 'auto', containIntrinsicSize: '1px 160px' }}>
      <div className="flex items-center justify-between">
        <h3 className="text-sm sm:text-base font-black text-neutral-900">
          সম্পর্কিত পণ্য
        </h3>
        <Link to="/shop" className="text-xs font-bold text-[#5B46E8] hover:underline flex items-center">
          <span>সব দেখুন</span>
          <ChevronRight size={14} />
        </Link>
      </div>

      {/* Horizontal Compact Cards Row */}
      <div className="flex gap-2.5 overflow-x-auto hide-scrollbar pb-1 -mx-1 px-1">
        {products.map((item) => {
          const itemId = item.id;
          const itemImg = item.images?.[0] || item.image || '';
          const itemPrice = item.price || 0;
          const itemWishlisted = isWishlisted(itemId);

          return (
            <div
              key={itemId}
              onClick={() => onSelectProduct(item)}
              className="w-[105px] sm:w-[115px] bg-white rounded-xl border border-neutral-200/80 p-1.5 shadow-2xs hover:shadow-xs transition-all cursor-pointer relative group shrink-0"
            >
              {/* Heart on top-right */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  toggleWishlist(itemId);
                }}
                className="absolute top-1.5 right-1.5 z-10 w-5 h-5 rounded-full bg-white/90 shadow-xs flex items-center justify-center text-neutral-400 hover:text-pink-500"
              >
                <Heart size={10} className={itemWishlisted ? "text-pink-500 fill-pink-500" : ""} />
              </button>

              {/* Small Square Image */}
              <div className="w-full aspect-square rounded-lg overflow-hidden bg-[#F8F7FC] mb-1.5 flex items-center justify-center p-1">
                {itemImg ? (
                  <img 
                    src={itemImg} 
                    alt={item.name} 
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover rounded-md group-hover:scale-105 transition-transform" 
                  />
                ) : (
                  <div className="text-[9px] text-neutral-400 font-medium">No image</div>
                )}
              </div>

              {/* Product Name (1 line truncate) */}
              <div className="text-[10px] font-semibold text-neutral-700 truncate text-center mb-0.5 px-0.5">
                {item.name}
              </div>

              {/* Compact Price */}
              <div className="text-[11.5px] font-black text-neutral-900 tracking-tight text-center">
                ৳ {formatPrice(itemPrice)}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
});
MobileRelatedProducts.displayName = 'MobileRelatedProducts';

const DesktopRelatedProducts = React.memo(({ products, onSelectProduct }: RelatedProductsSubComponentProps) => {
  const isWishlisted = useWishlistStore(state => state.isWishlisted);
  const toggleWishlist = useWishlistStore(state => state.toggleWishlist);

  if (products.length === 0) return null;

  return (
    <div className="space-y-4 mb-10" style={{ contentVisibility: 'auto', containIntrinsicSize: '1px 320px' }}>
      <div className="flex items-center justify-between">
        <h3 className="text-xl font-bold text-neutral-900">
          You May Also Like (সম্পর্কিত পণ্য)
        </h3>
        <Link to="/shop" className="text-sm font-bold text-[#5B46E8] hover:underline flex items-center gap-1">
          <span>সব দেখুন</span>
          <ChevronRight size={16} />
        </Link>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 lg:gap-5">
        {products.map((item) => {
          const itemId = item.id;
          const itemImg = item.images?.[0] || item.image || '';
          const itemPrice = item.price || 0;
          const itemWishlisted = isWishlisted(itemId);
          const itemDiscount = calculateDiscount(item) || 0;

          return (
            <div
              key={itemId}
              onClick={() => onSelectProduct(item)}
              className="bg-white rounded-2xl border border-neutral-200/80 p-3 shadow-2xs hover:shadow-md transition-all cursor-pointer relative group flex flex-col justify-between"
            >
              {/* Heart Wishlist Button on top-right */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  toggleWishlist(itemId);
                }}
                className="absolute top-4 right-4 z-10 w-7 h-7 rounded-full bg-white/90 backdrop-blur-xs shadow-xs flex items-center justify-center text-neutral-400 hover:text-pink-500 transition-colors"
                aria-label="Wishlist"
              >
                <Heart size={14} className={itemWishlisted ? "text-pink-500 fill-pink-500" : ""} />
              </button>

              {/* Square Product Image */}
              <div className="w-full aspect-square rounded-xl overflow-hidden bg-[#F8F7FC] mb-2.5 flex items-center justify-center p-2 relative">
                {itemImg ? (
                  <img 
                    src={itemImg} 
                    alt={item.name} 
                    className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300" 
                    loading="lazy"
                    decoding="async"
                  />
                ) : (
                  <div className="text-xs text-neutral-400 font-medium">No image</div>
                )}
              </div>

              {/* Product Name & Pricing */}
              <div className="space-y-1">
                <div className="text-sm font-semibold text-neutral-800 line-clamp-1 group-hover:text-[#5B46E8] transition-colors">
                  {item.name}
                </div>

                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-base font-extrabold text-neutral-950">
                    ৳ {formatPrice(itemPrice)}
                  </span>
                  {item.comparePrice && item.comparePrice > itemPrice && (
                    <span className="text-xs text-neutral-400 line-through">
                      ৳ {formatPrice(item.comparePrice)}
                    </span>
                  )}
                  {itemDiscount > 0 && (
                    <span className="text-[10px] font-bold text-[#FF2D55] bg-[#FFE6EC] px-1.5 py-0.5 rounded-full">
                      {itemDiscount}% off
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
});
DesktopRelatedProducts.displayName = 'DesktopRelatedProducts';

export default function ProductDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { language } = useLanguageStore();
  const { config: storeConfig } = useStoreConfigStore();
  
  // Instant cache lookup for immediate 0ms product rendering
  const initialCachedProduct = useMemo(() => id ? getCachedProductById(id) : null, [id]);
  const [product, setProduct] = useState<Product | null>(() => initialCachedProduct);
  const [loading, setLoading] = useState<boolean>(() => !initialCachedProduct);
  
  // Real Authentic Reviews Summary (No fake 128 / 4.8)
  const [reviewSummary, setReviewSummary] = useState(() => ({
    avgRating: initialCachedProduct?.rating || 0,
    totalCount: initialCachedProduct?.reviewsCount || 0
  }));
  
  // Showcase state
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [isVideoActive, setIsVideoActive] = useState(false);
  const [selectedSize, setSelectedSize] = useState<string>(() => {
    if (!initialCachedProduct) return '';
    const availSizes = (initialCachedProduct.sizeOptions && initialCachedProduct.sizeOptions.length > 0) 
      ? initialCachedProduct.sizeOptions 
      : ((initialCachedProduct as any).sizes && Array.isArray((initialCachedProduct as any).sizes) && (initialCachedProduct as any).sizes.length > 0 ? (initialCachedProduct as any).sizes : []);
    return availSizes[0] || '';
  });
  const [selectedColor, setSelectedColor] = useState<string>(() => {
    if (!initialCachedProduct) return '';
    const availColors = (initialCachedProduct.colorOptions && initialCachedProduct.colorOptions.length > 0) 
      ? initialCachedProduct.colorOptions 
      : ((initialCachedProduct as any).colors && Array.isArray((initialCachedProduct as any).colors) && (initialCachedProduct as any).colors.length > 0 ? (initialCachedProduct as any).colors : []);
    return availColors[0] || '';
  });
  const [quantity, setQuantity] = useState(1);

  // Standard Size Guide Modal
  const [isSizeGuideOpen, setIsSizeGuideOpen] = useState(false);
  const [activeDesktopTab, setActiveDesktopTab] = useState<'details' | 'specs' | 'shipping'>('details');

  const { isWishlisted, toggleWishlist } = useWishlistStore();
  const { animateAddToCart, isCartBouncing } = useFlyToCart();
  const { items: cartItems, addItem, setDirectCheckoutItem } = useCartStore();
  const cartItemCount = useMemo(
    () => cartItems.reduce((total, item) => total + (item.quantity || 1), 0),
    [cartItems]
  );
  const favorited = product ? isWishlisted(product.id) : false;

  const discountPct = calculateDiscount(product) || 0;
  const { products: allPublishedProducts } = usePublishedProducts();

  // Related products exclusively from real published store products
  const relatedProducts = useMemo(() => {
    if (!id || !allPublishedProducts.length) return [];
    return allPublishedProducts.filter(p => p.id !== id).slice(0, 8);
  }, [id, allPublishedProducts]);

  const handleRatingUpdate = useCallback((avgRating: number, totalCount: number) => {
    setReviewSummary(prev => {
      if (prev.avgRating === avgRating && prev.totalCount === totalCount) return prev;
      return { avgRating, totalCount };
    });
  }, []);

  const handleSelectRelatedProduct = useCallback((item: Product) => {
    navigate(getProductPath(item));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [navigate]);

  useEffect(() => {
    let isMounted = true;
    const fetchProduct = async () => {
      if (!id) return;
      
      // 1. If we have product cached in memory/localStorage, show immediately
      const cached = getCachedProductById(id);
      if (cached && isMounted) {
        setProduct(cached);
        setLoading(false);
      } else {
        setLoading(true);
      }

      // 2. Fetch from ultra-fast server single product API
      try {
        const srvProd = await fetchSingleProduct(id);
        if (srvProd && isMounted) {
          setProduct(srvProd);
          setLoading(false);

          if (srvProd.rating !== undefined || srvProd.reviewsCount !== undefined) {
            setReviewSummary({
              avgRating: srvProd.rating || 0,
              totalCount: srvProd.reviewsCount || 0
            });
          }

          const availSizes = (srvProd.sizeOptions && srvProd.sizeOptions.length > 0) 
            ? srvProd.sizeOptions 
            : ((srvProd as any).sizes && Array.isArray((srvProd as any).sizes) && (srvProd as any).sizes.length > 0 ? (srvProd as any).sizes : []);
          if (availSizes.length > 0) {
            setSelectedSize(prev => prev || availSizes[0]);
          }

          const availColors = (srvProd.colorOptions && srvProd.colorOptions.length > 0) 
            ? srvProd.colorOptions 
            : ((srvProd as any).colors && Array.isArray((srvProd as any).colors) && (srvProd as any).colors.length > 0 ? (srvProd as any).colors : []);
          if (availColors.length > 0) {
            setSelectedColor(prev => {
              if (prev && availColors.includes(prev)) return prev;
              const stocks = srvProd.colorStocks;
              if (stocks) {
                const firstInStock = availColors.find(c => (stocks[c] !== undefined ? stocks[c] > 0 : true));
                if (firstInStock) return firstInStock;
              }
              return availColors[0];
            });
          }

          trackViewContent({
            content_name: srvProd.name,
            content_category: srvProd.category,
            content_ids: [srvProd.id],
            value: srvProd.price,
          });
        }
      } catch (srvErr) {
        console.warn("[RareDreams ProductDetail] Server fetch notice:", srvErr);
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchProduct();

    return () => {
      isMounted = false;
    };
  }, [id]);

  // Extract real uploaded images only (Combining main image, images array, and colorImageMap)
  const displayImages = useMemo(() => {
    const list: string[] = [];

    const addUnique = (img: any) => {
      if (img && typeof img === 'string' && img.trim()) {
        const clean = img.trim();
        // Prevent legacy server disk duplication bug (prodId_0.jpg vs prodId_color_0.jpg)
        if (clean.includes('_color_')) {
          const baseVariant = clean.replace('_color_', '_');
          if (list.includes(baseVariant)) return;
        }
        if (!list.includes(clean)) list.push(clean);
      }
    };

    if (product?.image) {
      addUnique(product.image);
    }
    if (product?.images && Array.isArray(product.images)) {
      product.images.forEach(addUnique);
    }
    if (product?.colorImageMap && typeof product.colorImageMap === 'object') {
      Object.values(product.colorImageMap).forEach(addUnique);
    }

    return list;
  }, [product]);

  // Parse product video if available (YouTube / Vimeo / Direct video)
  const parsedVideo = useMemo(() => {
    if (!product?.videoUrl) return null;
    return parseVideoEmbedUrl(product.videoUrl);
  }, [product?.videoUrl]);

  // Keep selected image index safely within range
  useEffect(() => {
    if (selectedImageIndex >= displayImages.length && displayImages.length > 0) {
      setSelectedImageIndex(0);
    }
  }, [displayImages.length, selectedImageIndex]);

  const activeImage = displayImages[selectedImageIndex] || displayImages[0] || product?.image || '';

  // Extract all real specifications provided by admin
  const activeSpecifications = useMemo(() => {
    if (!product) return [];
    const list: { label: string; value: string }[] = [];

    if (product.material?.trim()) {
      list.push({ label: 'ফ্যাব্রিক', value: product.material.trim() });
    }
    if (product.fit?.trim()) {
      list.push({ label: 'ফিট', value: product.fit.trim() });
    }
    if (product.sleeve?.trim()) {
      list.push({ label: 'স্লিভ', value: product.sleeve.trim() });
    }
    if (product.collar?.trim()) {
      list.push({ label: 'কলার', value: product.collar.trim() });
    }
    if (product.pocket?.trim()) {
      list.push({ label: 'পকেট', value: product.pocket.trim() });
    }
    if (product.usage?.trim()) {
      list.push({ label: 'ব্যবহার', value: product.usage.trim() });
    }
    if (product.specifications && Array.isArray(product.specifications)) {
      product.specifications.forEach(spec => {
        if (spec.label && !spec.label.startsWith('__') && spec.label.trim() && spec.value?.trim()) {
          list.push({ label: spec.label.trim(), value: spec.value.trim() });
        }
      });
    }

    return list;
  }, [product]);

  const getColorStock = useCallback((colorName: string): number | null => {
    if (!product || !colorName) return null;
    if (product.colorStocks && typeof product.colorStocks[colorName] === 'number') {
      return product.colorStocks[colorName];
    }
    if (Array.isArray(product.specifications)) {
      const meta = product.specifications.find(s => s.label === '__color_stocks');
      if (meta?.value) {
        try {
          const parsed = JSON.parse(meta.value);
          if (parsed && typeof parsed[colorName] === 'number') return parsed[colorName];
        } catch (e) {}
      }
    }
    return null;
  }, [product]);

  const isColorOutOfStock = useCallback((colorName: string): boolean => {
    if (!colorName) return false;
    const stock = getColorStock(colorName);
    if (stock !== null) {
      return stock <= 0;
    }
    if (product?.inStock === false || (product?.stockQuantity !== undefined && product.stockQuantity <= 0)) {
      return true;
    }
    return false;
  }, [getColorStock, product]);

  const handleColorChange = useCallback((colorName: string, index: number) => {
    setSelectedColor(colorName);
    setIsVideoActive(false);

    // 1. Check if an explicit image URL is mapped for this color
    if (product?.colorImageMap && product.colorImageMap[colorName]) {
      const targetUrl = product.colorImageMap[colorName];
      const foundIdx = displayImages.findIndex(img => img === targetUrl);
      if (foundIdx !== -1) {
        setSelectedImageIndex(foundIdx);
        return;
      }
    }

    // 2. Automatic fallback image switching if image index exists
    if (displayImages.length > index) {
      setSelectedImageIndex(index);
    }
  }, [displayImages, product]);

  const handleSelectImage = useCallback((idx: number) => {
    setSelectedImageIndex(idx);
    setIsVideoActive(false);
    const selectedImgUrl = displayImages[idx];
    if (!selectedImgUrl || !product) return;

    // Check if any color is mapped to this exact image
    if (product.colorImageMap) {
      const match = Object.entries(product.colorImageMap).find(([_, url]) => url === selectedImgUrl);
      if (match && match[0]) {
        setSelectedColor(match[0]);
        return;
      }
    }

    // Fallback: If colors list matches image index
    if (product.colorOptions && product.colorOptions[idx]) {
      setSelectedColor(product.colorOptions[idx]);
    }
  }, [displayImages, product]);

  const handleNextImage = useCallback(() => {
    if (displayImages.length <= 1) return;
    const nextIdx = (selectedImageIndex + 1) % displayImages.length;
    handleSelectImage(nextIdx);
  }, [displayImages.length, selectedImageIndex, handleSelectImage]);

  const handlePrevImage = useCallback(() => {
    if (displayImages.length <= 1) return;
    const prevIdx = (selectedImageIndex - 1 + displayImages.length) % displayImages.length;
    handleSelectImage(prevIdx);
  }, [displayImages.length, selectedImageIndex, handleSelectImage]);

  const galleryTouchStartX = useRef(0);
  const handleTouchStartGallery = (e: React.TouchEvent) => {
    galleryTouchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEndGallery = (e: React.TouchEvent) => {
    const touchEndX = e.changedTouches[0].clientX;
    const diff = galleryTouchStartX.current - touchEndX;
    if (diff > 45) {
      handleNextImage();
    } else if (diff < -45) {
      handlePrevImage();
    }
  };

  const handleAddToCart = useCallback((e?: React.MouseEvent<HTMLElement>) => {
    if (!product) return;
    if (selectedColor && isColorOutOfStock(selectedColor)) {
      alert(`"${selectedColor}" কালারটি বর্তমানে স্টক আউট (Stock Out)। অনুগ্রহ করে অন্য কালার বেছে নিন।`);
      return;
    }
    try {
      trackAddToCart({
        content_name: product.name,
        content_ids: [product.id],
        value: (product.price || 0) * (quantity || 1),
      });
    } catch (err) {
      console.warn("Pixel tracking error:", err);
    }

    const chosenImage = activeImage || displayImages[selectedImageIndex] || product.image;
    
    try {
      if (e) {
        animateAddToCart(product, e, {
          size: selectedSize || undefined,
          color: selectedColor || undefined,
          quantity: quantity || 1,
        });
      } else {
        addItem({
          ...product,
          cartItemId: safeRandomUUID(),
          selectedSize: selectedSize || undefined,
          selectedColor: selectedColor || undefined,
          selectedColorImage: chosenImage,
          quantity: quantity || 1,
        });
      }
    } catch (err) {
      console.warn("Fallback addItem in handleAddToCart:", err);
      addItem({
        ...product,
        cartItemId: safeRandomUUID(),
        selectedSize: selectedSize || undefined,
        selectedColor: selectedColor || undefined,
        selectedColorImage: chosenImage,
        quantity: quantity || 1,
      });
    }
  }, [product, quantity, selectedSize, selectedColor, activeImage, displayImages, selectedImageIndex, animateAddToCart, addItem]);

  const handleBuyNow = useCallback(() => {
    if (!product) return;
    if (selectedColor && isColorOutOfStock(selectedColor)) {
      alert(`"${selectedColor}" কালারটি বর্তমানে স্টক আউট (Stock Out)। অনুগ্রহ করে অন্য কালার বেছে নিন।`);
      return;
    }
    try {
      trackAddToCart({
        content_name: product.name,
        content_ids: [product.id],
        value: (product.price || 0) * (quantity || 1),
      });
    } catch (err) {
      console.warn("Pixel tracking error:", err);
    }

    const chosenImage = activeImage || displayImages[selectedImageIndex] || product.image;

    try {
      const directItem = {
        ...product,
        cartItemId: `direct-${product.id}-${selectedSize || 'default'}-${selectedColor || 'default'}-${Date.now()}`,
        selectedSize: selectedSize || undefined,
        selectedColor: selectedColor || undefined,
        selectedColorImage: chosenImage,
        quantity: quantity || 1,
      };

      setDirectCheckoutItem(directItem);
    } catch (err) {
      console.error("Error setting direct checkout item:", err);
    } finally {
      navigate('/checkout');
    }
  }, [product, quantity, selectedSize, selectedColor, activeImage, displayImages, selectedImageIndex, setDirectCheckoutItem, navigate]);

  const handleWhatsAppOrder = useCallback(() => {
    if (!product) return;
    const rawPhone = storeConfig?.whatsappNumber || storeConfig?.helplineNumber || '+8801712345678';
    const cleanPhone = rawPhone.replace(/[^0-9]/g, '');
    const currentUrl = getProductShareUrl(product);

    const message = `হ্যালো! আমি Rare Dreams থেকে এই প্রোডাক্টটি অর্ডার করতে চাই:
🛍️ প্রোডাক্ট: ${product.name}
💰 মূল্য: ৳${product.price}
${selectedColor ? `🎨 রং: ${selectedColor}\n` : ''}${selectedSize ? `📏 সাইজ: ${selectedSize}\n` : ''}📦 পরিমাণ: ${quantity} টি
🔗 প্রোডাক্ট লিঙ্ক: ${currentUrl}`;

    const waUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
    window.open(waUrl, '_blank', 'noopener,noreferrer');
  }, [product, storeConfig, selectedColor, selectedSize, quantity]);

  const handleShare = useCallback(async () => {
    if (!product) return;
    const shareUrl = getProductShareUrl(product);
    const shareData = {
      title: product.name,
      text: `${product.name} - ৳${product.price}`,
      url: shareUrl,
    };
    if (navigator.share) {
      try {
        await navigator.share(shareData);
      } catch (err) {
        // Ignored if user cancels share dialog
      }
    } else {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(shareUrl);
      }
      alert('প্রোডাক্টের লিংক কপি করা হয়েছে!');
    }
  }, [product]);

  const handleBack = useCallback(() => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate('/shop');
    }
  }, [navigate]);

  const handleGoToCart = useCallback(() => {
    navigate('/cart');
  }, [navigate]);

  // Keep browser URL strictly on clean short code (e.g. /p/RD001) if accessed via legacy ID
  useEffect(() => {
    if (product && id) {
      const properCode = getProductCode(product);
      if (properCode && id !== properCode) {
        navigate(`/p/${properCode}`, { replace: true });
      }
    }
  }, [product, id, navigate]);

  const sizes = useMemo(() => {
    if (product?.sizeOptions && product.sizeOptions.length > 0) return product.sizeOptions;
    if ((product as any)?.sizes && Array.isArray((product as any).sizes) && (product as any).sizes.length > 0) return (product as any).sizes;
    return [];
  }, [product]);

  const colors = useMemo(() => {
    if (product?.colorOptions && product.colorOptions.length > 0) return product.colorOptions;
    if ((product as any)?.colors && Array.isArray((product as any).colors) && (product as any).colors.length > 0) return (product as any).colors;
    return [];
  }, [product]);

  if (loading) {
    return <ProductDetailSkeleton />;
  }

  if (!product) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center p-6 text-center">
        <p className="text-lg font-bold text-neutral-800 mb-4">প্রোডাক্টটি খুঁজে পাওয়া যায়নি</p>
        <button
          onClick={() => navigate('/shop')}
          className="bg-neutral-900 text-white px-6 py-2.5 rounded-xl text-sm font-bold"
        >
          দোকানে ফিরে যান
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F6F5FC] sm:bg-[#ECE9F8] text-neutral-900 pb-28 md:pb-12 font-sans">
      <SEO 
        title={`${product.name} - ৳${product.price.toFixed(0)}`}
        description={product.description?.substring(0, 160) || `Buy ${product.name} online.`}
        image={activeImage}
        type="product"
        price={product.price}
        comparePrice={product.comparePrice}
        currency="BDT"
        rating={reviewSummary.avgRating || undefined}
        reviewCount={reviewSummary.totalCount || undefined}
        sku={getProductCode(product)}
        category={product.category}
        inStock={true}
      />

      {/* ========================================================= */}
      {/* MOBILE LAYOUT (EXACT APPROVED MOBILE DESIGN - FOR < md)   */}
      {/* ========================================================= */}
      <div className="md:hidden max-w-xl mx-auto bg-white">
        
        {/* ========================================================= */}
        {/* PRODUCT IMAGE GALLERY SECTION (Reference Image Match)     */}
        {/* ========================================================= */}
        <ProductImageGallery
          images={displayImages}
          selectedImageIndex={selectedImageIndex}
          onSelectImage={handleSelectImage}
          productName={product.name}
          favorited={favorited}
          onToggleWishlist={() => toggleWishlist(product.id)}
          onShare={handleShare}
          onBack={handleBack}
          onGoToCart={handleGoToCart}
          cartItemCount={cartItemCount}
          isCartBouncing={isCartBouncing}
          parsedVideo={parsedVideo}
          isVideoActive={isVideoActive}
          onToggleVideo={setIsVideoActive}
        />

        {/* ========================================================= */}
        {/* WHITE CARD CONTENT SHEET (Balanced & Clean)               */}
        {/* ========================================================= */}
        <div className="bg-white px-4 pt-3 pb-5 sm:px-6 sm:pb-7 space-y-3.5">
          
          {/* Top Discount Tag (Only if discount exists) */}
          {discountPct > 0 && (
            <div>
              <span className="inline-block bg-[#FFF0E6] text-[#FF6A1A] text-[11px] sm:text-xs font-black px-2.5 py-0.5 rounded-full tracking-wide">
                {discountPct}% ছাড়
              </span>
            </div>
          )}

          {/* Product Title & Material Subtitle */}
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-neutral-900 tracking-tight leading-tight">
              {product.name}
            </h1>
            {product.material && (
              <p className="text-xs sm:text-sm font-medium text-neutral-500 mt-0.5">
                {product.material}
              </p>
            )}
          </div>

          {/* Real Ratings & Reviews */}
          <div className="flex items-center gap-2">
            <div className="flex items-center text-[#F59E0B]">
              {[...Array(5)].map((_, i) => (
                <Star 
                  key={i} 
                  size={15} 
                  className={
                    reviewSummary.avgRating >= i + 1 
                      ? "fill-[#F59E0B] text-[#F59E0B]" 
                      : (reviewSummary.avgRating > i ? "fill-[#F59E0B]/50 text-[#F59E0B]" : "text-neutral-300")
                  } 
                />
              ))}
            </div>
            {reviewSummary.totalCount > 0 ? (
              <>
                <span className="text-xs sm:text-sm font-black text-neutral-800">
                  {reviewSummary.avgRating.toFixed(1)}
                </span>
                <span className="text-xs sm:text-sm font-medium text-neutral-500">
                  ({reviewSummary.totalCount} রিভিউ)
                </span>
              </>
            ) : (
              <span className="text-xs font-medium text-neutral-400">
                (০ রিভিউ - প্রথম রিভিউ দিন)
              </span>
            )}
          </div>

          {/* Pricing Row */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-2xl sm:text-3xl font-black text-[#4F39F6] tracking-tight">
              {formatPrice(product.price || 0)}
            </span>
            {product.comparePrice && product.comparePrice > product.price && (
              <span className="text-sm sm:text-base text-neutral-400 line-through font-semibold">
                {formatPrice(product.comparePrice)}
              </span>
            )}
            {discountPct > 0 && (
              <span className="bg-[#FFE6EC] text-[#FF2D55] text-[10px] sm:text-xs font-black px-2 py-0.5 rounded-full">
                {discountPct}% ছাড়
              </span>
            )}
          </div>

          {/* Product Description Section */}
          <ProductDescription product={product} />

          {/* COLOR SELECTION - PURE CIRCULAR SWATCHES ONLY (NO TEXT BADGES) */}
          {colors.length > 0 && (
            <div className="space-y-1.5 pt-1">
              <div className="text-xs sm:text-sm font-bold text-neutral-900 flex items-center gap-1.5 flex-wrap">
                <span>রং:</span>
                <span className={clsx("font-bold", isColorOutOfStock(selectedColor) ? "text-neutral-500 line-through" : "text-[#5B46E8]")}>
                  {selectedColor}
                </span>
                {isColorOutOfStock(selectedColor) ? (
                  <span className="text-[11px] font-bold text-red-600 bg-red-50 border border-red-200 px-2 py-0.5 rounded-full inline-flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
                    স্টক শেষ (Stock Out)
                  </span>
                ) : (
                  getColorStock(selectedColor) !== null && getColorStock(selectedColor)! <= 5 && (
                    <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                      স্টকে আছে: {getColorStock(selectedColor)}টি
                    </span>
                  )
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                {colors.map((c, idx) => {
                  const isSelected = selectedColor === c;
                  const swatch = getColorSwatch(c);
                  const isOut = isColorOutOfStock(c);
                  return (
                    <button
                      key={c}
                      type="button"
                      title={isOut ? `${c} (স্টক শেষ)` : c}
                      aria-label={isOut ? `${c} (স্টক শেষ)` : c}
                      onClick={() => handleColorChange(c, idx)}
                      className={clsx(
                        "w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center transition-all cursor-pointer relative",
                        isSelected
                          ? "ring-2 ring-offset-2 ring-[#5B46E8] scale-110 shadow-xs"
                          : "hover:scale-105 opacity-90 hover:opacity-100 border border-black/10 shadow-2xs",
                        isOut && "opacity-65"
                      )}
                      style={{ backgroundColor: swatch.hex }}
                    >
                      {isSelected && !isOut && (
                        <Check
                          size={15}
                          strokeWidth={3}
                          className={swatch.isLight ? "text-neutral-900" : "text-white"}
                        />
                      )}
                      {isOut && (
                        <div className="absolute inset-0 flex items-center justify-center overflow-hidden rounded-full pointer-events-none">
                          <div className="w-[140%] h-[2px] bg-red-600/90 rotate-45 rounded-full shadow-2xs" />
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* SIZE SELECTION - ONLY if real sizes are available */}
          {sizes.length > 0 && (
            <div className="space-y-1.5 pt-0.5">
              <div className="flex items-center justify-between">
                <div className="text-xs sm:text-sm font-bold text-neutral-900">
                  সাইজ নির্বাচন করুন: <span className="text-[#5B46E8] font-semibold">{selectedSize}</span>
                </div>
                <button
                  onClick={() => setIsSizeGuideOpen(true)}
                  className="text-xs font-bold text-[#4F39F6] hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <Ruler size={12} />
                  <span>সাইজ গাইড</span>
                </button>
              </div>

              <div className="flex flex-wrap gap-2">
                {sizes.map((sz) => {
                  const isSelected = selectedSize === sz;
                  return (
                    <button
                      key={sz}
                      onClick={() => setSelectedSize(sz)}
                      className={clsx(
                        "min-w-10 h-9 px-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center transition-all cursor-pointer",
                        isSelected
                          ? "border-2 border-[#5B46E8] bg-[#F5F3FF] text-[#5B46E8] shadow-2xs"
                          : "border border-neutral-200 bg-white text-neutral-700 hover:border-neutral-300"
                      )}
                    >
                      {sz}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* INLINE PRODUCT ACTIONS */}
          <div className="hidden md:block space-y-2 pt-2">
            <div className="text-xs sm:text-sm font-bold text-neutral-900">
              পরিমাণ
            </div>

            <div className="grid grid-cols-[88px_1fr_1fr] gap-2.5 items-center">
              {/* Stepper */}
              <div className="h-11 rounded-xl border border-neutral-200 bg-white flex items-center justify-between px-2 shrink-0">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setQuantity((prev) => Math.max(1, prev - 1));
                  }}
                  className="w-7 h-7 rounded-lg flex items-center justify-center text-base font-bold text-neutral-600 hover:bg-neutral-100 active:scale-95 transition-colors cursor-pointer"
                  aria-label="Decrease quantity"
                >
                  −
                </button>
                <span className="font-black text-sm text-neutral-900">{quantity}</span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setQuantity((prev) => Math.min(99, prev + 1));
                  }}
                  className="w-7 h-7 rounded-lg flex items-center justify-center text-base font-bold text-neutral-600 hover:bg-neutral-100 active:scale-95 transition-colors cursor-pointer"
                  aria-label="Increase quantity"
                >
                  +
                </button>
              </div>

              {/* Add to Cart */}
              <button
                type="button"
                onClick={handleAddToCart}
                disabled={Boolean(selectedColor && isColorOutOfStock(selectedColor))}
                className={clsx(
                  "h-11 rounded-xl font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow-sm transition-all whitespace-nowrap px-2",
                  selectedColor && isColorOutOfStock(selectedColor)
                    ? "bg-neutral-200 text-neutral-400 cursor-not-allowed"
                    : "bg-[#6B46C1] hover:bg-[#5B3CC4] active:scale-[0.98] text-white cursor-pointer"
                )}
              >
                <ShoppingBag size={15} strokeWidth={2.4} className="shrink-0" />
                <span className="truncate">কার্টে যোগ করুন</span>
              </button>

              {/* Buy Now (High Conversion Fast Solid Button) */}
              <button
                type="button"
                onClick={handleBuyNow}
                disabled={Boolean(selectedColor && isColorOutOfStock(selectedColor))}
                className={clsx(
                  "relative overflow-hidden h-11 rounded-xl text-white font-black text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-all whitespace-nowrap px-3",
                  selectedColor && isColorOutOfStock(selectedColor)
                    ? "bg-neutral-400 cursor-not-allowed"
                    : "bg-gradient-to-r from-[#FF0844] via-[#FF3B30] to-[#FF6A00] hover:brightness-105 active:scale-[0.98] animate-[buy-now-glow_1.8s_infinite_ease-in-out] cursor-pointer"
                )}
              >
                {!(selectedColor && isColorOutOfStock(selectedColor)) && (
                  <span className="absolute inset-0 -translate-x-full animate-[shimmer-sweep_2.2s_infinite_ease-in-out] bg-gradient-to-r from-transparent via-white/40 to-transparent pointer-events-none" />
                )}
                <Flame size={16} className={selectedColor && isColorOutOfStock(selectedColor) ? "text-neutral-200" : "text-yellow-300 fill-yellow-400 shrink-0 animate-bounce"} />
                <span className="truncate font-black tracking-wide relative z-10">
                  {selectedColor && isColorOutOfStock(selectedColor) ? "এই কালার স্টক শেষ" : "এখনই কিনুন"}
                </span>
              </button>
            </div>
          </div>

          {/* COMPACT & SLEEK PREMIUM WHATSAPP ORDER BUTTON */}
          <div className="pt-0.5 flex justify-center">
            <button
              type="button"
              onClick={handleWhatsAppOrder}
              className="w-full sm:w-auto px-4 h-9 sm:h-9.5 rounded-xl bg-emerald-50 hover:bg-emerald-100/90 border border-emerald-500/30 active:scale-[0.98] text-emerald-800 font-bold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-2xs"
            >
              <MessageCircle size={15} className="text-emerald-600 fill-emerald-600" />
              <span>হোয়াটসঅ্যাপে অর্ডার করুন</span>
            </button>
          </div>

          {/* VALUE PROPOSITION / TRUST CARDS */}
          <div className="grid grid-cols-3 gap-1.5 bg-[#FAF9FF] border border-purple-100/70 rounded-2xl p-3 mt-3">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-full bg-purple-100/80 flex items-center justify-center shrink-0">
                <Truck size={15} className="text-[#5B46E8]" />
              </div>
              <div className="min-w-0">
                <div className="text-[11px] font-black text-neutral-900 leading-tight truncate">ফ্রি ডেলিভারি</div>
                <div className="text-[9.5px] font-medium text-neutral-500 truncate">৳ ৯৯৯+ অর্ডারে</div>
              </div>
            </div>

            <div className="flex items-center gap-2 border-x border-purple-100/80 px-1.5">
              <div className="w-7 h-7 rounded-full bg-purple-100/80 flex items-center justify-center shrink-0">
                <Clock size={15} className="text-[#5B46E8]" />
              </div>
              <div className="min-w-0">
                <div className="text-[11px] font-black text-neutral-900 leading-tight truncate">৭ দিন রিটার্ন</div>
                <div className="text-[9.5px] font-medium text-neutral-500 truncate">সহজ পলিসি</div>
              </div>
            </div>

            <div className="flex items-center gap-2 pl-1">
              <div className="w-7 h-7 rounded-full bg-pink-100/80 flex items-center justify-center shrink-0">
                <ShieldCheck size={15} className="text-[#E11D48]" />
              </div>
              <div className="min-w-0">
                <div className="text-[11px] font-black text-neutral-900 leading-tight truncate">নিরাপদ পেমেন্ট</div>
                <div className="text-[9.5px] font-medium text-neutral-500 truncate">১০০% লেনদেন</div>
              </div>
            </div>
          </div>

          {/* ========================================================= */}
          {/* PRODUCT VIDEO SHOWCASE (IF AVAILABLE)                     */}
          {/* ========================================================= */}
          {parsedVideo && (
            <div className="bg-gradient-to-br from-neutral-900 via-neutral-950 to-neutral-900 rounded-2xl border border-neutral-800 p-4 sm:p-5 mt-3 text-white space-y-3 shadow-lg">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-red-600/90 flex items-center justify-center">
                    <Video size={16} className="text-white" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-white">
                      প্রোডাক্ট ভিডিও
                    </h3>
                    <p className="text-[10px] text-neutral-400">
                      পণ্যটির আসল লুক ও ব্যবহার দেখতে ভিডিওটি প্লে করুন
                    </p>
                  </div>
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-red-500/20 text-red-400 border border-red-500/30">
                  {parsedVideo.type === 'youtube' ? 'YouTube' : parsedVideo.type === 'vimeo' ? 'Vimeo' : 'HD Video'}
                </span>
              </div>

              <div className="w-full aspect-video rounded-xl overflow-hidden bg-black border border-neutral-700 shadow-md">
                {parsedVideo.type === 'youtube' || parsedVideo.type === 'vimeo' ? (
                  <iframe
                    src={parsedVideo.embedUrl}
                    title={product?.name || "Product Video Player"}
                    className="w-full h-full border-0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                  />
                ) : (
                  <video
                    src={parsedVideo.embedUrl}
                    controls
                    playsInline
                    className="w-full h-full object-contain bg-black"
                  >
                    আপনার ব্রাউজারে ভিডিও প্লেব্যাক সাপোর্ট নেই।
                  </video>
                )}
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* PRODUCT DETAILS TABLE - RENDERED FROM REAL ADMIN SPECS    */}
          {/* ========================================================= */}
          {activeSpecifications.length > 0 && (
            <div className="bg-[#FAF9FF] rounded-2xl border border-neutral-200/70 p-4 sm:p-5 mt-3 space-y-2.5">
              <h3 className="text-sm font-black text-neutral-900">
                প্রোডাক্ট ডিটেইলস
              </h3>

              <div className="divide-y divide-neutral-200/60 text-xs">
                {activeSpecifications.map((spec, idx) => (
                  <div key={idx} className="flex justify-between py-2 items-center">
                    <span className="text-neutral-500 font-medium">{spec.label}</span>
                    <span className="font-bold text-neutral-900 text-right max-w-[65%]">{spec.value}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* RELATED PRODUCTS (REAL PUBLISHED STORE PRODUCTS ONLY)     */}
          {/* ========================================================= */}
          <MobileRelatedProducts 
            products={relatedProducts} 
            onSelectProduct={handleSelectRelatedProduct} 
          />

          {/* ========================================================= */}
          {/* REVIEWS COMPONENT (GENUINE FIRESTORE DATA)                */}
          {/* ========================================================= */}
          <div className="pt-4 border-t border-neutral-100" style={{ contentVisibility: 'auto', containIntrinsicSize: '1px 350px' }}>
            <ProductReviews 
              productId={product.id} 
              productName={product.name} 
              onRatingUpdate={handleRatingUpdate}
            />
          </div>
        </div>
      </div>

      {/* ========================================================= */}
      {/* DESKTOP & TABLET RESPONSIVE LAYOUT (MATCHING REFERENCE)   */}
      {/* ========================================================= */}
      <div className="hidden md:block w-full max-w-[1240px] xl:max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-4 lg:py-6">
        
        {/* 1. COMPACT DESKTOP BREADCRUMB */}
        <nav className="flex items-center gap-2 text-xs text-neutral-500 mb-5 select-none" aria-label="Breadcrumb">
          <Link to="/" className="hover:text-black transition-colors">Home</Link>
          <ChevronRight size={13} className="text-neutral-400" />
          {product.category && (
            <>
              <Link to={`/category/${encodeURIComponent(product.category)}`} className="hover:text-black transition-colors capitalize">
                {product.category}
              </Link>
              <ChevronRight size={13} className="text-neutral-400" />
            </>
          )}
          {product.subcategory && (
            <>
              <span className="text-neutral-600 capitalize">{product.subcategory}</span>
              <ChevronRight size={13} className="text-neutral-400" />
            </>
          )}
          <span className="text-neutral-900 font-semibold truncate max-w-[280px] lg:max-w-[420px]">
            {product.name}
          </span>
        </nav>

        {/* 2. MAIN TWO-COLUMN PRODUCT CARD CONTAINER */}
        <div className="grid grid-cols-12 gap-8 xl:gap-12 items-start bg-white rounded-3xl p-6 xl:p-8 border border-neutral-200/70 shadow-xs mb-8">
          
          {/* LEFT COLUMN: PRODUCT IMAGE GALLERY (~55% width) */}
          <div className="col-span-12 md:col-span-7 xl:col-span-7">
            <ProductImageGallery
              images={displayImages}
              selectedImageIndex={selectedImageIndex}
              onSelectImage={handleSelectImage}
              productName={product.name}
              favorited={favorited}
              onToggleWishlist={() => toggleWishlist(product.id)}
              onShare={handleShare}
              parsedVideo={parsedVideo}
              isVideoActive={isVideoActive}
              onToggleVideo={setIsVideoActive}
            />
          </div>

          {/* RIGHT COLUMN: PRODUCT INFO & PURCHASE CONTROLS (~45% width) */}
          <div className="col-span-12 md:col-span-5 xl:col-span-5 space-y-4">
            
            {/* Badges Row: Premium Quality & Discount */}
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[#EEF4FF] text-[#2563EB] border border-[#D0E2FF]">
                <Crown size={13} className="fill-[#2563EB]" /> Premium Quality
              </span>
              {discountPct > 0 && (
                <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-[#FFF0E6] text-[#FF6A1A]">
                  {discountPct}% ছাড়
                </span>
              )}
            </div>

            {/* Product Title */}
            <div>
              <h1 className="text-2xl xl:text-3xl font-extrabold text-neutral-900 tracking-tight leading-tight">
                {product.name}
              </h1>
              {product.material && (
                <p className="text-sm font-medium text-neutral-500 mt-1">
                  উপাদান: {product.material}
                </p>
              )}
            </div>

            {/* Ratings & Review summary */}
            <div className="flex items-center gap-2">
              <div className="flex items-center text-[#F59E0B]">
                {[...Array(5)].map((_, i) => (
                  <Star 
                    key={i} 
                    size={16} 
                    className={
                      reviewSummary.avgRating >= i + 1 
                        ? "fill-[#F59E0B] text-[#F59E0B]" 
                        : (reviewSummary.avgRating > i ? "fill-[#F59E0B]/50 text-[#F59E0B]" : "text-neutral-300")
                    } 
                  />
                ))}
              </div>
              {reviewSummary.totalCount > 0 ? (
                <span className="text-sm font-bold text-neutral-800">
                  {reviewSummary.avgRating.toFixed(1)} <span className="text-neutral-500 font-normal">({reviewSummary.totalCount} রিভিউ)</span>
                </span>
              ) : (
                <span className="text-xs font-medium text-neutral-400">
                  (০ রিভিউ - প্রথম রিভিউ দিন)
                </span>
              )}
            </div>

            {/* Pricing Section */}
            <div className="flex items-baseline gap-3 pt-1">
              <span className="text-3xl xl:text-4xl font-extrabold text-[#4F39F6] tracking-tight">
                {formatPrice(product.price || 0)}
              </span>
              {product.comparePrice && product.comparePrice > product.price && (
                <span className="text-lg text-neutral-400 line-through font-semibold">
                  {formatPrice(product.comparePrice)}
                </span>
              )}
              {discountPct > 0 && (
                <span className="bg-[#FFE6EC] text-[#FF2D55] text-xs font-black px-2.5 py-1 rounded-full">
                  {discountPct}% ছাড়
                </span>
              )}
            </div>

            <div className="border-t border-neutral-100 my-2" />

            {/* Colour Variant Selection */}
            {colors.length > 0 && (
              <div className="space-y-2">
                <div className="text-sm font-bold text-neutral-900 flex items-center gap-1.5 flex-wrap">
                  <span>Colour / রং:</span>
                  <span className={clsx("font-bold", isColorOutOfStock(selectedColor) ? "text-neutral-500 line-through" : "text-[#5B46E8]")}>
                    {selectedColor}
                  </span>
                  {isColorOutOfStock(selectedColor) ? (
                    <span className="text-[11px] font-bold text-red-600 bg-red-50 border border-red-200 px-2 py-0.5 rounded-full inline-flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
                      স্টক শেষ (Stock Out)
                    </span>
                  ) : (
                    getColorStock(selectedColor) !== null && getColorStock(selectedColor)! <= 5 && (
                      <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                        স্টকে আছে: {getColorStock(selectedColor)}টি
                      </span>
                    )
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  {colors.map((c, idx) => {
                    const isSelected = selectedColor === c;
                    const swatch = getColorSwatch(c);
                    const isOut = isColorOutOfStock(c);
                    return (
                      <button
                        key={c}
                        type="button"
                        title={isOut ? `${c} (স্টক শেষ)` : c}
                        aria-label={isOut ? `${c} (স্টক শেষ)` : c}
                        onClick={() => handleColorChange(c, idx)}
                        className={clsx(
                          "w-9 h-9 rounded-full flex items-center justify-center transition-all cursor-pointer relative",
                          isSelected
                            ? "ring-2 ring-offset-2 ring-[#5B46E8] scale-110 shadow-xs"
                            : "hover:scale-105 opacity-90 hover:opacity-100 border border-black/10 shadow-2xs",
                          isOut && "opacity-65"
                        )}
                        style={{ backgroundColor: swatch.hex }}
                      >
                        {isSelected && !isOut && (
                          <Check
                            size={16}
                            strokeWidth={3}
                            className={swatch.isLight ? "text-neutral-900" : "text-white"}
                          />
                        )}
                        {isOut && (
                          <div className="absolute inset-0 flex items-center justify-center overflow-hidden rounded-full pointer-events-none">
                            <div className="w-[140%] h-[2px] bg-red-600/90 rotate-45 rounded-full shadow-2xs" />
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Size Variant Selection */}
            {sizes.length > 0 && (
              <div className="space-y-2 pt-1">
                <div className="flex items-center justify-between">
                  <div className="text-sm font-bold text-neutral-900">
                    সাইজ: <span className="text-[#5B46E8] font-semibold">{selectedSize}</span>
                  </div>
                  <button
                    onClick={() => setIsSizeGuideOpen(true)}
                    className="text-xs font-bold text-[#4F39F6] hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <Ruler size={13} />
                    <span>সাইজ গাইড</span>
                  </button>
                </div>
                <div className="flex flex-wrap gap-2.5">
                  {sizes.map((sz) => {
                    const isSelected = selectedSize === sz;
                    return (
                      <button
                        key={sz}
                        onClick={() => setSelectedSize(sz)}
                        className={clsx(
                          "min-w-12 h-10 px-3.5 rounded-xl text-sm font-bold flex items-center justify-center transition-all cursor-pointer",
                          isSelected
                            ? "border-2 border-[#5B46E8] bg-[#F5F3FF] text-[#5B46E8] shadow-2xs"
                            : "border border-neutral-200 bg-white text-neutral-700 hover:border-neutral-300"
                        )}
                      >
                        {sz}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Quantity Selector */}
            <div className="space-y-2 pt-1">
              <div className="text-sm font-bold text-neutral-900">পরিমাণ (Quantity)</div>
              <div className="h-11 w-32 rounded-xl border border-neutral-200 bg-white flex items-center justify-between px-3">
                <button
                  type="button"
                  onClick={() => setQuantity((prev) => Math.max(1, prev - 1))}
                  className="w-7 h-7 rounded-lg flex items-center justify-center text-base font-bold text-neutral-600 hover:bg-neutral-100 active:scale-95 transition-colors cursor-pointer"
                  aria-label="Decrease quantity"
                >
                  −
                </button>
                <span className="font-bold text-base text-neutral-900">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((prev) => Math.min(99, prev + 1))}
                  className="w-7 h-7 rounded-lg flex items-center justify-center text-base font-bold text-neutral-600 hover:bg-neutral-100 active:scale-95 transition-colors cursor-pointer"
                  aria-label="Increase quantity"
                >
                  +
                </button>
              </div>
            </div>

            {/* Action Buttons: Add to Cart & Buy Now */}
            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                onClick={handleAddToCart}
                disabled={Boolean(selectedColor && isColorOutOfStock(selectedColor))}
                className={clsx(
                  "h-12 rounded-xl font-bold text-sm flex items-center justify-center gap-2 shadow-sm transition-all",
                  selectedColor && isColorOutOfStock(selectedColor)
                    ? "bg-neutral-200 text-neutral-400 cursor-not-allowed"
                    : "bg-[#6B46C1] hover:bg-[#5B3CC4] active:scale-[0.98] text-white cursor-pointer"
                )}
              >
                <ShoppingBag size={18} strokeWidth={2.4} />
                <span>কার্টে যোগ করুন</span>
              </button>

              <button
                type="button"
                onClick={handleBuyNow}
                disabled={Boolean(selectedColor && isColorOutOfStock(selectedColor))}
                className={clsx(
                  "relative overflow-hidden h-12 rounded-xl text-white font-black text-sm flex items-center justify-center gap-2 shadow-md transition-all",
                  selectedColor && isColorOutOfStock(selectedColor)
                    ? "bg-neutral-400 cursor-not-allowed"
                    : "bg-gradient-to-r from-[#FF0844] via-[#FF3B30] to-[#FF6A00] hover:brightness-105 active:scale-[0.98] cursor-pointer"
                )}
              >
                <Flame size={18} className={selectedColor && isColorOutOfStock(selectedColor) ? "text-neutral-200" : "text-yellow-300 fill-yellow-400 animate-bounce"} />
                <span className="font-black tracking-wide">
                  {selectedColor && isColorOutOfStock(selectedColor) ? "এই কালার স্টক শেষ" : "এখনই কিনুন"}
                </span>
              </button>
            </div>

            {/* WhatsApp Order Button */}
            <button
              type="button"
              onClick={handleWhatsAppOrder}
              className="w-full h-10 rounded-xl bg-emerald-50 hover:bg-emerald-100/90 border border-emerald-500/30 text-emerald-800 font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all cursor-pointer shadow-2xs"
            >
              <MessageCircle size={17} className="text-emerald-600 fill-emerald-600" />
              <span>হোয়াটসঅ্যাপে সরাসরি অর্ডার করুন</span>
            </button>

            {/* 3 Reassurance blocks */}
            <div className="grid grid-cols-3 gap-2 bg-[#FAF9FF] border border-purple-100/70 rounded-2xl p-3.5 pt-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-purple-100/80 flex items-center justify-center shrink-0">
                  <Truck size={16} className="text-[#5B46E8]" />
                </div>
                <div>
                  <div className="text-xs font-bold text-neutral-900 leading-tight">ক্যাশ অন ডেলিভারি</div>
                  <div className="text-[11px] text-neutral-500">পণ্য পেয়ে পরিশোধ</div>
                </div>
              </div>

              <div className="flex items-center gap-2.5 border-x border-purple-100/80 px-2">
                <div className="w-8 h-8 rounded-full bg-purple-100/80 flex items-center justify-center shrink-0">
                  <Clock size={16} className="text-[#5B46E8]" />
                </div>
                <div>
                  <div className="text-xs font-bold text-neutral-900 leading-tight">৭ দিন রিটার্ন</div>
                  <div className="text-[11px] text-neutral-500">সহজ এক্সচেঞ্জ</div>
                </div>
              </div>

              <div className="flex items-center gap-2.5 pl-1">
                <div className="w-8 h-8 rounded-full bg-pink-100/80 flex items-center justify-center shrink-0">
                  <ShieldCheck size={16} className="text-[#E11D48]" />
                </div>
                <div>
                  <div className="text-xs font-bold text-neutral-900 leading-tight">১০০% নিরাপদ</div>
                  <div className="text-[11px] text-neutral-500">সুরক্ষিত পেমেন্ট</div>
                </div>
              </div>
            </div>

          </div>
        </div>

        {/* 3. PRODUCT DESCRIPTION & DETAILS TABS SECTION */}
        <div className="bg-white rounded-3xl p-6 xl:p-8 border border-neutral-200/70 shadow-xs mb-10">
          {/* Tabs Navigation Header */}
          <div className="flex items-center gap-8 border-b border-neutral-200 pb-3 mb-6">
            <button
              onClick={() => setActiveDesktopTab('details')}
              className={`text-base font-bold pb-3 -mb-3.5 transition-all relative cursor-pointer ${
                activeDesktopTab === 'details'
                  ? 'text-[#5B46E8] border-b-2 border-[#5B46E8]'
                  : 'text-neutral-500 hover:text-neutral-900'
              }`}
            >
              Product Details (পণ্যের বিবরণ)
            </button>
            {activeSpecifications.length > 0 && (
              <button
                onClick={() => setActiveDesktopTab('specs')}
                className={`text-base font-bold pb-3 -mb-3.5 transition-all relative cursor-pointer ${
                  activeDesktopTab === 'specs'
                    ? 'text-[#5B46E8] border-b-2 border-[#5B46E8]'
                    : 'text-neutral-500 hover:text-neutral-900'
                }`}
              >
                Specifications (স্পেসিফিকেশন)
              </button>
            )}
            <button
              onClick={() => setActiveDesktopTab('shipping')}
              className={`text-base font-bold pb-3 -mb-3.5 transition-all relative cursor-pointer ${
                activeDesktopTab === 'shipping'
                  ? 'text-[#5B46E8] border-b-2 border-[#5B46E8]'
                  : 'text-neutral-500 hover:text-neutral-900'
              }`}
            >
              Delivery & Returns (ডেলিভারি ও রিটার্ন)
            </button>
          </div>

          {/* Active Tab Content */}
          <div>
            {activeDesktopTab === 'details' && (
              <div className="space-y-6">
                <div className="text-neutral-700 leading-relaxed whitespace-pre-line text-sm md:text-base">
                  {product.description || 'পণ্যের বিস্তারিত বিবরণ শীঘ্রই যুক্ত করা হবে।'}
                </div>
                
                {/* Desktop Product Video Demo (if available) */}
                {parsedVideo && (
                  <div className="mt-6 pt-6 border-t border-neutral-100">
                    <h4 className="text-sm font-bold text-neutral-900 mb-3 flex items-center gap-2">
                      <Video size={16} className="text-rose-500" /> প্রোডাক্ট ভিডিও ডেমো
                    </h4>
                    <div className="max-w-2xl aspect-video rounded-2xl overflow-hidden bg-black border border-neutral-200 shadow-xs">
                      {parsedVideo.type === 'youtube' || parsedVideo.type === 'vimeo' ? (
                        <iframe
                          src={parsedVideo.embedUrl}
                          title={product.name}
                          className="w-full h-full border-0"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                          allowFullScreen
                        />
                      ) : (
                        <video src={parsedVideo.embedUrl} controls className="w-full h-full object-contain" />
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeDesktopTab === 'specs' && activeSpecifications.length > 0 && (
              <div className="max-w-2xl divide-y divide-neutral-100 border border-neutral-200/80 rounded-2xl overflow-hidden">
                {activeSpecifications.map((spec, idx) => (
                  <div key={idx} className="flex justify-between py-3 px-4 bg-white even:bg-neutral-50/50 text-sm">
                    <span className="text-neutral-500 font-medium">{spec.label}</span>
                    <span className="font-bold text-neutral-900">{spec.value}</span>
                  </div>
                ))}
              </div>
            )}

            {activeDesktopTab === 'shipping' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-3xl text-sm">
                <div className="bg-neutral-50 rounded-2xl p-4 border border-neutral-200/80 space-y-2">
                  <div className="font-bold text-neutral-900 flex items-center gap-2">
                    <Truck size={16} className="text-[#5B46E8]" /> ডেলিভারি নিয়মাবলী
                  </div>
                  <p className="text-neutral-600 leading-relaxed text-xs sm:text-sm">
                    • ঢাকা সিটির ভিতরে: ২৪–৪৮ ঘণ্টার মধ্যে ডেলিভারি (চার্জ ৭০ টাকা)।<br />
                    • ঢাকা সিটির বাইরে: ৩–৫ কার্যদিবসের মধ্যে ডেলিভারি (চার্জ ১৩০ টাকা)।<br />
                    • হোম ডেলিভারি এবং ক্যাশ অন ডেলিভারি (COD) সুবিধা রয়েছে।
                  </p>
                </div>
                <div className="bg-neutral-50 rounded-2xl p-4 border border-neutral-200/80 space-y-2">
                  <div className="font-bold text-neutral-900 flex items-center gap-2">
                    <Clock size={16} className="text-[#5B46E8]" /> রিটার্ন ও এক্সচেঞ্জ পলিসি
                  </div>
                  <p className="text-neutral-600 leading-relaxed text-xs sm:text-sm">
                    • পণ্য হাতে পাওয়ার পর ৭ দিনের মধ্যে সহজ এক্সচেঞ্জ সুবিধা পাবেন।<br />
                    • পণ্যে ত্রুটি বা সাইজ সমস্যা থাকলে আমাদের হেল্পলাইনে অথবা হোয়াটসঅ্যাপে যোগাযোগ করুন।
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* 4. RELATED PRODUCTS GRID (4-5 PER ROW ON DESKTOP) */}
        <DesktopRelatedProducts 
          products={relatedProducts} 
          onSelectProduct={handleSelectRelatedProduct} 
        />

        {/* 5. CUSTOMER REVIEWS (GENUINE FULL-WIDTH DESKTOP SECTION) */}
        <div className="bg-white rounded-3xl p-6 xl:p-8 border border-neutral-200/70 shadow-xs mb-10" style={{ contentVisibility: 'auto', containIntrinsicSize: '1px 450px' }}>
          <ProductReviews 
            productId={product.id} 
            productName={product.name} 
            onRatingUpdate={handleRatingUpdate}
          />
        </div>

      </div>

      {/* STANDARD SIZE GUIDE MODAL (PORTALIZED FOR PERFECT CENTERING ABOVE ALL BARS) */}
      {isSizeGuideOpen && typeof document !== 'undefined' && document.body && createPortal(
        <div 
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsSizeGuideOpen(false);
          }}
          className="fixed inset-0 z-[1050] flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs animate-in fade-in duration-200"
        >
          <div className="bg-white rounded-3xl max-w-md w-full p-5 sm:p-7 shadow-2xl relative max-h-[85vh] overflow-y-auto animate-in zoom-in-95 duration-200">
            <button
              onClick={() => setIsSizeGuideOpen(false)}
              className="absolute top-4 right-4 p-2 text-neutral-400 hover:text-black rounded-full hover:bg-neutral-100 transition-colors cursor-pointer"
              aria-label="Close modal"
            >
              <X size={20} />
            </button>
            <div className="flex items-center space-x-2 text-[#5B46E8] mb-2.5">
              <Ruler size={18} />
              <span className="text-xs sm:text-sm font-bold uppercase tracking-wider">সাইজ গাইড</span>
            </div>
            <h3 className="text-lg sm:text-xl font-bold text-neutral-900 mb-1.5">সাইজ মেজারমেন্ট চার্ট</h3>
            <p className="text-xs text-neutral-500 mb-3.5">আপনার সঠিক মাপ অনুযায়ী সাইজ পছন্দ করুন (ইঞ্চি):</p>
            
            <div className="border border-neutral-200 rounded-2xl overflow-hidden mb-4">
              <table className="w-full text-xs text-center divide-y divide-neutral-200">
                <thead className="bg-neutral-50 text-neutral-700 font-bold">
                  <tr>
                    <th className="py-2.5 px-2.5 text-left">সাইজ</th>
                    <th className="py-2.5 px-2">চেস্ট (বুক)</th>
                    <th className="py-2.5 px-2">লম্বা</th>
                    <th className="py-2.5 px-2">হাতা</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100 text-neutral-800 font-medium">
                  <tr>
                    <td className="py-2 px-2.5 text-left font-bold">S (৩৮)</td>
                    <td className="py-2 px-2">৩৮"</td>
                    <td className="py-2 px-2">২৮"</td>
                    <td className="py-2 px-2">২৩"</td>
                  </tr>
                  <tr className="bg-neutral-50/50">
                    <td className="py-2 px-2.5 text-left font-bold">M (৪০)</td>
                    <td className="py-2 px-2">৪০"</td>
                    <td className="py-2 px-2">২৯"</td>
                    <td className="py-2 px-2">২৪"</td>
                  </tr>
                  <tr>
                    <td className="py-2 px-2.5 text-left font-bold">L (৪২)</td>
                    <td className="py-2 px-2">৪২"</td>
                    <td className="py-2 px-2">৩০"</td>
                    <td className="py-2 px-2">২৫"</td>
                  </tr>
                  <tr className="bg-neutral-50/50">
                    <td className="py-2 px-2.5 text-left font-bold">XL (৪৪)</td>
                    <td className="py-2 px-2">৪৪"</td>
                    <td className="py-2 px-2">৩১"</td>
                    <td className="py-2 px-2">২৫.৫"</td>
                  </tr>
                  <tr>
                    <td className="py-2 px-2.5 text-left font-bold">XXL (৪৬)</td>
                    <td className="py-2 px-2">৪৬"</td>
                    <td className="py-2 px-2">৩২"</td>
                    <td className="py-2 px-2">২৬"</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <button
              type="button"
              onClick={() => setIsSizeGuideOpen(false)}
              className="w-full bg-[#5B46E8] hover:bg-[#4F39F6] text-white py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer"
            >
              বন্ধ করুন
            </button>
          </div>
        </div>,
        document.body
      )}

      {/* ========================================================= */}
      {/* FLOATING HIGH-CONVERSION MOBILE ACTION BAR (ALWAYS IN VIEW) */}
      {/* ========================================================= */}
      {typeof document !== 'undefined' && document.body && createPortal(
        <div 
          id="product-mobile-action-bar"
          className="md:hidden fixed bottom-4 left-4 right-4 z-[9999] bg-white border border-neutral-200/80 rounded-2xl shadow-2xl p-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))]"
        >
          <div className="max-w-md mx-auto flex items-center gap-2">
            
            {/* Stepper with clean, solid, high-contrast styling */}
            <div className="h-11 rounded-xl bg-neutral-100 border border-neutral-300/90 flex items-center justify-between px-2 shrink-0 min-w-[86px]">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setQuantity((prev) => Math.max(1, prev - 1));
                }}
                className="w-7 h-7 rounded-lg flex items-center justify-center text-base font-black text-neutral-700 hover:bg-white active:scale-90 transition-all cursor-pointer"
                aria-label="Decrease quantity"
              >
                −
              </button>
              <span className="font-black text-sm text-neutral-950 px-1">{quantity}</span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setQuantity((prev) => Math.min(99, prev + 1));
                }}
                className="w-7 h-7 rounded-lg flex items-center justify-center text-base font-black text-neutral-700 hover:bg-white active:scale-90 transition-all cursor-pointer"
                aria-label="Increase quantity"
              >
                +
              </button>
            </div>

            {/* Add to Cart CTA */}
            <button
              type="button"
              onClick={(e) => handleAddToCart(e)}
              disabled={Boolean(selectedColor && isColorOutOfStock(selectedColor))}
              className={clsx(
                "flex-1 h-11 rounded-xl font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow-sm transition-all whitespace-nowrap px-2",
                selectedColor && isColorOutOfStock(selectedColor)
                  ? "bg-neutral-200 text-neutral-400 cursor-not-allowed"
                  : "bg-[#6B46C1] hover:bg-[#5B3CC4] active:scale-[0.98] text-white cursor-pointer"
              )}
            >
              <ShoppingBag size={16} strokeWidth={2.4} className="shrink-0" />
              <span className="truncate">কার্টে যোগ করুন</span>
            </button>

            {/* Buy Now CTA */}
            <button
              type="button"
              onClick={handleBuyNow}
              disabled={Boolean(selectedColor && isColorOutOfStock(selectedColor))}
              className={clsx(
                "relative overflow-hidden flex-1 h-11 rounded-xl text-white font-black text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-all whitespace-nowrap px-2",
                selectedColor && isColorOutOfStock(selectedColor)
                  ? "bg-neutral-400 cursor-not-allowed"
                  : "bg-gradient-to-r from-[#FF0844] via-[#FF3B30] to-[#FF6A00] hover:brightness-105 active:scale-[0.98] animate-[buy-now-glow_1.8s_infinite_ease-in-out] cursor-pointer"
              )}
            >
              {!(selectedColor && isColorOutOfStock(selectedColor)) && (
                <span className="absolute inset-0 -translate-x-full animate-[shimmer-sweep_2.2s_infinite_ease-in-out] bg-gradient-to-r from-transparent via-white/40 to-transparent pointer-events-none" />
              )}
              <Flame size={16} className={selectedColor && isColorOutOfStock(selectedColor) ? "text-neutral-200" : "text-yellow-300 fill-yellow-400 shrink-0 animate-bounce"} />
              <span className="truncate font-black tracking-wide relative z-10">
                {selectedColor && isColorOutOfStock(selectedColor) ? "স্টক শেষ" : "এখনই কিনুন"}
              </span>
            </button>

          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
