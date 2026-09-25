import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ArrowRight, 
  Truck, 
  RotateCcw, 
  ShieldCheck, 
  CreditCard, 
  Sparkles, 
  Users, 
  Headphones,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Product } from '../types';
import { ProductCard } from '../components/ProductCard';
import { ProductSkeleton } from '../components/ProductSkeleton';
import { DEFAULT_HERO_SLIDES, BannerSlide } from './admin/AdminSettings';
import { useCategoryStore, DEFAULT_CATEGORY_BANNERS, normalizeCategoryTitle } from '../store/useCategoryStore';
import { useLanguageStore, translateCategory } from '../store/useLanguageStore';
import SEO from '../components/SEO';
import { usePublishedProducts } from '../hooks/usePublishedProducts';
import { matchesCategoryGroup } from '../utils/productUtils';
import { getSupabaseSetting } from '../lib/supabaseDb';

// Zero dummy showcases: Only real user-uploaded products are displayed
const MEN_SHOWCASE: Product[] = [];
const WOMEN_SHOWCASE: Product[] = [];
const KIDS_SHOWCASE: Product[] = [];
const ACCESSORIES_SHOWCASE: Product[] = [];

interface ProductSectionSliderProps {
  title: string;
  link: string;
  bannerImage?: string;
  products: Product[];
  loading: boolean;
}

const ProductSectionSlider = React.memo(function ProductSectionSlider({ title, link, bannerImage, products, loading }: ProductSectionSliderProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);
  const [activeDot, setActiveDot] = useState(0);

  const displayProducts = products.length > 0 ? products : [];
  const totalDots = Math.min(5, Math.max(2, Math.ceil(displayProducts.length / 2)));

  const updateScrollState = useCallback(() => {
    if (!scrollRef.current) return;
    const { scrollLeft, scrollWidth, clientWidth } = scrollRef.current;
    setCanScrollLeft(scrollLeft > 10);
    setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 10);

    const maxScroll = scrollWidth - clientWidth;
    if (maxScroll > 0) {
      const progress = Math.min(1, Math.max(0, scrollLeft / maxScroll));
      const idx = Math.min(totalDots - 1, Math.round(progress * (totalDots - 1)));
      setActiveDot(idx);
    }
  }, [totalDots]);

  useEffect(() => {
    updateScrollState();
    const el = scrollRef.current;
    let timeoutId: any;
    
    const handleScroll = () => {
      if (timeoutId) return;
      timeoutId = setTimeout(() => {
        updateScrollState();
        timeoutId = null;
      }, 50); // Throttle to 50ms
    };

    if (el) {
      el.addEventListener('scroll', handleScroll, { passive: true });
      return () => {
        el.removeEventListener('scroll', handleScroll);
        if (timeoutId) clearTimeout(timeoutId);
      };
    }
  }, [displayProducts.length, updateScrollState]);

  const scroll = useCallback((direction: 'left' | 'right') => {
    if (!scrollRef.current) return;
    const { clientWidth } = scrollRef.current;
    const scrollAmount = clientWidth * 0.75;
    scrollRef.current.scrollBy({
      left: direction === 'left' ? -scrollAmount : scrollAmount,
      behavior: 'smooth'
    });
  }, []);

  const scrollToDot = useCallback((dotIndex: number) => {
    if (!scrollRef.current) return;
    const { scrollWidth, clientWidth } = scrollRef.current;
    const maxScroll = scrollWidth - clientWidth;
    if (maxScroll > 0 && totalDots > 1) {
      const targetScroll = (dotIndex / (totalDots - 1)) * maxScroll;
      scrollRef.current.scrollTo({
        left: targetScroll,
        behavior: 'smooth'
      });
    }
  }, [totalDots]);

  // If loading has finished and no real products exist for this section, do not render empty section
  if (!loading && displayProducts.length === 0) {
    return null;
  }

  return (
    <section className="space-y-2.5 sm:space-y-3.5">
      {/* Category-Specific Banner (Fully Clickable Link, Responsive, Natural Aspect Ratio) */}
      {bannerImage && (
        <Link
          to={link}
          aria-label={`Browse ${title}`}
          className="block w-full overflow-hidden rounded-2xl sm:rounded-3xl shadow-2xs hover:shadow-md transition-all duration-300 group cursor-pointer"
        >
          <img
            src={bannerImage}
            alt={`${title} Banner`}
            loading="lazy"
            className="w-full h-auto block object-cover rounded-2xl sm:rounded-3xl group-hover:scale-[1.01] transition-transform duration-500"
          />
        </Link>
      )}

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h2 className="text-sm sm:text-xl md:text-2xl font-bold font-serif text-neutral-900 tracking-tight">
            {title}
          </h2>
        </div>
        <div className="flex items-center gap-2">
          {/* Previous / Next Chevron Buttons for Desktop / Tablet */}
          <div className="hidden sm:flex items-center gap-1">
            <button
              onClick={() => scroll('left')}
              disabled={!canScrollLeft}
              className={`p-1 rounded-full border border-neutral-200 transition-all ${
                canScrollLeft 
                  ? 'text-neutral-900 hover:bg-neutral-100 active:scale-95 cursor-pointer' 
                  : 'text-neutral-300 opacity-40 cursor-not-allowed'
              }`}
              aria-label="Previous products"
            >
              <ChevronLeft size={15} />
            </button>
            <button
              onClick={() => scroll('right')}
              disabled={!canScrollRight}
              className={`p-1 rounded-full border border-neutral-200 transition-all ${
                canScrollRight 
                  ? 'text-neutral-900 hover:bg-neutral-100 active:scale-95 cursor-pointer' 
                  : 'text-neutral-300 opacity-40 cursor-not-allowed'
              }`}
              aria-label="Next products"
            >
              <ChevronRight size={15} />
            </button>
          </div>
          <Link
            to={link}
            className="text-[11px] sm:text-sm font-bold text-neutral-900 hover:text-black flex items-center gap-1 hover:underline underline-offset-4"
          >
            <span>View All</span>
            <ArrowRight size={12} className="sm:w-3.5 sm:h-3.5" />
          </Link>
        </div>
      </div>

      {loading && displayProducts.length === 0 ? (
        <div className="flex gap-2.5 sm:gap-4 overflow-hidden">
          {[...Array(2)].map((_, i) => (
            <div key={i} className="w-[calc((100%-10px)/2)] sm:w-[calc((100%-42px)/4)] shrink-0">
              <ProductSkeleton index={i} />
            </div>
          ))}
        </div>
      ) : (
        <div
          ref={scrollRef}
          className="flex gap-2.5 sm:gap-4 overflow-x-auto scrollbar-none scroll-smooth pb-1 pt-0.5"
          style={{ 
            scrollbarWidth: 'none', 
            msOverflowStyle: 'none',
            WebkitOverflowScrolling: 'touch',
            touchAction: 'pan-x pan-y'
          }}
        >
          {displayProducts.map((product, index) => (
            <div 
              key={product.id} 
              className="w-[calc((100%-10px)/2)] sm:w-[calc((100%-42px)/4)] shrink-0 flex flex-col"
            >
              <ProductCard product={product} index={index} />
            </div>
          ))}
        </div>
      )}

      {/* Slider Pagination Dots */}
      <div className="flex justify-center items-center space-x-1.5 pt-0.5">
        {Array.from({ length: totalDots }).map((_, dot) => (
          <button
            key={dot}
            onClick={() => scrollToDot(dot)}
            className={`transition-all rounded-full p-0 border-0 cursor-pointer ${
              dot === activeDot 
                ? 'w-3.5 h-1.5 bg-neutral-900' 
                : 'w-1.5 h-1.5 bg-neutral-300 hover:bg-neutral-400'
            }`}
            aria-label={`Go to slide ${dot + 1}`}
          />
        ))}
      </div>
    </section>
  );
});

export default function Home() {
  const [currentSlide, setCurrentSlide] = useState(0);

  // Read instantly from localStorage cache to prevent any 1-second delay / old image flash on initial load
  const [heroSlides, setHeroSlides] = useState<BannerSlide[]>(() => {
    try {
      const cached = localStorage.getItem('rare_dreams_hero_slides');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    return DEFAULT_HERO_SLIDES;
  });

  const { categories: storeCategories, setCategoriesFromHomepage } = useCategoryStore();
  const { language } = useLanguageStore();
  const { products: allProducts, loading } = usePublishedProducts();

  // Fetch Homepage Customization Settings from Supabase & Server
  useEffect(() => {
    let isMounted = true;

    // 1. Fetch from Supabase site_settings
    getSupabaseSetting<{ list: BannerSlide[] }>('homepage_banners', { list: [] })
      .then((data) => {
        if (!isMounted) return;
        if (data?.list && Array.isArray(data.list) && data.list.length > 0) {
          setHeroSlides(data.list);
          try {
            localStorage.setItem('rare_dreams_hero_slides', JSON.stringify(data.list));
          } catch {}
          return;
        }

        // 2. Fetch from server disk settings API only as fallback if Supabase has no banners
        fetch('/api/site-settings')
          .then((res) => res.json())
          .then((serverData) => {
            if (!isMounted || !serverData?.success) return;
            if (serverData.categories && Array.isArray(serverData.categories) && serverData.categories.length > 0) {
              setCategoriesFromHomepage(serverData.categories);
            }
            if (serverData.banners && Array.isArray(serverData.banners) && serverData.banners.length > 0) {
              setHeroSlides(serverData.banners);
              try {
                localStorage.setItem('rare_dreams_hero_slides', JSON.stringify(serverData.banners));
              } catch {}
            }
          })
          .catch(() => {});
      })
      .catch(() => {
        // Fallback on Supabase error
        fetch('/api/site-settings')
          .then((res) => res.json())
          .then((serverData) => {
            if (!isMounted || !serverData?.success) return;
            if (serverData.banners && Array.isArray(serverData.banners) && serverData.banners.length > 0) {
              setHeroSlides(serverData.banners);
            }
          })
          .catch(() => {});
      });

    return () => { isMounted = false; };
  }, [setCategoriesFromHomepage]);

  // Auto-slide timer for Hero Slider
  useEffect(() => {
    if (heroSlides.length <= 1) return;
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % heroSlides.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [heroSlides.length]);

  // Reusable category products matching helper for all managed categories
  const getCategoryProducts = useCallback((catTitle: string) => {
    const norm = catTitle.toLowerCase().trim();
    return allProducts.filter(p => {
      if (!p.category) return false;
      const pCat = p.category.toLowerCase().trim();
      if (pCat === norm) return true;
      if (norm === 'men') return matchesCategoryGroup(p.category, 'men');
      if (norm === 'women') return matchesCategoryGroup(p.category, 'women');
      if (norm === 'kids') return matchesCategoryGroup(p.category, 'kids');
      if (norm === 'footwear') return matchesCategoryGroup(p.category, 'footwear');
      return pCat.includes(norm) || norm.includes(pCat);
    });
  }, [allProducts]);

  // 4 Main Categories (Men, Women, Kids, Footwear)
  const displayCategories = React.useMemo(() => {
    if (storeCategories && storeCategories.length > 0) {
      return storeCategories.slice(0, 4);
    }
    try {
      const cached = localStorage.getItem('rare_dreams_categories');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.slice(0, 4);
        }
      }
    } catch {}
    return [
      { id: '1', title: 'Men', link: '/category/Men', image: 'https://images.unsplash.com/photo-1507679799987-c73779587ccf?q=80&w=400&q=60&auto=format&fit=crop' },
      { id: '2', title: 'Women', link: '/category/Women', image: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=400&q=60&auto=format&fit=crop' },
      { id: '3', title: 'Kids', link: '/category/Kids', image: 'https://images.unsplash.com/photo-1519457431-44ccd64a579b?q=80&w=400&q=60&auto=format&fit=crop' },
      { id: '4', title: 'Footwear', link: '/category/Footwear', image: 'https://images.unsplash.com/photo-1549298916-b41d501d3772?q=80&w=400&q=60&auto=format&fit=crop' },
    ];
  }, [storeCategories]);

  return (
    <div className="w-full min-h-screen bg-[#FAFAFA] text-neutral-900 pb-16">
      <SEO 
        title="Rare Dreams | Luxury Fashion & Designer Apparel"
        description="Elevate your everyday style with timeless looks and premium quality luxury fashion."
        keywords="Rare Dreams, luxury fashion, men clothing, women dresses, kids, designer footwear"
      />

      <main className="max-w-7xl mx-auto px-2 sm:px-4 md:px-6 lg:px-8 pt-1.5 sm:pt-3 space-y-4 sm:space-y-6">

        {/* 1. HERO SLIDER BANNER (Responsive Layout, Natural Aspect Ratio, Zero Cropping) */}
        <section 
          aria-label="Hero Carousel"
          className="relative w-full max-w-full md:max-w-4xl lg:max-w-5xl xl:max-w-6xl mx-auto rounded-2xl sm:rounded-3xl overflow-hidden bg-neutral-100 shadow-2xs"
        >
          <div className="relative w-full">
            {heroSlides.map((slide, index) => {
              const isActive = index === currentSlide;
              return (
                <div
                  key={slide.id || index}
                  className={`w-full transition-opacity duration-700 ease-in-out ${
                    isActive 
                      ? 'relative opacity-100 z-10 pointer-events-auto' 
                      : 'absolute inset-0 opacity-0 z-0 pointer-events-none'
                  }`}
                >
                  {/* Responsive Crystal Clear Banner Image */}
                  <Link to={slide.link || '/shop'} className="block w-full relative cursor-pointer group">
                    <img
                      src={slide.image || undefined}
                      alt={slide.title || 'Banner'}
                      loading={index === 0 ? "eager" : "lazy"}
                      width={1376}
                      height={768}
                      className="w-full h-auto block rounded-2xl sm:rounded-3xl"
                    />

                    {/* Clean Shop Now Button on Bottom Left */}
                    <div className="absolute bottom-3 left-3 sm:bottom-6 sm:left-8 z-20">
                      <span
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 sm:px-5 sm:py-2.5 rounded-full text-[11px] sm:text-xs md:text-sm font-bold bg-neutral-950/90 hover:bg-neutral-950 text-white active:scale-95 transition-all shadow-md backdrop-blur-xs group-hover:scale-105"
                      >
                        <span>Shop Now</span>
                        <ArrowRight size={12} className="sm:w-3.5 sm:h-3.5" />
                      </span>
                    </div>
                  </Link>
                </div>
              );
            })}
          </div>

          {/* Hero Slider Pagination Dots */}
          <div className="absolute bottom-2 sm:bottom-3.5 left-1/2 -translate-x-1/2 z-30 flex items-center space-x-1.5">
            {heroSlides.map((_, idx) => (
              <button
                key={idx}
                onClick={() => setCurrentSlide(idx)}
                aria-label={`Go to slide ${idx + 1}`}
                className={`transition-all duration-300 rounded-full cursor-pointer ${
                  currentSlide === idx
                    ? 'w-4 h-1 bg-neutral-900 shadow-xs'
                    : 'w-1 h-1 bg-neutral-400/60 hover:bg-neutral-600'
                }`}
              />
            ))}
          </div>
        </section>

        {/* 2. 4 CATEGORY CARDS (Perfect 4-Grid Balanced Sizing without Blank Space) */}
        <section className="space-y-3">
          <div className="flex items-center justify-center gap-3 sm:gap-4 px-1 py-1">
            <div className="flex-1 h-px bg-neutral-200" />
            <h2 className="text-xs sm:text-sm font-bold tracking-wider uppercase text-neutral-900 select-none text-center shrink-0">
              TOP CATEGORIES
            </h2>
            <div className="flex-1 h-px bg-neutral-200" />
          </div>

          <div className="grid grid-cols-4 gap-2 sm:gap-4 w-full">
            {displayCategories.map((cat) => (
              <Link
                key={cat.id || cat.title}
                to={cat.link || `/category/${cat.title}`}
                className="group flex flex-col items-center w-full text-center"
              >
                <div className="w-full aspect-square rounded-2xl bg-[#F5F5F8] border border-neutral-200/80 p-1.5 sm:p-2.5 flex items-center justify-center overflow-hidden shadow-2xs group-hover:shadow-md group-hover:scale-103 transition-all duration-300">
                  {cat.image ? (
                    <img
                      src={cat.image || undefined}
                      alt={cat.title}
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).src = 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?q=80&w=400&auto=format&fit=crop';
                      }}
                      className="w-full h-full object-cover object-top rounded-xl group-hover:scale-108 transition-transform duration-500"
                    />
                  ) : (
                    <div className="w-full h-full rounded-xl bg-neutral-200/70 flex items-center justify-center text-xs font-bold text-neutral-500">
                      {cat.title}
                    </div>
                  )}
                </div>
                <span className="text-[11px] sm:text-xs font-semibold text-neutral-800 mt-1.5 group-hover:text-black truncate w-full">
                  {cat.title}
                </span>
              </Link>
            ))}
          </div>
        </section>

        {/* 3. PRODUCT SHOWCASE SECTIONS (Category-Specific Banners & Products) */}
        {/* Trending Now Slider (Strictly authentic uploaded products) */}
        {(loading || allProducts.length > 0) && (
          <ProductSectionSlider
            title="Trending Now"
            link="/shop"
            products={allProducts.slice(0, 8)}
            loading={loading}
          />
        )}

        {/* Dynamic Category Banners and Products for all managed categories */}
        {storeCategories.map((cat) => {
          const catProducts = getCategoryProducts(cat.title);
          if (!loading && catProducts.length === 0) return null;

          const banner = cat.bannerImage || DEFAULT_CATEGORY_BANNERS[normalizeCategoryTitle(cat.title)];

          return (
            <ProductSectionSlider
              key={cat.id || cat.title}
              title={`${cat.title}'s Collection`}
              link={cat.link || `/category/${encodeURIComponent(cat.title)}`}
              bannerImage={banner}
              products={catProducts}
              loading={loading}
            />
          );
        })}

      </main>
    </div>
  );
}
