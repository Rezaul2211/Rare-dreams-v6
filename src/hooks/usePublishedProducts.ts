import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { Product } from '../types';
import { safeLocalStorageGetItem, safeLocalStorageSetItem } from '../lib/safeStorage';
import { BUNDLED_PUBLISHED_PRODUCTS } from '../data/bundledProducts';

// Zero virtual products: Starter catalog strictly uses authentic uploaded products
export const STARTER_CATALOG_PRODUCTS: Product[] = BUNDLED_PUBLISHED_PRODUCTS || [];

// Strict filter function that eliminates all dummy / virtual sample products
export function isRealUploadedProduct(p: any): boolean {
  if (!p || !p.id) return false;
  const id = String(p.id).trim();
  const lowerId = id.toLowerCase();
  
  // Reject all predefined dummy prefixes
  if (
    lowerId.startsWith('men-') ||
    lowerId.startsWith('women-') ||
    lowerId.startsWith('kids-') ||
    lowerId.startsWith('footwear-') ||
    lowerId.startsWith('acc-') ||
    lowerId.startsWith('loved-') ||
    lowerId.startsWith('seller-') ||
    lowerId.startsWith('daily-') ||
    lowerId.startsWith('all-')
  ) {
    return false;
  }
  return true;
}

interface UsePublishedProductsReturn {
  products: Product[];
  loading: boolean;
  error: Error | null;
  refetch: () => Promise<void>;
}

const LOCAL_STORAGE_KEY = 'rare_dreams_real_products_v5';
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes fresh cache TTL
const FETCH_TIMEOUT_MS = 6000; // 6 seconds maximum network wait time

// Shared in-memory state & subscriber bus initialized with authentic bundled products
let inMemoryProducts: Product[] | null = BUNDLED_PUBLISHED_PRODUCTS.length > 0 ? [...BUNDLED_PUBLISHED_PRODUCTS] : null;
let lastFetchTimestamp = 0;
let isFetchingInProgress = false;
let pendingFetchPromise: Promise<Product[]> | null = null;
const listeners = new Set<(products: Product[]) => void>();

function notifyListeners(products: Product[]) {
  listeners.forEach(fn => fn(products));
}

// Load cached products from localStorage safely (strictly real products only)
function loadFromLocalStorage(): Product[] | null {
  try {
    const raw = safeLocalStorageGetItem(LOCAL_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        const sanitized = parsed
          .filter(isRealUploadedProduct)
          .map((p: any) => ({
            ...p,
            createdAt: p.createdAt ? new Date(p.createdAt) : new Date(),
          }));
        if (sanitized.length > 0) return sanitized;
      }
    }
  } catch (err) {
    // ignore
  }

  // Fallback to authentic bundled products
  if (BUNDLED_PUBLISHED_PRODUCTS && BUNDLED_PUBLISHED_PRODUCTS.length > 0) {
    return [...BUNDLED_PUBLISHED_PRODUCTS];
  }

  return null;
}

// Save products to localStorage safely
function saveToLocalStorage(products: Product[]) {
  try {
    const realProducts = products.filter(isRealUploadedProduct);
    const leanProducts = realProducts.slice(0, 100).map(p => {
      const sanitizedImages = (p.images || []).map(img => {
        if (typeof img === 'string' && img.startsWith('data:') && img.length > 50000) {
          return '';
        }
        return img;
      }).filter(Boolean);

      return {
        ...p,
        images: sanitizedImages.length > 0 ? sanitizedImages : (p.image ? [p.image] : []),
        image: (typeof p.image === 'string' && p.image.startsWith('data:') && p.image.length > 50000) ? (sanitizedImages[0] || '') : (p.image || sanitizedImages[0] || ''),
        description: typeof p.description === 'string' && p.description.length > 800 
          ? p.description.substring(0, 800) 
          : p.description
      };
    });

    safeLocalStorageSetItem(LOCAL_STORAGE_KEY, JSON.stringify(leanProducts));
  } catch (err) {
    // Ignore storage quota errors
  }
}

// Helper to get a single product from memory or local cache
export function getCachedProductById(id: string): Product | null {
  if (!id) return null;
  if (inMemoryProducts) {
    const found = inMemoryProducts.find(p => p.id === id);
    if (found && isRealUploadedProduct(found)) return found;
  }
  const fromLocal = loadFromLocalStorage();
  if (fromLocal) {
    const found = fromLocal.find(p => p.id === id);
    if (found && isRealUploadedProduct(found)) return found;
  }
  return null;
}

// Dedicated single product fetcher (Memory -> LocalStorage -> /api/products/:id -> Firestore -> /api/products)
export async function fetchSingleProduct(id: string): Promise<Product | null> {
  if (!id) return null;

  // 1. Memory / Local cache check (0ms instant)
  const cached = getCachedProductById(id);
  if (cached) return cached;

  // 2. Direct Server Single Product API (/api/products/:id)
  try {
    const res = await fetch(`/api/products/${encodeURIComponent(id)}`);
    const contentType = res.headers.get('content-type') || '';
    if (res.ok && contentType.includes('application/json')) {
      const data = await res.json();
      if (data?.success && data?.product && isRealUploadedProduct(data.product)) {
        const prod: Product = {
          ...data.product,
          createdAt: data.product.createdAt ? new Date(data.product.createdAt) : new Date(),
        };
        // Update in-memory cache
        if (inMemoryProducts) {
          const idx = inMemoryProducts.findIndex(p => p.id === id);
          if (idx !== -1) inMemoryProducts[idx] = prod;
          else inMemoryProducts.unshift(prod);
        } else {
          inMemoryProducts = [prod];
        }
        return prod;
      }
    }
  } catch (e) {
    console.warn("[usePublishedProducts] Server single product check notice:", e);
  }

  // 3. Supabase Single Product Doc Fetch (Fast, Quota-Proof PostgreSQL)
  try {
    const { data: supaDoc, error: supaErr } = await supabase
      .from('products')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (!supaErr && supaDoc && isRealUploadedProduct(supaDoc)) {
      const prod: Product = {
        id: supaDoc.id,
        name: supaDoc.name,
        price: Number(supaDoc.price) || 0,
        originalPrice: supaDoc.original_price ? Number(supaDoc.original_price) : undefined,
        costPrice: supaDoc.cost_price ? Number(supaDoc.cost_price) : undefined,
        discount: supaDoc.discount_percentage ? Number(supaDoc.discount_percentage) : undefined,
        category: supaDoc.category || '',
        subcategory: supaDoc.subcategory || '',
        description: supaDoc.description || '',
        image: supaDoc.image || (supaDoc.images && supaDoc.images[0]) || '',
        images: Array.isArray(supaDoc.images) ? supaDoc.images : [],
        sizes: Array.isArray(supaDoc.sizes) ? supaDoc.sizes : [],
        colors: Array.isArray(supaDoc.colors) ? supaDoc.colors : [],
        sizeOptions: Array.isArray(supaDoc.size_options) ? supaDoc.size_options : [],
        colorOptions: Array.isArray(supaDoc.color_options) ? supaDoc.color_options : [],
        colorImageMap: supaDoc.color_image_map || {},
        sku: supaDoc.sku || '',
        stockQuantity: Number(supaDoc.stock_quantity) || 10,
        inStock: supaDoc.in_stock !== false,
        rating: Number(supaDoc.rating) || 5,
        reviewsCount: Number(supaDoc.reviews_count) || 0,
        isFeatured: Boolean(supaDoc.is_featured),
        isFlashSale: Boolean(supaDoc.is_flash_sale),
        isNew: Boolean(supaDoc.is_new),
        isBestSeller: Boolean(supaDoc.is_best_seller),
        isMostLoved: Boolean(supaDoc.is_most_loved),
        dailyDrop: Boolean(supaDoc.daily_drop),
        videoUrl: supaDoc.video_url || '',
        status: supaDoc.status || 'published',
        createdAt: supaDoc.created_at ? new Date(supaDoc.created_at) : new Date(),
      };
      if (inMemoryProducts) {
        const idx = inMemoryProducts.findIndex(p => p.id === id);
        if (idx !== -1) inMemoryProducts[idx] = prod;
        else inMemoryProducts.unshift(prod);
      } else {
        inMemoryProducts = [prod];
      }
      return prod;
    }
  } catch (supaErr) {
    console.warn("[usePublishedProducts] Supabase single product fetch note:", supaErr);
  }

  // 4. Server All Products fallback (/api/products)
  try {
    const allRes = await fetch('/api/products');
    const contentType = allRes.headers.get('content-type') || '';
    if (allRes.ok && contentType.includes('application/json')) {
      const allData = await allRes.json();
      if (Array.isArray(allData?.products)) {
        const match = allData.products.find((p: any) => p.id === id);
        if (match && isRealUploadedProduct(match)) {
          const prod: Product = {
            ...match,
            createdAt: match.createdAt ? new Date(match.createdAt) : new Date(),
          };
          return prod;
        }
      }
    }
  } catch (e) {}

  // 5. Bundled fallback
  if (BUNDLED_PUBLISHED_PRODUCTS && BUNDLED_PUBLISHED_PRODUCTS.length > 0) {
    const match = BUNDLED_PUBLISHED_PRODUCTS.find(p => p.id === id);
    if (match && isRealUploadedProduct(match)) {
      return {
        ...match,
        createdAt: match.createdAt ? new Date(match.createdAt) : new Date(),
      };
    }
  }

  return null;
}

// Core network fetch: Queries Supabase Cloud Database for authentic uploaded products
async function executeFetch(): Promise<Product[]> {
  // 1. Primary Supabase Cloud Database Fetch (Direct & Real-time)
  try {
    const { data: supaProducts, error: supaErr } = await supabase
      .from('products')
      .select('*')
      .neq('status', 'draft')
      .neq('status', 'archived')
      .order('created_at', { ascending: false });

    if (supaErr) {
      console.error("[usePublishedProducts] Supabase fetch error:", supaErr.message || supaErr);
    } else if (Array.isArray(supaProducts) && supaProducts.length > 0) {
      const list: Product[] = supaProducts
        .filter(isRealUploadedProduct)
        .map((p: any) => ({
          id: p.id,
          name: p.name,
          price: Number(p.price) || 0,
          originalPrice: p.original_price ? Number(p.original_price) : undefined,
          costPrice: p.cost_price ? Number(p.cost_price) : undefined,
          discount: p.discount_percentage ? Number(p.discount_percentage) : undefined,
          category: p.category || '',
          subcategory: p.subcategory || '',
          description: p.description || '',
          image: p.image || (p.images && p.images[0]) || '',
          images: Array.isArray(p.images) ? p.images : (p.image ? [p.image] : []),
          sizes: Array.isArray(p.sizes) ? p.sizes : [],
          colors: Array.isArray(p.colors) ? p.colors : [],
          sizeOptions: Array.isArray(p.size_options) ? p.size_options : [],
          colorOptions: Array.isArray(p.color_options) ? p.color_options : [],
          colorImageMap: p.color_image_map || {},
          sku: p.sku || '',
          stockQuantity: Number(p.stock_quantity) || 10,
          inStock: p.in_stock !== false,
          rating: Number(p.rating) || 5,
          reviewsCount: Number(p.reviews_count) || 0,
          isFeatured: Boolean(p.is_featured),
          isFlashSale: Boolean(p.is_flash_sale),
          isNew: Boolean(p.is_new),
          isBestSeller: Boolean(p.is_best_seller),
          isMostLoved: Boolean(p.is_most_loved),
          dailyDrop: Boolean(p.daily_drop),
          videoUrl: p.video_url || '',
          status: p.status || 'published',
          createdAt: p.created_at ? new Date(p.created_at) : new Date(),
        }));

      if (list.length > 0) {
        inMemoryProducts = list;
        lastFetchTimestamp = Date.now();
        saveToLocalStorage(list);
        notifyListeners(list);
        return list;
      }
    }
  } catch (supaErr) {
    console.error("[usePublishedProducts] Supabase exception:", supaErr);
  }

  // 2. Server API fallback
  try {
    const srvRes = await fetch('/api/products');
    const contentType = srvRes.headers.get('content-type') || '';
    if (srvRes.ok && contentType.includes('application/json')) {
      const srvData = await srvRes.json();
      if (Array.isArray(srvData?.products)) {
        const srvList: Product[] = srvData.products
          .filter(isRealUploadedProduct)
          .map((p: any) => ({
            ...p,
            createdAt: p.createdAt ? new Date(p.createdAt) : new Date(),
          }))
          .filter((p: any) => p.status !== 'draft' && p.status !== 'archived');

        if (srvList.length > 0) {
          inMemoryProducts = srvList;
          lastFetchTimestamp = Date.now();
          saveToLocalStorage(srvList);
          notifyListeners(srvList);
          return srvList;
        }
      }
    }
  } catch (srvErr) {
    console.warn("[usePublishedProducts] Server fallback notice:", srvErr);
  }

  // 3. Fallback to in-memory or localStorage or authentic bundled products
  if (inMemoryProducts && inMemoryProducts.length > 0) {
    return inMemoryProducts;
  }
  const local = loadFromLocalStorage();
  if (local && local.length > 0) {
    inMemoryProducts = local;
    return local;
  }
  if (BUNDLED_PUBLISHED_PRODUCTS && BUNDLED_PUBLISHED_PRODUCTS.length > 0) {
    inMemoryProducts = [...BUNDLED_PUBLISHED_PRODUCTS];
    return inMemoryProducts;
  }
  return [];
}

// Public helper to immediately sync a newly created or updated product locally and notify UI
export function syncProductLocally(product: Product) {
  if (!product || !product.id) return;
  const cleanProduct: Product = {
    ...product,
    createdAt: product.createdAt ? new Date(product.createdAt) : new Date(),
  };

  if (!inMemoryProducts) {
    inMemoryProducts = [cleanProduct];
  } else {
    const existingIndex = inMemoryProducts.findIndex(p => p.id === product.id);
    if (existingIndex !== -1) {
      inMemoryProducts[existingIndex] = cleanProduct;
    } else {
      inMemoryProducts.unshift(cleanProduct);
    }
  }

  saveToLocalStorage(inMemoryProducts);
  notifyListeners(inMemoryProducts);
}

// Public helper to immediately remove a deleted product locally and notify UI
export function removeProductLocally(id: string) {
  if (!id) return;
  if (inMemoryProducts) {
    inMemoryProducts = inMemoryProducts.filter(p => p.id !== id);
    saveToLocalStorage(inMemoryProducts);
    notifyListeners(inMemoryProducts);
  }
}

// Public cached fetcher that coalesces simultaneous requests
export async function fetchPublishedProducts(force = false): Promise<Product[]> {
  const now = Date.now();
  
  if (!force && inMemoryProducts && inMemoryProducts.length > 0 && (now - lastFetchTimestamp < CACHE_TTL_MS)) {
    return inMemoryProducts;
  }

  if (isFetchingInProgress && pendingFetchPromise) {
    return pendingFetchPromise;
  }

  isFetchingInProgress = true;
  pendingFetchPromise = executeFetch()
    .finally(() => {
      isFetchingInProgress = false;
      pendingFetchPromise = null;
    });

  return pendingFetchPromise;
}

export function usePublishedProducts(): UsePublishedProductsReturn {
  const [products, setProducts] = useState<Product[]>(() => {
    if (inMemoryProducts && inMemoryProducts.length > 0) {
      return inMemoryProducts.filter(isRealUploadedProduct);
    }
    const local = loadFromLocalStorage();
    if (local && local.length > 0) {
      const clean = local.filter(isRealUploadedProduct);
      inMemoryProducts = clean;
      return clean;
    }
    return [];
  });

  const [loading, setLoading] = useState<boolean>(() => products.length === 0);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    const handleUpdate = (updatedProducts: Product[]) => {
      const clean = updatedProducts.filter(isRealUploadedProduct);
      setProducts(clean);
      setLoading(false);
      setError(null);
    };

    listeners.add(handleUpdate);

    const now = Date.now();
    const isStale = !lastFetchTimestamp || (now - lastFetchTimestamp >= CACHE_TTL_MS) || products.length === 0;

    if (isStale) {
      if (products.length === 0) setLoading(true);
      fetchPublishedProducts()
        .then((fetched) => {
          const clean = fetched.filter(isRealUploadedProduct);
          setProducts(clean);
          setLoading(false);
          setError(null);
        })
        .catch((err) => {
          setLoading(false);
          setError(err instanceof Error ? err : new Error(String(err)));
        });
    } else {
      setLoading(false);
    }

    return () => {
      listeners.delete(handleUpdate);
    };
  }, []);

  const refetch = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const fetched = await fetchPublishedProducts(true);
      const clean = fetched.filter(isRealUploadedProduct);
      setProducts(clean);
    } catch (err: any) {
      setError(err instanceof Error ? err : new Error(String(err)));
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    products,
    loading,
    error,
    refetch,
  };
}
