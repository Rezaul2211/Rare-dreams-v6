import { create } from 'zustand';
import { safeLocalStorageSetItem } from '../lib/safeStorage';
import { getSupabaseSetting, setSupabaseSetting } from '../lib/supabaseDb';
import {
  getPreloadedCategories,
  sanitizeCategories,
  updateBootstrapCache,
  waitForSiteBootstrap,
} from '../lib/siteBootstrap';

export interface CategoryItem {
  id?: string;
  title: string;
  link: string;
  image?: string;
  bannerImage?: string;
  description?: string;
}

export const DEFAULT_CATEGORY_BANNERS: Record<string, string> = {};

export const DEFAULT_CATEGORIES: CategoryItem[] = [
  {
    id: 'men',
    title: 'Men',
    link: '/category/Men',
    image: '',
    bannerImage: '',
  },
  {
    id: 'women',
    title: 'Women',
    link: '/category/Women',
    image: '',
    bannerImage: '',
  },
  {
    id: 'kids',
    title: 'Kids',
    link: '/category/Kids',
    image: '',
    bannerImage: '',
  },
  {
    id: 'footwear',
    title: 'Footwear',
    link: '/category/Footwear',
    image: '',
    bannerImage: '',
  },
];

export function normalizeCategoryTitle(title: string): string {
  const lower = title.toLowerCase().trim();
  if (lower.includes('women')) return 'Women';
  if (lower.includes('men')) return 'Men';
  if (lower.includes('baby') || lower.includes('kid')) return 'Kids';
  if (lower.includes('foot') || lower.includes('shoe') || lower.includes('access')) return 'Footwear';
  return title;
}

export function sortCategoriesByStandardOrder(list: CategoryItem[]): CategoryItem[] {
  const getOrderIndex = (title: string) => {
    const norm = normalizeCategoryTitle(title);
    if (norm === 'Men') return 0;
    if (norm === 'Women') return 1;
    if (norm === 'Kids') return 2;
    if (norm === 'Footwear') return 3;
    return 4;
  };

  return [...list]
    .map((item) => {
      const norm = normalizeCategoryTitle(item.title);
      return {
        ...item,
        title: norm,
        bannerImage: item.bannerImage || '',
      };
    })
    .sort((a, b) => getOrderIndex(a.title) - getOrderIndex(b.title));
}

interface CategoryState {
  categories: CategoryItem[];
  loading: boolean;
  hasLoadedRemote: boolean;
  hydrateFromBootstrap: () => void;
  fetchCategories: () => void;
  saveCategories: (categories: CategoryItem[]) => Promise<void>;
  addCategory: (category: Omit<CategoryItem, 'id'>) => Promise<void>;
  updateCategory: (index: number, category: Partial<CategoryItem>) => Promise<void>;
  deleteCategory: (index: number) => Promise<void>;
  setCategoriesFromHomepage: (categories: CategoryItem[]) => void;
}

export const useCategoryStore = create<CategoryState>((set, get) => {
  const preloaded = getPreloadedCategories();
  const initialCategories = preloaded && preloaded.length > 0
    ? sortCategoriesByStandardOrder(preloaded)
    : sortCategoriesByStandardOrder(DEFAULT_CATEGORIES);

  return {
    categories: initialCategories,
    loading: !(preloaded && preloaded.length > 0),
    hasLoadedRemote: Boolean(preloaded && preloaded.length > 0),
    hydrateFromBootstrap: () => {
      const bootCats = getPreloadedCategories();
      if (bootCats && bootCats.length > 0) {
        const sorted = sortCategoriesByStandardOrder(sanitizeCategories(bootCats));
        set({ categories: sorted, loading: false, hasLoadedRemote: true });
        safeLocalStorageSetItem('rare_dreams_categories', JSON.stringify(sorted));
      } else if (typeof window !== 'undefined' && window.__PRELOADED_SITE_DATA__?.resolved) {
        set({ loading: false, hasLoadedRemote: true });
      }
    },
    fetchCategories: () => {
      waitForSiteBootstrap()
        .then(async (boot) => {
          if (boot.categories && boot.categories.length > 0) {
            const sorted = sortCategoriesByStandardOrder(sanitizeCategories(boot.categories));
            set({ categories: sorted, loading: false, hasLoadedRemote: true });
            safeLocalStorageSetItem('rare_dreams_categories', JSON.stringify(sorted));
            return;
          }

          // Direct Supabase query if bootstrap didn't yield categories
          const data = await getSupabaseSetting<{ list: CategoryItem[] }>('categories', { list: [] });
          if (data?.list && Array.isArray(data.list) && data.list.length > 0) {
            const sorted = sortCategoriesByStandardOrder(sanitizeCategories(data.list));
            set({ categories: sorted, loading: false, hasLoadedRemote: true });
            safeLocalStorageSetItem('rare_dreams_categories', JSON.stringify(sorted));
            updateBootstrapCache({ categories: sorted });
          } else {
            // Optional server API fallback for Node hosting
            try {
              const res = await fetch('/api/site-settings');
              const serverData = await res.json();
              if (serverData?.success && Array.isArray(serverData.categories) && serverData.categories.length > 0) {
                const sorted = sortCategoriesByStandardOrder(sanitizeCategories(serverData.categories));
                set({ categories: sorted, loading: false, hasLoadedRemote: true });
                safeLocalStorageSetItem('rare_dreams_categories', JSON.stringify(sorted));
                updateBootstrapCache({ categories: sorted });
                return;
              }
            } catch {
              // ignore when on static hosting
            }
            set({ loading: false, hasLoadedRemote: true });
          }
        })
        .catch(() => {
          set({ loading: false, hasLoadedRemote: true });
        });
    },
    setCategoriesFromHomepage: (cats: CategoryItem[]) => {
      if (Array.isArray(cats) && cats.length > 0) {
        const sorted = sortCategoriesByStandardOrder(sanitizeCategories(cats));
        set({ categories: sorted, loading: false, hasLoadedRemote: true });
        safeLocalStorageSetItem('rare_dreams_categories', JSON.stringify(sorted));
        updateBootstrapCache({ categories: sorted });
      }
    },
    saveCategories: async (newCategories: CategoryItem[]) => {
      const sorted = sortCategoriesByStandardOrder(sanitizeCategories(newCategories));
      set({ categories: sorted, loading: false, hasLoadedRemote: true });
      safeLocalStorageSetItem('rare_dreams_categories', JSON.stringify(sorted));
      updateBootstrapCache({ categories: sorted });

      try {
        await setSupabaseSetting('categories', { list: sorted });
      } catch (error) {
        console.warn('Error saving categories to Supabase:', error);
      }
    },
    addCategory: async (newCat: Omit<CategoryItem, 'id'>) => {
      const current = get().categories;
      const catItem: CategoryItem = {
        id: crypto.randomUUID(),
        title: newCat.title,
        link: newCat.link || `/category/${encodeURIComponent(newCat.title)}`,
        image: newCat.image || '',
        bannerImage: newCat.bannerImage || '',
        description: newCat.description || '',
      };
      const updated = [...current, catItem];
      await get().saveCategories(updated);
    },
    updateCategory: async (index: number, updatedFields: Partial<CategoryItem>) => {
      const current = [...get().categories];
      if (index >= 0 && index < current.length) {
        current[index] = { ...current[index], ...updatedFields };
        if (updatedFields.title && !updatedFields.link) {
          current[index].link = `/category/${updatedFields.title}`;
        }
        await get().saveCategories(current);
      }
    },
    deleteCategory: async (index: number) => {
      const current = [...get().categories];
      if (index >= 0 && index < current.length) {
        current.splice(index, 1);
        await get().saveCategories(current);
      }
    },
  };
});


