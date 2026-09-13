import { createClient } from '@supabase/supabase-js';

// Default Supabase project credentials for the application
let _url = 'https://raqjssulymtgbeywdbjo.supabase.co';
try { _url = import.meta.env.VITE_SUPABASE_URL || _url; } catch (e) {}
try { _url = process.env.SUPABASE_URL || _url; } catch (e) {}
export const SUPABASE_URL = _url;

let _anon = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJhcWpzc3VseW10Z2JleXdkYmpvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzkxMDA1MTIsImV4cCI6MjA5NDY3NjUxMn0.mnEwOHMM0vRjg54dvX5LIX56lshaRbiPUNVMPrTp4xo';
try { _anon = import.meta.env.VITE_SUPABASE_ANON_KEY || _anon; } catch (e) {}
try { _anon = process.env.SUPABASE_ANON_KEY || _anon; } catch (e) {}
export const SUPABASE_ANON_KEY = _anon;

let _role = 'sb_secret_zsPYaZY-18p4c4Pm_BIFMg_mSZ_hdYP';
try { _role = import.meta.env.VITE_SUPABASE_SERVICE_ROLE_KEY || _role; } catch (e) {}
try { _role = process.env.SUPABASE_SERVICE_ROLE_KEY || _role; } catch (e) {}
export const SUPABASE_SERVICE_ROLE_KEY = _role;

// Client-side Supabase client
export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
  },
});

// Admin Supabase client for server-side operations
export const supabaseAdmin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY || SUPABASE_ANON_KEY, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
  },
});
