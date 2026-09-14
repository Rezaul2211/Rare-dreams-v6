import { VAPID_PUBLIC_KEY } from '../constants/vapid';
import { saveSupabasePushSubscription } from './supabasePushService';

// Client-side Web Push helper for subscribing browser to Native Push
function urlBase64ToUint8Array(base64String: string) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding)
    .replace(/-/g, '+')
    .replace(/_/g, '/');

  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);

  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export interface PushSubscriptionResult {
  success: boolean;
  permission: NotificationPermission;
  error?: string;
  subscription?: PushSubscription | null;
}

/**
 * Checks if browser environment supports Service Workers and Push Notifications
 */
export function isPushSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  );
}

/**
 * Gets current notification permission state
 */
export function getNotificationPermission(): NotificationPermission {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'default';
  }
  return Notification.permission;
}

/**
 * Helper to fetch public VAPID key with instant fallback to constant
 */
export async function getVapidPublicKey(): Promise<string> {
  try {
    const res = await fetch('/api/push/vapid-key');
    if (res.ok) {
      const data = await res.json();
      if (data && data.publicKey) {
        return data.publicKey;
      }
    }
  } catch (err) {
    console.warn('[WebPush] Notice on fetching VAPID key endpoint, using built-in key:', err);
  }
  return VAPID_PUBLIC_KEY;
}

/**
 * Registers the Service Worker (`/sw.js`) and subscribes the current device to Web Push
 */
export async function subscribeToWebPush(userData?: {
  userId?: string;
  email?: string;
  role?: string;
}): Promise<PushSubscriptionResult> {
  if (!isPushSupported()) {
    return {
      success: false,
      permission: 'denied',
      error: 'আপনার ব্রাউজার বা ডিভাইসে পুশ নোটিফিকেশন সুবিধা সমর্থিত নয়।'
    };
  }

  try {
    // 1. Request notification permission
    const permission = await Notification.requestPermission();
    if (permission !== 'granted') {
      return {
        success: false,
        permission,
        error: 'নোটিফিকেশন অনুমতি প্রদান করা হয়নি (Blocked/Default)। ব্রাউজার সাইট সেটিংস থেকে নোটিফিকেশন Allow করুন।'
      };
    }

    // 2. Register Service Worker
    const registration = await navigator.serviceWorker.register('/sw.js', {
      scope: '/'
    });
    await navigator.serviceWorker.ready;

    // 3. Get VAPID public key (with embedded fallback)
    const publicKey = await getVapidPublicKey();

    // 4. Subscribe with PushManager
    let subscription = await registration.pushManager.getSubscription();
    if (!subscription) {
      const convertedVapidKey = urlBase64ToUint8Array(publicKey);
      subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: convertedVapidKey
      });
    }

    const subJson = subscription.toJSON();
    const tokenKey = subJson.endpoint ? btoa(subJson.endpoint).slice(-32) : Date.now().toString();
    const effectiveRole = userData?.role || 'admin';
    const effectiveEmail = userData?.email || '';

    // 5. Dual registration:
    // A) Sync to Supabase cloud (Always reliable across any domain or CDN)
    try {
      await saveSupabasePushSubscription({
        token: tokenKey,
        role: effectiveRole,
        userId: userData?.userId || 'admin_user',
        email: effectiveEmail,
        subscription: subJson,
        updatedAt: new Date().toISOString()
      });
      console.log('[WebPush Client] Device recorded to Supabase cloud successfully.');
    } catch (e) {
      console.warn('[WebPush Client] Supabase subscription sync notice:', e);
    }

    // B) Sync to Node.js backend server
    try {
      await fetch('/api/push/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subscription: subJson,
          token: tokenKey,
          userId: userData?.userId || 'admin_user',
          email: effectiveEmail,
          role: effectiveRole
        })
      });
    } catch (srvErr) {
      console.warn('[WebPush Client] Server direct sync notice:', srvErr);
    }

    return {
      success: true,
      permission: 'granted',
      subscription
    };
  } catch (error: any) {
    console.error('[WebPush Client] Subscription error:', error);
    return {
      success: false,
      permission: Notification.permission,
      error: error.message || 'পুশ নোটিফিকেশন চালু করার সময় সমস্যা হয়েছে।'
    };
  }
}
