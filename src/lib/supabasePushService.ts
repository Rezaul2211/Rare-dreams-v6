import { supabase } from './supabase';
import { getSupabaseSetting, setSupabaseSetting } from './supabaseDb';

export interface AdminPushSubscription {
  token: string;
  role: string;
  userId: string;
  email: string;
  subscription: any;
  updatedAt: string;
}

const PUSH_SETTINGS_KEY = 'admin_push_subscriptions';

/**
 * Loads all active push subscriptions from Supabase (Persistent Across All Devices & Cloud Environments)
 */
export async function getSupabasePushSubscriptions(): Promise<AdminPushSubscription[]> {
  try {
    const list = await getSupabaseSetting<AdminPushSubscription[]>(PUSH_SETTINGS_KEY, []);
    return Array.isArray(list) ? list : [];
  } catch (err) {
    console.warn('[SupabasePush] Error loading subscriptions:', err);
    return [];
  }
}

/**
 * Saves or updates a device's push subscription in Supabase
 */
export async function saveSupabasePushSubscription(subRecord: AdminPushSubscription): Promise<boolean> {
  try {
    const current = await getSupabasePushSubscriptions();
    const endpoint = subRecord.subscription?.endpoint;
    
    // Filter out previous record with same endpoint or token
    const filtered = current.filter(
      item => item.token !== subRecord.token && item.subscription?.endpoint !== endpoint
    );

    filtered.unshift(subRecord);

    // Keep up to 100 active devices
    const updated = filtered.slice(0, 100);
    return await setSupabaseSetting(PUSH_SETTINGS_KEY, updated);
  } catch (err) {
    console.warn('[SupabasePush] Error saving subscription:', err);
    return false;
  }
}

/**
 * Dispatches notification to in-app real-time channel & system notifications list
 */
export async function broadcastNewOrderAlert(orderData: {
  orderId: string;
  customerName: string;
  phone: string;
  total: number;
  district?: string;
}): Promise<boolean> {
  try {
    const { orderId, customerName, phone, total, district } = orderData;
    const formattedTotal = '৳' + Number(total || 0).toLocaleString('en-IN');
    
    // Save to system notifications for in-app alert bell
    const allNotifs = await getSupabaseSetting<any[]>('system_notifications', []);
    const newNotif = {
      id: `order_notif_${orderId}_${Date.now()}`,
      type: 'new_order',
      title: `🛍️ নতুন অর্ডার - ${formattedTotal}`,
      message: `${customerName || 'কাস্টমার'} (${phone || 'N/A'}) • ${district || 'ঢাকা'} • অর্ডার #${String(orderId).slice(-6).toUpperCase()}`,
      orderId: String(orderId),
      total: Number(total),
      read: false,
      createdAt: new Date().toISOString()
    };
    
    await setSupabaseSetting('system_notifications', [newNotif, ...allNotifs.slice(0, 99)]);
    return true;
  } catch (err) {
    console.warn('[SupabasePush] Error broadcasting alert:', err);
    return false;
  }
}
