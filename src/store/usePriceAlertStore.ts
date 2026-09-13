import { create } from 'zustand';
import { PriceAlert, UserNotification } from '../types';
import { getSupabaseSetting, setSupabaseSetting } from '../lib/supabaseDb';

interface PriceAlertState {
  alerts: PriceAlert[];
  notifications: UserNotification[];
  loading: boolean;
  unreadNotificationsCount: number;
  
  // Actions
  fetchUserAlerts: (userId?: string, email?: string) => Promise<void>;
  fetchUserNotifications: (userId?: string, email?: string) => Promise<void>;
  subscribeToPriceDrop: (params: {
    productId: string;
    productName: string;
    productImage?: string;
    initialPrice: number;
    targetPrice?: number;
    userEmail?: string;
    userPhone?: string;
    userId?: string;
    notificationChannels?: ('email' | 'sms' | 'in_app')[];
  }) => Promise<{ success: boolean; alertId?: string; message: string }>;
  unsubscribeFromPriceDrop: (alertId: string) => Promise<boolean>;
  togglePriceDropAlert: (product: {
    id: string;
    name: string;
    price: number;
    images?: string[];
  }) => Promise<{ subscribed: boolean; message: string }>;
  isProductSubscribed: (productId: string) => boolean;
  markNotificationAsRead: (notificationId: string) => Promise<void>;
  markAllNotificationsAsRead: () => Promise<void>;
}

export const usePriceAlertStore = create<PriceAlertState>((set, get) => ({
  alerts: [],
  notifications: [],
  loading: false,
  unreadNotificationsCount: 0,

  fetchUserAlerts: async (userId?: string, email?: string) => {
    set({ loading: true });
    try {
      const allAlerts = await getSupabaseSetting<PriceAlert[]>('price_alerts', []);
      let userAlerts = allAlerts;
      if (userId) {
        userAlerts = allAlerts.filter(a => a.userId === userId);
      } else if (email) {
        userAlerts = allAlerts.filter(a => a.userEmail === email);
      }

      // Also check local storage for guest alert subscriptions
      const localAlertsRaw = localStorage.getItem('rare_dreams_guest_price_alerts');
      if (localAlertsRaw) {
        try {
          const localAlerts: PriceAlert[] = JSON.parse(localAlertsRaw);
          const combined = [...userAlerts];
          localAlerts.forEach(la => {
            if (!combined.some(a => a.id === la.id || (a.productId === la.productId && a.status === 'active'))) {
              combined.push(la);
            }
          });
          userAlerts = combined;
        } catch (e) {
          console.warn('Error reading local alerts', e);
        }
      }

      set({ alerts: userAlerts });
    } catch (error) {
      console.warn('Error fetching user price alerts:', error);
    } finally {
      set({ loading: false });
    }
  },

  fetchUserNotifications: async (userId?: string, email?: string) => {
    try {
      const allNotifs = await getSupabaseSetting<UserNotification[]>('user_notifications', []);
      let userNotifs = allNotifs;
      if (userId) {
        userNotifs = allNotifs.filter(n => n.userId === userId);
      } else if (email) {
        userNotifs = allNotifs.filter(n => n.userEmail === email);
      }

      // Sort newest first
      userNotifs.sort((a, b) => {
        const timeA = typeof a.createdAt === 'string' ? new Date(a.createdAt).getTime() : ((a.createdAt as any)?.seconds || 0);
        const timeB = typeof b.createdAt === 'string' ? new Date(b.createdAt).getTime() : ((b.createdAt as any)?.seconds || 0);
        return timeB - timeA;
      });

      const unread = userNotifs.filter(n => !n.read).length;
      set({ notifications: userNotifs, unreadNotificationsCount: unread });
    } catch (error) {
      console.warn('Error fetching notifications:', error);
    }
  },

  subscribeToPriceDrop: async (params) => {
    try {
      const email = params.userEmail || '';
      const phone = params.userPhone || '';

      if (!email && !phone) {
        return { success: false, message: 'Please provide an email or phone number for notification alerts.' };
      }

      const alertId = `alert-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`;
      const alertPayload: PriceAlert = {
        id: alertId,
        productId: params.productId,
        productName: params.productName,
        productImage: params.productImage || '',
        initialPrice: Number(params.initialPrice),
        targetPrice: params.targetPrice ? Number(params.targetPrice) : Number(params.initialPrice),
        currentPrice: Number(params.initialPrice),
        userEmail: email,
        userPhone: phone,
        userId: params.userId,
        status: 'active',
        notificationChannels: params.notificationChannels || ['email', 'in_app'],
        createdAt: new Date().toISOString()
      };

      // Save to Supabase
      const allAlerts = await getSupabaseSetting<PriceAlert[]>('price_alerts', []);
      const updatedAlerts = [alertPayload, ...allAlerts.filter(a => a.productId !== params.productId || a.userId !== params.userId)];
      await setSupabaseSetting('price_alerts', updatedAlerts);

      // Update state
      set(state => {
        const existingFiltered = state.alerts.filter(a => a.productId !== params.productId);
        return { alerts: [alertPayload, ...existingFiltered] };
      });

      // Save to localStorage
      try {
        const localAlertsRaw = localStorage.getItem('rare_dreams_guest_price_alerts');
        const localList = localAlertsRaw ? JSON.parse(localAlertsRaw) : [];
        const updatedList = [alertPayload, ...localList.filter((a: any) => a.productId !== params.productId)];
        localStorage.setItem('rare_dreams_guest_price_alerts', JSON.stringify(updatedList));
      } catch (e) {}

      return { 
        success: true, 
        alertId: alertId, 
        message: 'Successfully subscribed! You will be notified the instant the price drops.' 
      };
    } catch (error: any) {
      console.warn('Error subscribing to price drop:', error);
      return { success: false, message: error.message || 'Failed to subscribe to price alerts' };
    }
  },

  unsubscribeFromPriceDrop: async (alertId: string) => {
    try {
      const allAlerts = await getSupabaseSetting<PriceAlert[]>('price_alerts', []);
      const updated = allAlerts.filter(a => a.id !== alertId);
      await setSupabaseSetting('price_alerts', updated);

      set(state => ({
        alerts: state.alerts.filter(a => a.id !== alertId)
      }));

      try {
        const localAlertsRaw = localStorage.getItem('rare_dreams_guest_price_alerts');
        if (localAlertsRaw) {
          const list = JSON.parse(localAlertsRaw);
          localStorage.setItem('rare_dreams_guest_price_alerts', JSON.stringify(list.filter((a: any) => a.id !== alertId)));
        }
      } catch (e) {}

      return true;
    } catch (error) {
      console.warn('Error unsubscribing:', error);
      return false;
    }
  },

  togglePriceDropAlert: async (product) => {
    const { alerts, subscribeToPriceDrop, unsubscribeFromPriceDrop } = get();
    const existingAlert = alerts.find(a => a.productId === product.id && a.status === 'active');

    if (existingAlert) {
      await unsubscribeFromPriceDrop(existingAlert.id);
      return {
        subscribed: false,
        message: 'unsubscribed'
      };
    } else {
      const res = await subscribeToPriceDrop({
        productId: product.id,
        productName: product.name,
        productImage: product.images?.[0] || '',
        initialPrice: Number(product.price),
        userEmail: 'guest@raredreams.app',
        notificationChannels: ['in_app', 'email']
      });

      return {
        subscribed: res.success,
        message: res.success ? 'subscribed' : res.message
      };
    }
  },

  isProductSubscribed: (productId: string) => {
    const alerts = get().alerts;
    return alerts.some(a => a.productId === productId && a.status === 'active');
  },

  markNotificationAsRead: async (notificationId: string) => {
    try {
      const allNotifs = await getSupabaseSetting<UserNotification[]>('user_notifications', []);
      const updated = allNotifs.map(n => n.id === notificationId ? { ...n, read: true } : n);
      await setSupabaseSetting('user_notifications', updated);

      set(state => {
        const next = state.notifications.map(n => n.id === notificationId ? { ...n, read: true } : n);
        return {
          notifications: next,
          unreadNotificationsCount: next.filter(n => !n.read).length
        };
      });
    } catch (e) {
      console.warn('Error marking notification as read:', e);
    }
  },

  markAllNotificationsAsRead: async () => {
    const { notifications } = get();
    set({
      notifications: notifications.map(n => ({ ...n, read: true })),
      unreadNotificationsCount: 0
    });
    try {
      const allNotifs = await getSupabaseSetting<UserNotification[]>('user_notifications', []);
      const updated = allNotifs.map(n => ({ ...n, read: true }));
      await setSupabaseSetting('user_notifications', updated);
    } catch (e) {
      console.warn('Error marking all as read:', e);
    }
  }
}));

