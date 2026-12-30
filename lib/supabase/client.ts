import { createBrowserClient } from '@supabase/ssr';

let browserClient: ReturnType<typeof createBrowserClient> | null = null;

/**
 * Returns a browser Supabase client ONLY when a valid public/publishable anon key
 * is configured via NEXT_PUBLIC_SUPABASE_ANON_KEY.
 *
 * Strictly refuses secret/service-role keys (e.g. sb_secret_...) so they are never
 * exposed to the browser or sent to Realtime WebSockets.
 */
export function createClient(): ReturnType<typeof createBrowserClient> | null {
  if (browserClient) return browserClient;

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const publicAnonKey = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '').trim();

  // Never instantiate a browser client without a key or with a secret key
  if (!supabaseUrl || !publicAnonKey || publicAnonKey.startsWith('sb_secret_')) {
    return null;
  }

  browserClient = createBrowserClient(supabaseUrl, publicAnonKey);
  return browserClient;
}
