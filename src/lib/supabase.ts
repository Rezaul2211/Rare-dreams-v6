import { createClient } from '@supabase/supabase-js';

// Production Supabase project configuration (Public Client-Side)
const DEFAULT_SUPABASE_URL = 'https://raqjssulymtgbeywdbjo.supabase.co';
const DEFAULT_SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJhcWpzc3VseW10Z2JleXdkYmpvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzkxMDA1MTIsImV4cCI6MjA5NDY3NjUxMn0.mnEwOHMM0vRjg54dvX5LIX56lshaRbiPUNVMPrTp4xo';

let _url = DEFAULT_SUPABASE_URL;
try {
  if (typeof import.meta !== 'undefined' && import.meta.env?.VITE_SUPABASE_URL) {
    _url = import.meta.env.VITE_SUPABASE_URL;
  }
} catch {}

let _anon = DEFAULT_SUPABASE_ANON_KEY;
try {
  if (typeof import.meta !== 'undefined' && import.meta.env?.VITE_SUPABASE_ANON_KEY) {
    _anon = import.meta.env.VITE_SUPABASE_ANON_KEY;
  }
} catch {}

export const SUPABASE_URL = _url;
export const SUPABASE_ANON_KEY = _anon;

// Primary client-side Supabase client using public/anon key only (strictly zero service_role exposure)
export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});
