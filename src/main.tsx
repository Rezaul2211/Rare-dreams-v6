import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { useStoreConfigStore } from './store/useStoreConfigStore';
import { useCategoryStore } from './store/useCategoryStore';
import { waitForSiteBootstrap } from './lib/siteBootstrap';

// Global safety catchers for cross-origin or unhandled iframe exceptions
if (typeof window !== 'undefined') {
  window.addEventListener('error', (event) => {
    if (!event.message || event.message === 'Script error.' || event.message.trim() === 'Uncaught') {
      event.preventDefault?.();
      return;
    }
  });

  window.addEventListener('unhandledrejection', (event) => {
    if (!event.reason) {
      event.preventDefault?.();
      return;
    }
    const msg = typeof event.reason === 'string' ? event.reason : event.reason?.message;
    if (!msg || msg.trim() === 'Uncaught') {
      event.preventDefault?.();
    }
  });
}

async function mountApp() {
  if (typeof window !== 'undefined') {
    let hasLocalAssets = false;
    try {
      hasLocalAssets = Boolean(
        localStorage.getItem('rare_dreams_custom_logo') &&
        localStorage.getItem('rare_dreams_hero_slides')
      );
    } catch {}

    // On a fresh browser/device, wait briefly for the parallel head pre-boot Supabase fetch
    // so genuine custom logo, hero banners, and category images render on the very first frame.
    if (!hasLocalAssets && !window.__PRELOADED_SITE_DATA__?.resolved) {
      await Promise.race([
        waitForSiteBootstrap().catch(() => null),
        new Promise((resolve) => setTimeout(resolve, 1200)),
      ]);
    }

    useStoreConfigStore.getState().hydrateFromBootstrap();
    useCategoryStore.getState().hydrateFromBootstrap();
  }

  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}

mountApp();
