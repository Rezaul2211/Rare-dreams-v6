import { create } from 'zustand';
import { AddressItem } from '../types';
import { 
  getUserAddresses, 
  saveUserAddress, 
  deleteUserAddress, 
  setDefaultUserAddress, 
  saveAddressFromOrder 
} from '../lib/supabaseDb';
import { safeLocalStorageGetItem, safeLocalStorageSetItem } from '../lib/safeStorage';

interface AddressState {
  addresses: AddressItem[];
  loading: boolean;
  selectedAddressId: string | null;
  loadAddresses: (userId?: string, phone?: string) => Promise<AddressItem[]>;
  addAddress: (addr: Partial<AddressItem>, userId?: string, phone?: string) => Promise<AddressItem[]>;
  updateAddress: (id: string, addr: Partial<AddressItem>, userId?: string, phone?: string) => Promise<AddressItem[]>;
  deleteAddress: (id: string, userId?: string, phone?: string) => Promise<AddressItem[]>;
  setDefaultAddress: (id: string, userId?: string, phone?: string) => Promise<AddressItem[]>;
  saveOrderAddress: (orderData: {
    name: string;
    phone: string;
    address: string;
    district?: string;
    thana?: string;
    email?: string;
    userId?: string;
  }) => Promise<void>;
  setSelectedAddressId: (id: string | null) => void;
  getPrimaryAddress: () => AddressItem | null;
}

export const useAddressStore = create<AddressState>((set, get) => ({
  addresses: (() => {
    try {
      const cached = safeLocalStorageGetItem('rare_dreams_saved_addresses');
      return cached ? JSON.parse(cached) : [];
    } catch {
      return [];
    }
  })(),
  loading: false,
  selectedAddressId: null,

  loadAddresses: async (userId?: string, phone?: string) => {
    set({ loading: true });
    try {
      const addrs = await getUserAddresses(userId, phone);
      set({ 
        addresses: addrs, 
        loading: false,
        selectedAddressId: addrs.find(a => a.isDefault)?.id || (addrs.length > 0 ? addrs[0].id : null)
      });
      return addrs;
    } catch (err) {
      console.warn('Error loading addresses:', err);
      set({ loading: false });
      return get().addresses;
    }
  },

  addAddress: async (addr: Partial<AddressItem>, userId?: string, phone?: string) => {
    set({ loading: true });
    try {
      const updated = await saveUserAddress(addr, userId, phone);
      set({ addresses: updated, loading: false });
      return updated;
    } catch (err) {
      console.warn('Error adding address:', err);
      set({ loading: false });
      return get().addresses;
    }
  },

  updateAddress: async (id: string, addr: Partial<AddressItem>, userId?: string, phone?: string) => {
    set({ loading: true });
    try {
      const updated = await saveUserAddress({ ...addr, id }, userId, phone);
      set({ addresses: updated, loading: false });
      return updated;
    } catch (err) {
      console.warn('Error updating address:', err);
      set({ loading: false });
      return get().addresses;
    }
  },

  deleteAddress: async (id: string, userId?: string, phone?: string) => {
    set({ loading: true });
    try {
      const updated = await deleteUserAddress(id, userId, phone);
      set({ 
        addresses: updated, 
        loading: false,
        selectedAddressId: get().selectedAddressId === id 
          ? (updated.find(a => a.isDefault)?.id || (updated.length > 0 ? updated[0].id : null))
          : get().selectedAddressId
      });
      return updated;
    } catch (err) {
      console.warn('Error deleting address:', err);
      set({ loading: false });
      return get().addresses;
    }
  },

  setDefaultAddress: async (id: string, userId?: string, phone?: string) => {
    try {
      const updated = await setDefaultUserAddress(id, userId, phone);
      set({ addresses: updated, selectedAddressId: id });
      return updated;
    } catch (err) {
      console.warn('Error setting default address:', err);
      return get().addresses;
    }
  },

  saveOrderAddress: async (orderData) => {
    try {
      await saveAddressFromOrder(orderData);
      // Reload fresh list
      const cleanPhone = orderData.phone.replace(/[\s-]/g, '');
      const refreshed = await getUserAddresses(orderData.userId, cleanPhone);
      set({ addresses: refreshed });
    } catch (err) {
      console.warn('Error saving order address:', err);
    }
  },

  setSelectedAddressId: (id: string | null) => set({ selectedAddressId: id }),

  getPrimaryAddress: () => {
    const list = get().addresses;
    if (list.length === 0) return null;
    return list.find(a => a.isDefault) || list[0];
  }
}));
