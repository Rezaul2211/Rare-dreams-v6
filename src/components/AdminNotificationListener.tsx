import React, { useEffect, useState, useRef } from 'react';
import { useAuthStore } from '../store/useAuthStore';
import { isPushSupported, getNotificationPermission, subscribeToWebPush } from '../lib/webPushClient';
import { supabase } from '../lib/supabase';
import { playOrderNotificationSound } from '../lib/notificationAudio';
import { BellRing, X, ShoppingBag } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function AdminNotificationListener() {
  const { user } = useAuthStore();
  const [showPrompt, setShowPrompt] = useState(false);
  const [isEnabling, setIsEnabling] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [incomingOrder, setIncomingOrder] = useState<any | null>(null);
  
  // Track known order IDs to avoid duplicate alerts on startup
  const knownOrderIds = useRef<Set<string>>(new Set());
  const isInitialized = useRef<boolean>(false);

  // Check if user has admin/seller privileges
  const isAdmin = 
    user && 
    (user.role === 'admin' || 
     user.role === 'seller' || 
     user.email?.toLowerCase().trim() === 'xmrezaul.karim998@gmail.com' ||
     user.email?.toLowerCase().trim() === 'admin@raredreamsbd.com');

  // Push Permission auto-checker
  useEffect(() => {
    if (!isAdmin || dismissed) return;

    if (!isPushSupported()) return;

    const perm = getNotificationPermission();

    // If permission is already granted, automatically refresh/register subscription in the background
    if (perm === 'granted') {
      subscribeToWebPush({
        userId: user.uid,
        email: user.email,
        role: user.role || 'admin'
      }).catch((err) => {
        console.warn('[AdminNotificationListener] Auto-registration notice:', err);
      });
      return;
    }

    // If permission is default (never asked or pending), suggest enabling
    if (perm === 'default') {
      const timer = setTimeout(() => {
        setShowPrompt(true);
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [isAdmin, user, dismissed]);

  // Handle incoming new order
  const handleNewOrderReceived = (order: {
    id: string;
    customer_name?: string;
    customer_phone?: string;
    total?: number;
    customer_city?: string;
  }) => {
    if (!order || !order.id) return;
    if (knownOrderIds.current.has(order.id)) return;
    
    knownOrderIds.current.add(order.id);

    console.log('[AdminNotificationListener] NEW ORDER DETECTED:', order.id);

    // 1. Play clean loud audio chime
    playOrderNotificationSound();

    // 2. Show in-app banner toast
    setIncomingOrder({
      id: order.id,
      customerName: order.customer_name || 'কাস্টমার',
      phone: order.customer_phone || '',
      total: order.total || 0,
      city: order.customer_city || ''
    });

    // 3. Trigger native OS notification via Service Worker
    if ('serviceWorker' in navigator && Notification.permission === 'granted') {
      navigator.serviceWorker.ready.then((reg) => {
        reg.showNotification(`🛍️ নতুন অর্ডার - ৳${Number(order.total || 0).toLocaleString('en-IN')}`, {
          body: `${order.customer_name || 'কাস্টমার'} (${order.customer_phone || ''})\nঅর্ডার #${String(order.id).slice(-6).toUpperCase()}`,
          icon: '/pwa-192x192.png',
          badge: '/favicon-32x32.png',
          tag: 'order_' + order.id,
          data: { url: '/admin/orders' }
        } as any);
      }).catch(() => {});
    }
  };

  // Hybrid Real-time Database Trigger + Catch-up for missed orders + Fast Fallback Polling
  useEffect(() => {
    if (!isAdmin) return;

    // Track last seen timestamp to alert any orders placed while app was closed
    const lastSeenTime = localStorage.getItem('admin_last_checked_order_time') || new Date(Date.now() - 5 * 60 * 1000).toISOString();

    // 1. Check for any recent orders created in the last 15 minutes that were missed while closed
    supabase
      .from('orders')
      .select('id, customer_name, customer_phone, total, customer_city, created_at')
      .order('created_at', { ascending: false })
      .limit(30)
      .then(({ data }) => {
        if (data && Array.isArray(data)) {
          // Identify any unread/missed recent orders
          const recentMissed = data.filter(o => {
            if (!o.created_at) return false;
            const orderTime = new Date(o.created_at).getTime();
            const lastCheckTime = new Date(lastSeenTime).getTime();
            // Order occurred recently and after last seen time
            return orderTime > lastCheckTime && (Date.now() - orderTime < 30 * 60 * 1000);
          });

          // Populate known orders set
          data.forEach(o => knownOrderIds.current.add(o.id));

          // If there were missed orders while closed, notify immediately
          if (recentMissed.length > 0) {
            recentMissed.reverse().forEach((ord, index) => {
              setTimeout(() => {
                handleNewOrderReceived(ord);
              }, index * 1200);
            });
          }
        }
        localStorage.setItem('admin_last_checked_order_time', new Date().toISOString());
        isInitialized.current = true;
      });

    // 2. Supabase Realtime channel
    const channel = supabase
      .channel('admin_realtime_orders_v3')
      .on(
        'postgres_changes',
        {
          event: '*', // Listen to INSERT or UPSERT
          schema: 'public',
          table: 'orders'
        },
        (payload) => {
          const newRow = payload.new as any;
          if (newRow && newRow.id) {
            localStorage.setItem('admin_last_checked_order_time', new Date().toISOString());
            handleNewOrderReceived(newRow);
          }
        }
      )
      .subscribe();

    // 3. High-reliability Poller (Every 5 seconds)
    // Ensures 100% guarantee even if Supabase Realtime replication is delayed
    const interval = setInterval(async () => {
      try {
        const { data } = await supabase
          .from('orders')
          .select('id, customer_name, customer_phone, total, customer_city, created_at')
          .order('created_at', { ascending: false })
          .limit(10);

        if (data && Array.isArray(data)) {
          data.forEach(ord => {
            if (!knownOrderIds.current.has(ord.id)) {
              localStorage.setItem('admin_last_checked_order_time', new Date().toISOString());
              handleNewOrderReceived(ord);
            }
          });
        }
      } catch (err) {
        // Silent error
      }
    }, 5000);

    return () => {
      supabase.removeChannel(channel);
      clearInterval(interval);
    };
  }, [isAdmin]);

  const handleEnableNotifications = async () => {
    setIsEnabling(true);
    try {
      const res = await subscribeToWebPush({
        userId: user?.uid,
        email: user?.email,
        role: user?.role || 'admin'
      });

      if (res.success) {
        setShowPrompt(false);
      } else if (res.permission === 'denied') {
        setShowPrompt(false);
      }
    } catch (e) {
      console.warn('Notification activation notice:', e);
    } finally {
      setIsEnabling(false);
    }
  };

  const handleDismiss = () => {
    setShowPrompt(false);
    setDismissed(true);
  };

  if (!isAdmin) return null;

  return (
    <>
      {/* 1. Live Order Incoming Toast (Visible across any page when admin is active) */}
      {incomingOrder && (
        <div className="fixed top-5 right-5 z-50 max-w-md w-[calc(100vw-40px)] bg-orange-600 text-white p-4 rounded-2xl shadow-2xl border border-orange-500 flex items-start justify-between gap-3 animate-in fade-in slide-in-from-top-4 duration-300">
          <div className="flex items-start gap-3 min-w-0 flex-1">
            <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
              <ShoppingBag size={20} className="text-white animate-bounce" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-black uppercase tracking-wider bg-white/30 px-1.5 py-0.5 rounded">
                  নতুন অর্ডার
                </span>
                <span className="font-mono text-xs opacity-80">#{String(incomingOrder.id).slice(-6).toUpperCase()}</span>
              </div>
              <h4 className="text-sm font-black text-white mt-1">
                ৳{Number(incomingOrder.total || 0).toLocaleString('en-IN')} - {incomingOrder.customerName}
              </h4>
              <p className="text-xs text-orange-100 truncate mt-0.5">
                {incomingOrder.phone} {incomingOrder.city ? `• ${incomingOrder.city}` : ''}
              </p>

              <div className="pt-2 flex items-center gap-2">
                <Link
                  to="/admin/orders"
                  onClick={() => setIncomingOrder(null)}
                  className="px-3 py-1 bg-white text-orange-700 hover:bg-orange-50 rounded-lg text-xs font-bold transition-colors cursor-pointer shadow-xs inline-block"
                >
                  অর্ডারটি দেখুন
                </Link>
              </div>
            </div>
          </div>

          <button
            onClick={() => setIncomingOrder(null)}
            className="text-white/70 hover:text-white p-1 rounded-lg transition-colors cursor-pointer shrink-0"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* 2. Permission Request Prompt */}
      {showPrompt && (
        <div className="fixed bottom-5 right-5 z-50 max-w-md w-[calc(100vw-40px)] bg-neutral-900 text-white p-4 rounded-2xl shadow-2xl border border-neutral-800 flex flex-col gap-3 animate-in fade-in slide-in-from-bottom-4 duration-300">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-orange-600/20 text-orange-500 flex items-center justify-center shrink-0">
                <BellRing size={20} className="animate-pulse" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-white flex items-center gap-1.5">
                  অ্যাডমিন অর্ডার নোটিফিকেশন
                  <span className="text-[10px] bg-orange-600 px-1.5 py-0.5 rounded font-mono uppercase">Native Push</span>
                </h4>
                <p className="text-xs text-neutral-300 mt-0.5">
                  নতুন কোনো কাস্টমার অর্ডার করলে সরাসরি আপনার ফোনে যেন নোটিফিকেশন সাউন্ড সহ চলে আসে।
                </p>
              </div>
            </div>
            <button
              onClick={handleDismiss}
              className="text-neutral-400 hover:text-white p-1 rounded-lg transition-colors cursor-pointer"
            >
              <X size={16} />
            </button>
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              onClick={handleDismiss}
              className="px-3 py-1.5 text-xs font-semibold text-neutral-400 hover:text-white rounded-lg transition-colors cursor-pointer"
            >
              পরে মনে করিয়ে দিন
            </button>
            <button
              onClick={handleEnableNotifications}
              disabled={isEnabling}
              className="px-4 py-1.5 text-xs font-bold bg-orange-600 hover:bg-orange-500 text-white rounded-lg transition-colors shadow-sm flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              {isEnabling ? 'চালু করা হচ্ছে...' : 'চালু করুন'}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
