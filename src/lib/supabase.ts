import { createClient } from '@supabase/supabase-js';

// STRICTLY FORCING THE CORRECT DATABASE
// We are bypassing import.meta.env because Cloudflare Dashboard has the old keys cached/saved in its Environment Variables settings.
const SUPABASE_URL = 'https://ijopjjhqznggyiwzgoce.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_bEiyoxRI1qpBddh7McHnyQ_pPCJkL0m';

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

