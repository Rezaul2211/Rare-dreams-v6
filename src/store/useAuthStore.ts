import { create } from 'zustand';
import { User } from '../types';
import { fetchUserRole } from '../lib/roles';
import { safeLocalStorageGetItem, safeLocalStorageSetItem, safeLocalStorageRemoveItem } from '../lib/safeStorage';
import { saveSupabaseUser, getSupabaseUsers } from '../lib/supabaseDb';
import { supabase } from '../lib/supabase';

interface AuthState {
  user: User | null;
  loading: boolean;
  setUser: (user: User | null) => void;
  setLoading: (loading: boolean) => void;
  initialize: () => void;
  logout: () => Promise<void>;
  updateUserProfile: (data: Partial<User>) => Promise<void>;
}

const ADMIN_EMAIL = 'xmrezaul.karim998@gmail.com';

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  loading: true,
  setUser: (user) => {
    if (user) {
      safeLocalStorageSetItem('rare_dreams_user', JSON.stringify(user));
      saveSupabaseUser(user).catch(() => {});
    } else {
      safeLocalStorageRemoveItem('rare_dreams_user');
    }
    set({ user });
  },
  setLoading: (loading) => set({ loading }),
  logout: async () => {
    // Clear user state and cached local storage immediately
    safeLocalStorageRemoveItem('rare_dreams_user');
    set({ user: null, loading: false });

    try {
      await supabase.auth.signOut();
    } catch (e) {
      console.warn("Notice on logout signout:", e);
    }
  },
  updateUserProfile: async (data: Partial<User>) => {
    const currentUser = get().user;
    if (!currentUser) return;
    const updatedUser: User = { ...currentUser, ...data };
    set({ user: updatedUser });
    safeLocalStorageSetItem('rare_dreams_user', JSON.stringify(updatedUser));
    
    // Sync with Supabase
    try {
      await saveSupabaseUser(updatedUser);
    } catch (err) {
      console.warn("Error updating profile in Supabase:", err);
    }
  },
  initialize: () => {
    // First load from localStorage for instant response
    const cachedUser = safeLocalStorageGetItem('rare_dreams_user');
    if (cachedUser) {
      try {
        const parsed = JSON.parse(cachedUser);
        if (parsed && parsed.uid) {
          set({ user: parsed, loading: false });
        }
      } catch (e) {
        console.warn("Error parsing cached user", e);
      }
    }

    
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      const supabaseUser = session?.user;
      if (supabaseUser) {
        try {
          const role = await fetchUserRole(
            supabaseUser.email || '', 
            supabaseUser.id
          );
          
          const users = await getSupabaseUsers();
          const existingData = users.find(u => u.uid === supabaseUser.id || (u.email && u.email.toLowerCase() === supabaseUser.email?.toLowerCase()));
          
          const activeUser: User = {
            uid: supabaseUser.id,
            email: supabaseUser.email || existingData?.email || '',
            displayName: existingData?.displayName || supabaseUser.user_metadata?.full_name || 'User',
            phoneNumber: existingData?.phoneNumber || '',
            photoURL: existingData?.photoURL || supabaseUser.user_metadata?.avatar_url || '',
            role: role,
            addresses: existingData?.addresses || [],
            paymentMethods: existingData?.paymentMethods || [],
            createdAt: existingData?.createdAt || new Date()
          };
          
          safeLocalStorageSetItem('rare_dreams_user', JSON.stringify(activeUser));
          set({ user: activeUser, loading: false });
          saveSupabaseUser(activeUser).catch(() => {});
        } catch (error) {
          console.warn("Error loading user profile", error);
          const role = await fetchUserRole(supabaseUser.email || '', supabaseUser.id);
          const fallbackUser: User = {
            uid: supabaseUser.id,
            email: supabaseUser.email || '',
            displayName: supabaseUser.user_metadata?.full_name || 'User',
            role: role,
            createdAt: new Date()
          };
          safeLocalStorageSetItem('rare_dreams_user', JSON.stringify(fallbackUser));
          set({ user: fallbackUser, loading: false });
        }
      } else {
        if (event === 'SIGNED_OUT') {
          safeLocalStorageRemoveItem('rare_dreams_user');
          set({ user: null, loading: false });
          return;
        }
        const existingCache = safeLocalStorageGetItem('rare_dreams_user');
        if (existingCache) {
          try {
            const parsed = JSON.parse(existingCache);
            if (parsed && parsed.uid) {
              set({ user: parsed, loading: false });
              return;
            }
          } catch (e) {
            console.warn("Error restoring cached user on null auth state", e);
          }
        }
        set({ user: null, loading: false });
      }
    });

    return () => {
      subscription.unsubscribe();
    };

  }
}));


