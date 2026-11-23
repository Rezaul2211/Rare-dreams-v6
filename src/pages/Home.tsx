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
import { CompactProductCard } from '../components/CompactProductCard';
import { ProductSkeleton } from '../components/ProductSkeleton';
import { BannerSlide } from './admin/AdminSettings';
import { useCategoryStore, normalizeCategoryTitle, sortCategoriesByStandardOrder } from '../store/useCategoryStore';
import { useLanguageStore, translateCategory } from '../store/useLanguageStore';
import SEO from '../components/SEO';
import { usePublishedProducts } from '../hooks/usePublishedProducts';
import { matchesCategoryGroup } from '../utils/productUtils';
import { getSupabaseSetting } from '../lib/supabaseDb';
import {
  getPreloadedBanners,
  preloadImageUrls,
  sanitizeBanners,
  updateBootstrapCache,
  waitForSiteBootstrap,
} from '../lib/siteBootstrap';

// Zero dummy showcases: Only real user-uploaded products are displayed
const MEN_SHOWCASE: Product[] = [];
const WOMEN_SHOWCASE: Product[] = [];
const KIDS_SHOWCASE: Product[] = [];
const ACCESSORIES_SHOWCASE: Product[] = [];

interface CategoryProductSectionProps {
  title: string;
  link: string;
  bannerImage?: string;
  products: Product[];
  loading: boolean;
}

const CategoryProductSection = React.memo(function CategoryProductSection({ 
  title, 
  link, 
  bannerImage, 
  products, 
  loading 
}: CategoryProductSectionProps) {
  const [bannerError, setBannerError] = useState(false);

  // Mobile: 2 columns * 3 rows = exactly 6 products (No horizontal sliding)
  const displayProducts = useMemo(() => products.slice(0, 6), [products]);

  useEffect(() => {
    setBannerError(false);
  }, [bannerImage]);

  // If loading has finished and no real products exist for this section, do not render empty section
  if (!loading && displayProducts.length === 0) {
    return null;
  }

  return (
    <section className="space-y-2.5 sm:space-y-3.5">
      {/* Category-Specific Banner (Genuine uploaded banner only, no fallback photo) */}
      {bannerImage && !bannerError && (
        <Link
          to={link}
          aria-label={`Browse ${title}`}
          className="block w-full overflow-hidden rounded-md sm:rounded-lg shadow-2xs hover:shadow-xs transition-all duration-300 group cursor-pointer"
        >
          <img
            src={bannerImage}
            alt={`${title} Banner`}
            loading="lazy"
            decoding="async"
            onError={() => setBannerError(true)}
            className="w-full h-auto block object-cover rounded-md sm:rounded-lg group-hover:scale-[1.008] transition-transform duration-500"
          />
        </Link>
      )}

      {/* Main Category Products Vertical Grid (2 columns on mobile, exactly 3 rows = 6 items; 3 cols on sm/md/lg) */}
      {loading && displayProducts.length === 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-3 lg:grid-cols-3 gap-2 sm:gap-3.5">
          {[...Array(6)].map((_, i) => (
            <ProductSkeleton key={i} index={i} />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-3 lg:grid-cols-3 gap-2 sm:gap-3.5">
          {displayProducts.map((product, index) => (
            <ProductCard key={product.id} product={product} index={index} />
          ))}
        </div>
      )}
    </section>
  );
});

interface TrendingAutoStripProps {
  products: Product[];
  loading: boolean;
}

const TrendingAutoStrip: React.FC<TrendingAutoStripProps> = React.memo(({ products, loading }) => {
  const containerRef = useRef<HTMLElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const isInteractingRef = useRef(false);
  const resumeTimerRef = useRef<any>(null);
  const [isInViewport, setIsInViewport] = useState(true);

  // Take top trending items (up to 12)
  const baseItems = useMemo(() => products.slice(0, 12), [products]);

  // Duplicate items for a continuous seamless infinite loop
  const displayItems = useMemo(() => {
    if (baseItems.length === 0) return [];
    if (baseItems.length < 5) {
      return [...baseItems, ...baseItems, ...baseItems, ...baseItems];
    }
    return [...baseItems, ...baseItems, ...baseItems];
  }, [baseItems]);

  // Pause RAF loop when scrolled out of viewport
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsInViewport(entry.isIntersecting);
      },
      { rootMargin: '150px 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el || displayItems.length === 0 || !isInViewport) return;

    // Initialize scroll position in middle set so bidirectional scrolling loops cleanly
    const setWidth = el.scrollWidth / 3;
    if (el.scrollLeft === 0 && setWidth > 0) {
      el.scrollLeft = setWidth;
    }

    let animId: number;
    let lastTime = performance.now();
    const pxPerSecond = 17; // Smooth, clearly moving auto-slide (~17px per second)

    const step = (time: number) => {
      const delta = (time - lastTime) / 1000;
      lastTime = time;

      if (!isInteractingRef.current && el) {
        el.scrollLeft += pxPerSecond * Math.min(delta, 0.1);
        const singleSet = el.scrollWidth / 3;
        if (singleSet > 0) {
          if (el.scrollLeft >= singleSet * 2) {
            el.scrollLeft -= singleSet;
          } else if (el.scrollLeft <= 0) {
            el.scrollLeft += singleSet;
          }
        }
      }
      animId = requestAnimationFrame(step);
    };

    animId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(animId);
  }, [displayItems.length, isInViewport]);

  const pauseSlide = () => {
    isInteractingRef.current = true;
    if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
  };

  const resumeSlide = (delay = 1200) => {
    if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
    resumeTimerRef.current = setTimeout(() => {
      isInteractingRef.current = false;
    }, delay);
  };

  if (!loading && baseItems.length === 0) return null;

  return (
    <section 
      ref={containerRef}
      className="w-full relative overflow-hidden py-0.5"
      onMouseEnter={pauseSlide}
      onMouseLeave={() => resumeSlide(400)}
      onTouchStart={pauseSlide}
      onTouchEnd={() => resumeSlide(1500)}
      onMouseDown={pauseSlide}
      onMouseUp={() => resumeSlide(1200)}
    >
      <div
        ref={scrollRef}
        className="flex gap-2 sm:gap-2.5 overflow-x-auto scrollbar-none py-1 px-0.5 cursor-grab active:cursor-grabbing select-none"
        style={{
          scrollbarWidth: 'none',
          msOverflowStyle: 'none',
          WebkitOverflowScrolling: 'touch',
          touchAction: 'pan-x pan-y',
        }}
        onScroll={() => {
          const el = scrollRef.current;
          if (!el) return;
          const setWidth = el.scrollWidth / 3;
          if (setWidth > 0) {
            if (el.scrollLeft >= setWidth * 2) {
              el.scrollLeft -= setWidth;
            } else if (el.scrollLeft <= 5) {
              el.scrollLeft += setWidth;
            }
          }
        }}
      >
        {loading && baseItems.length === 0 ? (
          Array.from({ length: 6 }).map((_, i) => (
            <div 
              key={i} 
              className="w-[86px] sm:w-[98px] md:w-[108px] shrink-0 aspect-[4/5] bg-neutral-200/70 rounded-lg sm:rounded-xl animate-pulse" 
            />
          ))
        ) : (
          displayItems.map((product, idx) => (
            <CompactProductCard key={`${product.id}-${idx}`} product={product} />
          ))
        )}
      </div>
    </section>
  );
});
TrendingAutoStrip.displayName = 'TrendingAutoStrip';

interface HeroCarouselProps {
  slides: BannerSlide[];
  loading?: boolean;
}

const HeroCarousel = React.memo(({ slides, loading }: HeroCarouselProps) => {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [failedSlides, setFailedSlides] = useState<Record<number, boolean>>({});

  const visibleSlides = useMemo(
    () => slides.filter((s) => Boolean(s?.image && s.image.trim().length > 0)),
    [slides]
  );

  useEffect(() => {
    if (visibleSlides.length <= 1) return;
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % visibleSlides.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [visibleSlides.length]);

  useEffect(() => {
    if (currentSlide >= visibleSlides.length && visibleSlides.length > 0) {
      setCurrentSlide(0);
    }
  }, [currentSlide, visibleSlides.length]);

  if (visibleSlides.length === 0) {
    if (loading) {
      return (
        <section
          aria-label="Hero Carousel"
          className="relative w-full max-w-full md:max-w-4xl lg:max-w-5xl xl:max-w-6xl mx-auto rounded-md sm:rounded-lg overflow-hidden bg-neutral-100 aspect-[1376/768]"
        />
      );
    }
    return null;
  }

  return (
    <section 
      aria-label="Hero Carousel"
      className="relative w-full max-w-full md:max-w-4xl lg:max-w-5xl xl:max-w-6xl mx-auto rounded-md sm:rounded-lg overflow-hidden bg-neutral-100 shadow-2xs"
    >
      <div className="relative w-full">
        {visibleSlides.map((slide, index) => {
          const isActive = index === currentSlide;
          const isFailed = Boolean(failedSlides[index]);
          return (
            <div
              key={slide.id || index}
              className={`w-full transition-opacity duration-700 ease-in-out ${
                isActive 
                  ? 'relative opacity-100 z-10 pointer-events-auto' 
                  : 'absolute inset-0 opacity-0 z-0 pointer-events-none'
              }`}
            >
              <Link to={slide.link || '/shop'} className="block w-full relative cursor-pointer group">
                {!isFailed ? (
                  <img
                    src={slide.image}
                    alt={slide.title || 'Banner'}
                    loading={index === 0 ? "eager" : "lazy"}
                    fetchPriority={index === 0 ? "high" : "auto"}
                    decoding={index === 0 ? "sync" : "async"}
                    width={1376}
                    height={768}
                    onError={() => setFailedSlides((prev) => ({ ...prev, [index]: true }))}
                    className="w-full h-auto block rounded-md sm:rounded-lg"
                  />
                ) : (
                  <div className="w-full aspect-[1376/768] bg-neutral-100 rounded-md sm:rounded-lg flex items-center justify-center">
                    <span className="text-xs font-bold uppercase tracking-wider text-neutral-400">
                      {slide.title || 'Rare Dreams'}
                    </span>
                  </div>
                )}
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
      {visibleSlides.length > 1 && (
        <div className="absolute bottom-2 sm:bottom-3.5 left-1/2 -translate-x-1/2 z-30 flex items-center space-x-1.5">
          {visibleSlides.map((_, idx) => (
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
      )}
    </section>
  );
});
HeroCarousel.displayName = 'HeroCarousel';

export default function Home() {
  // Initialize strictly from pre-boot cache or localStorage — never show Unsplash fallback slides
  const [heroSlides, setHeroSlides] = useState<BannerSlide[]>(() => getPreloadedBanners() || []);
  const [bannersLoading, setBannersLoading] = useState<boolean>(() => {
    const pre = getPreloadedBanners();
    return !(pre && pre.length > 0);
  });
  const [failedCategoryImages, setFailedCategoryImages] = useState<Record<string, boolean>>({});

  const { categories: storeCategories, hasLoadedRemote: categoriesLoaded, setCategoriesFromHomepage } = useCategoryStore();
  const { language } = useLanguageStore();
  const { products: allProducts, loading } = usePublishedProducts();

  // Fetch Homepage Customization Settings immediately via pre-boot promise, Supabase & server fallback
  useEffect(() => {
    let isMounted = true;

    const applyBanners = (rawList: BannerSlide[]) => {
      const cleaned = sanitizeBanners(rawList);
      if (cleaned.length > 0) {
        setHeroSlides(cleaned);
        updateBootstrapCache({ banners: cleaned });
        if (cleaned[0]?.image) {
          preloadImageUrls([cleaned[0].image]);
        }
        try {
          localStorage.setItem('rare_dreams_hero_slides', JSON.stringify(cleaned));
        } catch {}
      }
      setBannersLoading(false);
    };

    waitForSiteBootstrap()
      .then((boot) => {
        if (!isMounted) return;
        if (boot.categories && boot.categories.length > 0) {
          setCategoriesFromHomepage(boot.categories);
        }
        if (boot.banners && boot.banners.length > 0) {
          applyBanners(boot.banners);
          return;
        }

        // Fallback direct Supabase query if bootstrap missed banners
        return getSupabaseSetting<{ list: BannerSlide[] }>('homepage_banners', { list: [] })
          .then((data) => {
            if (!isMounted) return;
            if (data?.list && Array.isArray(data.list) && data.list.length > 0) {
              applyBanners(data.list);
              return;
            }
            // Optional server disk settings API for Node server hosting
            return fetch('/api/site-settings')
              .then((res) => res.json())
              .then((serverData) => {
                if (!isMounted || !serverData?.success) {
                  setBannersLoading(false);
                  return;
                }
                if (serverData.categories && Array.isArray(serverData.categories) && serverData.categories.length > 0) {
                  setCategoriesFromHomepage(serverData.categories);
                }
                if (serverData.banners && Array.isArray(serverData.banners) && serverData.banners.length > 0) {
                  applyBanners(serverData.banners);
                } else {
                  setBannersLoading(false);
                }
              })
              .catch(() => {
                if (isMounted) setBannersLoading(false);
              });
          })
          .catch(() => {
            if (isMounted) setBannersLoading(false);
          });
      })
      .catch(() => {
        if (isMounted) setBannersLoading(false);
      });

    return () => { isMounted = false; };
  }, [setCategoriesFromHomepage]);

  // Pre-calculate category products mapping with useMemo so renders are O(1)
  const categoryProductsMap = useMemo(() => {
    const map = new Map<string, Product[]>();
    storeCategories.forEach(cat => {
      const norm = cat.title.toLowerCase().trim();
      const matched = allProducts.filter(p => {
        if (!p.category) return false;
        const pCat = p.category.toLowerCase().trim();
        if (pCat === norm) return true;
        if (norm === 'men') return matchesCategoryGroup(p.category, 'men');
        if (norm === 'women') return matchesCategoryGroup(p.category, 'women');
        if (norm === 'kids') return matchesCategoryGroup(p.category, 'kids');
        if (norm === 'footwear') return matchesCategoryGroup(p.category, 'footwear');
        return pCat.includes(norm) || norm.includes(pCat);
      });
      map.set(cat.title, matched);
    });
    return map;
  }, [allProducts, storeCategories]);

  // 4 Main Categories (Men, Women, Kids, Footwear) in exact requested order (zero Unsplash fallbacks)
  const displayCategories = React.useMemo(() => {
    const defaultList = [
      { id: '1', title: 'Men', link: '/category/Men', image: '' },
      { id: '2', title: 'Women', link: '/category/Women', image: '' },
      { id: '3', title: 'Kids', link: '/category/Kids', image: '' },
      { id: '4', title: 'Footwear', link: '/category/Footwear', image: '' },
    ];
    if (storeCategories && storeCategories.length > 0) {
      const sorted = sortCategoriesByStandardOrder(storeCategories);
      return ['Men', 'Women', 'Kids', 'Footwear'].map(expectedTitle => {
        const found = sorted.find(c => normalizeCategoryTitle(c.title).toLowerCase() === expectedTitle.toLowerCase());
        const fallback = defaultList.find(d => d.title.toLowerCase() === expectedTitle.toLowerCase())!;
        return {
          id: found?.id || fallback.id,
          title: expectedTitle,
          link: found?.link || fallback.link,
          image: found?.image || '',
        };
      });
    }
    return defaultList;
  }, [storeCategories]);

  return (
    <div className="w-full min-h-screen bg-[#FAFAFA] text-neutral-900 pb-16">
      <SEO 
        title="Rare Dreams | Luxury Fashion & Designer Apparel"
        description="Elevate your everyday style with timeless looks and premium quality luxury fashion."
        keywords="Rare Dreams, luxury fashion, men clothing, women dresses, kids, designer footwear"
      />

      <main className="max-w-7xl mx-auto px-2 sm:px-4 md:px-6 lg:px-8 pt-1.5 sm:pt-3 space-y-4 sm:space-y-6">

        {/* 1. HERO SLIDER BANNER (Isolated component with zero re-renders to parent) */}
        <HeroCarousel slides={heroSlides} loading={bannersLoading} />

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
            {displayCategories.map((cat) => {
              const catKey = cat.id || cat.title;
              const showImage = Boolean(cat.image && !failedCategoryImages[catKey]);
              return (
                <Link
                  key={catKey}
                  to={cat.link || `/category/${cat.title}`}
                  title={cat.title}
                  aria-label={cat.title}
                  className="group flex flex-col items-center w-full text-center"
                >
                  <div className="w-full aspect-square rounded-2xl bg-[#F5F5F8] border border-neutral-200/80 p-1.5 sm:p-2.5 flex items-center justify-center overflow-hidden shadow-2xs group-hover:shadow-md group-hover:scale-103 transition-all duration-300">
                    {showImage ? (
                      <img
                        src={cat.image}
                        alt={cat.title}
                        loading="eager"
                        fetchPriority="high"
                        decoding="sync"
                        referrerPolicy="no-referrer"
                        onError={() => {
                          setFailedCategoryImages((prev) => ({ ...prev, [catKey]: true }));
                        }}
                        className="w-full h-full object-cover object-top rounded-xl group-hover:scale-108 transition-transform duration-500"
                      />
                    ) : !categoriesLoaded ? (
                      <div className="w-full h-full rounded-xl bg-neutral-200/60" />
                    ) : (
                      <div className="w-full h-full rounded-xl bg-neutral-200/70 flex items-center justify-center text-xs font-bold text-neutral-600 px-1">
                        {cat.title}
                      </div>
                    )}
                  </div>
                  <span className="mt-1.5 sm:mt-2 text-[11px] sm:text-xs md:text-sm font-bold text-neutral-800 group-hover:text-black transition-colors tracking-tight line-clamp-1">
                    {cat.title}
                  </span>
                </Link>
              );
            })}
          </div>
        </section>

        {/* 3. TRENDING NOW SECTION (With centered minimal heading & two thin lines matching TOP CATEGORIES) */}
        {(loading || allProducts.length > 0) && (
          <section className="space-y-3">
            <div className="flex items-center justify-center gap-3 sm:gap-4 px-1 py-1">
              <div className="flex-1 h-px bg-neutral-200" />
              <h2 className="text-xs sm:text-sm font-bold tracking-wider uppercase text-neutral-900 select-none text-center shrink-0">
                TRENDING NOW
              </h2>
              <div className="flex-1 h-px bg-neutral-200" />
            </div>

            <TrendingAutoStrip
              products={allProducts}
              loading={loading}
            />
          </section>
        )}

        {/* Dynamic Category Banners and Products for all managed categories */}
        {storeCategories.map((cat) => {
          const catProducts = categoryProductsMap.get(cat.title) || [];
          if (!loading && catProducts.length === 0) return null;

          const banner = cat.bannerImage || '';

          return (
            <CategoryProductSection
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
