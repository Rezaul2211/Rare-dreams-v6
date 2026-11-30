import { createClient } from '@supabase/supabase-js';

// Use Cloudflare/Vite environment variables when migrating to a new Supabase project, with fallback to current project
const SUPABASE_URL = (
  ((import.meta as any).env?.VITE_SUPABASE_URL as string | undefined) ||
  'https://ijopjjhqznggyiwzgoce.supabase.co'
).trim();
const SUPABASE_ANON_KEY = (
  ((import.meta as any).env?.VITE_SUPABASE_ANON_KEY as string | undefined) ||
  'sb_publishable_bEiyoxRI1qpBddh7McHnyQ_pPCJkL0m'
).trim();

// Primary client-side Supabase client
export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});

/**
 * Returns HTTP headers with the active Supabase user's Bearer token when signed in.
 */
export async function getAuthHeaders(extra: Record<string, string> = {}): Promise<Record<string, string>> {
  const headers: Record<string, string> = { ...extra };
  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.access_token) {
      headers['Authorization'] = `Bearer ${session.access_token}`;
    }
  } catch {
    // Ignore session lookup errors; server will enforce auth if required
  }
  return headers;
}

