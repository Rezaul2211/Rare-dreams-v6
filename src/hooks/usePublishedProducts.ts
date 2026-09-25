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

function extractColorStocks(p: any): Record<string, number> {
  if (p.colorStocks && typeof p.colorStocks === 'object') return p.colorStocks;
  if (p.color_stocks && typeof p.color_stocks === 'object') return p.color_stocks;
  if (Array.isArray(p.specifications)) {
    const meta = p.specifications.find((s: any) => s.label === '__color_stocks');
    if (meta?.value) {
      try {
        const parsed = JSON.parse(meta.value);
        if (parsed && typeof parsed === 'object') return parsed;
      } catch (e) {}
    }
  }
  return {};
}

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
export function getCachedProductById(idOrCode: string): Product | null {
  if (!idOrCode) return null;
  const target = idOrCode.trim().toLowerCase();
  if (inMemoryProducts) {
    const found = inMemoryProducts.find(p => 
      p.id.toLowerCase() === target ||
      (p.code && p.code.toLowerCase() === target) ||
      (p.sku && p.sku.toLowerCase() === target)
    );
    if (found && isRealUploadedProduct(found)) return found;
  }
  const fromLocal = loadFromLocalStorage();
  if (fromLocal) {
    const found = fromLocal.find(p => 
      p.id.toLowerCase() === target ||
      (p.code && p.code.toLowerCase() === target) ||
      (p.sku && p.sku.toLowerCase() === target)
    );
    if (found && isRealUploadedProduct(found)) return found;
  }
  return null;
}

// Dedicated single product fetcher (Memory -> LocalStorage -> /api/products/:id -> Firestore -> /api/products)
export async function fetchSingleProduct(idOrCode: string): Promise<Product | null> {
  if (!idOrCode) return null;
  const target = idOrCode.trim();

  // 1. Memory / Local cache check (0ms instant)
  const cached = getCachedProductById(target);
  if (cached) return cached;

  // 2. Supabase Single Product Doc Fetch (Fast, Quota-Proof PostgreSQL)
  try {
    let supaDoc: any = null;

    // Check by SKU / Short Code first (e.g. RD001, RD002)
    const { data: bySku } = await supabase
      .from('products')
      .select('*')
      .ilike('sku', target)
      .maybeSingle();

    if (bySku) {
      supaDoc = bySku;
    } else {
      // Fallback query by database ID
      const { data: byId } = await supabase
        .from('products')
        .select('*')
        .eq('id', target)
        .maybeSingle();
      supaDoc = byId;
    }

    if (supaDoc && isRealUploadedProduct(supaDoc)) {
      const prod: Product = {
        id: supaDoc.id,
        code: supaDoc.sku || supaDoc.id,
        sku: supaDoc.sku || '',
        name: supaDoc.name,
        price: Number(supaDoc.price) || 0,
        comparePrice: supaDoc.compare_price ? Number(supaDoc.compare_price) : (supaDoc.original_price ? Number(supaDoc.original_price) : undefined),
        originalPrice: supaDoc.original_price ? Number(supaDoc.original_price) : (supaDoc.compare_price ? Number(supaDoc.compare_price) : undefined),
        costPrice: supaDoc.cost_price ? Number(supaDoc.cost_price) : undefined,
        discount: supaDoc.discount_percentage ? Number(supaDoc.discount_percentage) : undefined,
        category: supaDoc.category || '',
        subcategory: supaDoc.subcategory || '',
        description: supaDoc.description || '',
        image: supaDoc.image || (supaDoc.images && supaDoc.images[0]) || '',
        images: Array.isArray(supaDoc.images) ? supaDoc.images : (supaDoc.image ? [supaDoc.image] : []),
        sizes: Array.isArray(supaDoc.sizes) ? supaDoc.sizes : [],
        colors: Array.isArray(supaDoc.colors) ? supaDoc.colors : [],
        sizeOptions: Array.isArray(supaDoc.size_options) ? supaDoc.size_options : [],
        colorOptions: Array.isArray(supaDoc.color_options) ? supaDoc.color_options : [],
        colorStocks: extractColorStocks(supaDoc),
        colorImageMap: supaDoc.color_image_map || {},
        specifications: Array.isArray(supaDoc.specifications) ? supaDoc.specifications : [],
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
        const idx = inMemoryProducts.findIndex(p => p.id === prod.id || p.code === prod.code);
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

  // 3. Bundled fallback
  if (BUNDLED_PUBLISHED_PRODUCTS && BUNDLED_PUBLISHED_PRODUCTS.length > 0) {
    const match = BUNDLED_PUBLISHED_PRODUCTS.find(p => p.id === target || p.code === target || (p as any).sku === target);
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
  try {
    const { data: supaProducts, error: supaErr } = await supabase
      .from('products')
      .select('*')
      .neq('status', 'draft')
      .neq('status', 'archived')
      .order('created_at', { ascending: false });

    if (supaErr) {
      console.error("[usePublishedProducts] Supabase fetch error:", supaErr.message || supaErr);
      throw new Error(supaErr.message || "Database query failed");
    }

    if (Array.isArray(supaProducts)) {
      const list: Product[] = supaProducts
        .filter(isRealUploadedProduct)
        .map((p: any) => ({
          id: p.id,
          code: p.sku || p.id,
          name: p.name,
          price: Number(p.price) || 0,
          comparePrice: p.compare_price ? Number(p.compare_price) : (p.original_price ? Number(p.original_price) : undefined),
          originalPrice: p.original_price ? Number(p.original_price) : (p.compare_price ? Number(p.compare_price) : undefined),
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
          colorStocks: extractColorStocks(p),
          colorImageMap: p.color_image_map || {},
          specifications: Array.isArray(p.specifications) ? p.specifications : [],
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

      inMemoryProducts = list;
      lastFetchTimestamp = Date.now();
      saveToLocalStorage(list);
      notifyListeners(list);
      return list;
    }

    return [];
  } catch (err: any) {
    console.error("[usePublishedProducts] Critical fetch exception:", err);
    throw err;
  }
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

// Public helper to automatically decrement product and color stock when an order is placed
export async function deductProductStock(productId: string, selectedColor?: string, quantity: number = 1) {
  if (!productId) return;
  const qty = Math.max(1, Number(quantity) || 1);

  let targetProduct: Product | undefined;
  if (inMemoryProducts) {
    targetProduct = inMemoryProducts.find(p => p.id === productId || p.code === productId);
  }
  if (!targetProduct) {
    const local = loadFromLocalStorage();
    targetProduct = local?.find(p => p.id === productId || p.code === productId);
  }

  if (targetProduct) {
    const updatedStocks = { ...(targetProduct.colorStocks || {}) };
    const currentTotal = Number(targetProduct.stockQuantity) || 0;
    const newTotalStock = Math.max(0, currentTotal - qty);

    if (selectedColor && updatedStocks[selectedColor] !== undefined) {
      updatedStocks[selectedColor] = Math.max(0, Number(updatedStocks[selectedColor]) - qty);
    }

    const updatedProduct: Product = {
      ...targetProduct,
      stockQuantity: newTotalStock,
      inStock: newTotalStock > 0,
      colorStocks: updatedStocks,
    };

    // Update locally in memory and storage immediately
    syncProductLocally(updatedProduct);

    // Sync to Supabase in background
    try {
      const cleanSpecs = Array.isArray(targetProduct.specifications)
        ? targetProduct.specifications.filter((s: any) => s.label !== '__color_stocks')
        : [];
      if (Object.keys(updatedStocks).length > 0) {
        cleanSpecs.push({
          label: '__color_stocks',
          value: JSON.stringify(updatedStocks)
        });
      }

      await supabase.from('products').update({
        stock_quantity: newTotalStock,
        in_stock: newTotalStock > 0,
        specifications: cleanSpecs,
        updated_at: new Date().toISOString()
      }).eq('id', targetProduct.id);
    } catch (e) {
      console.warn('[usePublishedProducts] Background stock sync note:', e);
    }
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
