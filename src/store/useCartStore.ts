import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { CartItem } from '../types';
import { safeZustandStorage, sanitizeCartItem } from '../lib/safeStorage';

interface CartState {
  items: CartItem[];
  directCheckoutItem: CartItem | null;
  addItem: (item: CartItem) => void;
  removeItem: (cartItemId: string) => void;
  updateQuantity: (cartItemId: string, quantity: number) => void;
  clearCart: () => void;
  setDirectCheckoutItem: (item: CartItem | null) => void;
  getCheckoutItems: () => CartItem[];
  getCheckoutSubtotal: () => number;
  getSubtotal: () => number;
}

function getItemMaxStock(item: Partial<CartItem>): number | null {
  if (item.inStock === false) return 0;
  if (item.selectedColor && item.colorStocks && typeof item.colorStocks[item.selectedColor] === 'number') {
    return Math.max(0, Number(item.colorStocks[item.selectedColor]));
  }
  if (typeof item.stockQuantity === 'number' && !isNaN(item.stockQuantity) && item.stockQuantity > 0) {
    return Math.floor(item.stockQuantity);
  }
  return null;
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      directCheckoutItem: null,
      addItem: (item) => set((state) => {
        const cleanItem = sanitizeCartItem(item);
        const maxStock = getItemMaxStock(cleanItem);
        const existingItemIndex = state.items.findIndex(
          (i) => i.id === cleanItem.id && i.selectedSize === cleanItem.selectedSize && i.selectedColor === cleanItem.selectedColor
        );
        if (existingItemIndex >= 0) {
          const newItems = [...state.items];
          const existing = newItems[existingItemIndex];
          const itemCap = getItemMaxStock(existing) ?? maxStock;
          const nextQty = existing.quantity + cleanItem.quantity;
          newItems[existingItemIndex].quantity = itemCap !== null && itemCap > 0 ? Math.min(itemCap, nextQty) : nextQty;
          return { items: newItems };
        }
        if (maxStock !== null && maxStock > 0) {
          cleanItem.quantity = Math.min(maxStock, Math.max(1, cleanItem.quantity));
        }
        return { items: [...state.items, cleanItem] };
      }),
      removeItem: (cartItemId) => set((state) => {
        if (state.directCheckoutItem && state.directCheckoutItem.cartItemId === cartItemId) {
          return { directCheckoutItem: null, items: state.items.filter((i) => i.cartItemId !== cartItemId) };
        }
        return { items: state.items.filter((i) => i.cartItemId !== cartItemId) };
      }),
      updateQuantity: (cartItemId, quantity) => set((state) => {
        const clampForItem = (item: CartItem) => {
          const cap = getItemMaxStock(item);
          const minChecked = Math.max(1, quantity);
          return cap !== null && cap > 0 ? Math.min(cap, minChecked) : minChecked;
        };

        if (state.directCheckoutItem && state.directCheckoutItem.cartItemId === cartItemId) {
          const nextQty = clampForItem(state.directCheckoutItem);
          return {
            directCheckoutItem: { ...state.directCheckoutItem, quantity: nextQty },
            items: state.items.map((i) => 
              i.cartItemId === cartItemId ? { ...i, quantity: clampForItem(i) } : i
            )
          };
        }
        return {
          items: state.items.map((i) => 
            i.cartItemId === cartItemId ? { ...i, quantity: clampForItem(i) } : i
          )
        };
      }),
      clearCart: () => set({ items: [], directCheckoutItem: null }),
      setDirectCheckoutItem: (item) => set(() => {
        if (!item) return { directCheckoutItem: null };
        const cleanItem = sanitizeCartItem(item);
        const maxStock = getItemMaxStock(cleanItem);
        if (maxStock !== null && maxStock > 0) {
          cleanItem.quantity = Math.min(maxStock, Math.max(1, cleanItem.quantity));
        }
        return { directCheckoutItem: cleanItem };
      }),
      getCheckoutItems: () => {
        const state = get();
        if (state.directCheckoutItem) {
          return [state.directCheckoutItem];
        }
        return state.items;
      },
      getCheckoutSubtotal: () => {
        const checkoutItems = get().getCheckoutItems();
        return checkoutItems.reduce((total, item) => total + (item.price * item.quantity), 0);
      },
      getSubtotal: () => {
        const state = get();
        return state.items.reduce((total, item) => total + (item.price * item.quantity), 0);
      }
    }),
    {
      name: 'rare-dreams-cart',
      storage: createJSONStorage(() => safeZustandStorage),
      partialize: (state) => ({
        items: state.items.map(sanitizeCartItem),
        directCheckoutItem: state.directCheckoutItem ? sanitizeCartItem(state.directCheckoutItem) : null,
      }),
    }
  )
);
