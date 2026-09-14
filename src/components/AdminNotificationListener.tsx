import React, { useEffect, useState } from 'react';
import { useAuthStore } from '../store/useAuthStore';
import { isPushSupported, getNotificationPermission, subscribeToWebPush } from '../lib/webPushClient';
import { Bell, BellRing, X, ShieldAlert } from 'lucide-react';

export default function AdminNotificationListener() {
  const { user } = useAuthStore();
  const [showPrompt, setShowPrompt] = useState(false);
  const [isEnabling, setIsEnabling] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  // Check if user has admin/seller privileges
  const isAdmin = 
    user && 
    (user.role === 'admin' || 
     user.role === 'seller' || 
     user.email?.toLowerCase().trim() === 'xmrezaul.karim998@gmail.com' ||
     user.email?.toLowerCase().trim() === 'admin@raredreamsbd.com');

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

  if (!isAdmin || !showPrompt) {
    return null;
  }

  return (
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
  );
}
