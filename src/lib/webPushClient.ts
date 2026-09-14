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
        error: 'নোটিফিকেশন অনুমতি প্রদান করা হয়নি (Blocked/Default)।'
      };
    }

    // 2. Register Service Worker
    const registration = await navigator.serviceWorker.register('/sw.js', {
      scope: '/'
    });
    await navigator.serviceWorker.ready;

    // 3. Fetch public VAPID key from backend server
    const keyRes = await fetch('/api/push/vapid-key');
    if (!keyRes.ok) {
      throw new Error('সার্ভার থেকে VAPID কী পাওয়া যায়নি');
    }
    const { publicKey } = await keyRes.json();
    if (!publicKey) {
      throw new Error('অবৈধ VAPID পাবলিক কী');
    }

    // 4. Subscribe with PushManager
    let subscription = await registration.pushManager.getSubscription();
    if (!subscription) {
      const convertedVapidKey = urlBase64ToUint8Array(publicKey);
      subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: convertedVapidKey
      });
    }

    // 5. Send subscription object to server to register this device
    const subscribeRes = await fetch('/api/push/subscribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        subscription: subscription.toJSON(),
        userId: userData?.userId || 'admin_user',
        email: userData?.email || '',
        role: userData?.role || 'admin'
      })
    });

    const resJson = await subscribeRes.json();
    if (!subscribeRes.ok || !resJson.success) {
      throw new Error(resJson.error || 'সার্ভারে পুশ নিবন্ধন সম্পন্ন হয়নি');
    }

    console.log('[WebPush Client] Successfully subscribed device to Native Push:', resJson);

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
