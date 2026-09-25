import { create } from 'zustand';
import { safeLocalStorageGetItem, safeLocalStorageSetItem } from '../lib/safeStorage';
import { getSupabaseSetting, setSupabaseSetting } from '../lib/supabaseDb';

export interface CategoryItem {
  id?: string;
  title: string;
  link: string;
  image?: string;
  bannerImage?: string;
  description?: string;
}

export const DEFAULT_CATEGORY_BANNERS: Record<string, string> = {
  Men: 'https://images.unsplash.com/photo-1617137984095-74e4e5e3613f?q=80&w=1600&auto=format&fit=crop',
  Women: 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?q=80&w=1600&auto=format&fit=crop',
  Kids: 'https://images.unsplash.com/photo-1622290291468-a28f7a7dc6a8?q=80&w=1600&auto=format&fit=crop',
  Footwear: 'https://images.unsplash.com/photo-1556906781-9a412961c28c?q=80&w=1600&auto=format&fit=crop'
};

export const DEFAULT_CATEGORIES: CategoryItem[] = [
  {
    id: 'men',
    title: "Men",
    link: "/category/Men",
    image: 'https://images.unsplash.com/photo-1507679799987-c73779587ccf?q=80&w=800&auto=format&fit=crop',
    bannerImage: DEFAULT_CATEGORY_BANNERS.Men
  },
  {
    id: 'women',
    title: "Women",
    link: "/category/Women",
    image: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=800&auto=format&fit=crop',
    bannerImage: DEFAULT_CATEGORY_BANNERS.Women
  },
  {
    id: 'kids',
    title: 'Kids',
    link: '/category/Kids',
    image: 'https://images.unsplash.com/photo-1519457431-44ccd64a579b?q=80&w=800&auto=format&fit=crop',
    bannerImage: DEFAULT_CATEGORY_BANNERS.Kids
  },
  {
    id: 'footwear',
    title: 'Footwear',
    link: '/category/Footwear',
    image: 'https://images.unsplash.com/photo-1549298916-b41d501d3772?q=80&w=800&auto=format&fit=crop',
    bannerImage: DEFAULT_CATEGORY_BANNERS.Footwear
  }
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
    .map(item => {
      const norm = normalizeCategoryTitle(item.title);
      return {
        ...item,
        title: norm,
        bannerImage: item.bannerImage || DEFAULT_CATEGORY_BANNERS[norm] || ''
      };
    })
    .sort((a, b) => getOrderIndex(a.title) - getOrderIndex(b.title));
}

interface CategoryState {
  categories: CategoryItem[];
  loading: boolean;
  fetchCategories: () => void;
  saveCategories: (categories: CategoryItem[]) => Promise<void>;
  addCategory: (category: Omit<CategoryItem, 'id'>) => Promise<void>;
  updateCategory: (index: number, category: Partial<CategoryItem>) => Promise<void>;
  deleteCategory: (index: number) => Promise<void>;
  setCategoriesFromHomepage: (categories: CategoryItem[]) => void;
}

export const useCategoryStore = create<CategoryState>((set, get) => {
  const getInitialCategories = () => {
    try {
      const cached = safeLocalStorageGetItem('rare_dreams_categories');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return sortCategoriesByStandardOrder(parsed);
        }
      }
    } catch {}
    return sortCategoriesByStandardOrder(DEFAULT_CATEGORIES);
  };

  return {
    categories: getInitialCategories(),
    loading: false,
    fetchCategories: () => {
      // 1. Fetch from Supabase
      getSupabaseSetting<{ list: CategoryItem[] }>('categories', { list: [] })
        .then((data) => {
          if (data?.list && Array.isArray(data.list) && data.list.length > 0) {
            const sorted = sortCategoriesByStandardOrder(data.list);
            set({ categories: sorted, loading: false });
            safeLocalStorageSetItem('rare_dreams_categories', JSON.stringify(sorted));
          } else {
            const current = get().categories;
            if (!current || current.length === 0) {
              set({ categories: sortCategoriesByStandardOrder(DEFAULT_CATEGORIES), loading: false });
            } else {
              set({ loading: false });
            }
          }
        })
        .catch(() => {
          set({ loading: false });
        });
    },
    setCategoriesFromHomepage: (cats: CategoryItem[]) => {
      if (Array.isArray(cats) && cats.length > 0) {
        const sorted = sortCategoriesByStandardOrder(cats);
        set({ categories: sorted, loading: false });
        safeLocalStorageSetItem('rare_dreams_categories', JSON.stringify(sorted));
      }
    },
    saveCategories: async (newCategories: CategoryItem[]) => {
      const sorted = sortCategoriesByStandardOrder(newCategories);
      set({ categories: sorted });
      safeLocalStorageSetItem('rare_dreams_categories', JSON.stringify(sorted));
      
      try {
        await setSupabaseSetting('categories', { list: sorted });
      } catch (error) {
        console.warn("Error saving categories to Supabase:", error);
      }
    },
    addCategory: async (newCat: Omit<CategoryItem, 'id'>) => {
      const current = get().categories;
      const catItem: CategoryItem = {
        id: crypto.randomUUID(),
        title: newCat.title,
        link: newCat.link || `/category/${encodeURIComponent(newCat.title)}`,
        image: newCat.image || 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?q=80&w=800&auto=format&fit=crop',
        bannerImage: newCat.bannerImage || '',
        description: newCat.description || ''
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
    }
  };
});

