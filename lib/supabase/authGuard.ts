import { NextRequest } from 'next/server';
import { createClient as createSupabaseClient, SupabaseClient, User } from '@supabase/supabase-js';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

export interface VerifiedGuidelineAuth {
  user: User;
  /**
   * Supabase client bound to the authenticated user's JWT so RLS policies
   * are strictly enforced at the database and Storage layers.
   */
  userClient: SupabaseClient;
  /**
   * Server-side admin client (strictly optional, only used if service key exists
   * AND only after verifying the authenticated user above).
   */
  supabaseUrl: string;
}

/**
 * Strictly verifies a real authenticated Supabase user via either:
 *  1) Authorization: Bearer <access_token> header, or
 *  2) Supabase SSR auth cookies.
 *
 * Returns null if missing, invalid, or expired. Never falls back to any
 * auto-issued cookie or hardcoded secret key.
 */
export async function requireTrustGuidelineUser(
  req: NextRequest
): Promise<VerifiedGuidelineAuth | null> {
  const supabaseUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL || '').trim();
  const publicAnonKey = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '').trim();
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();

  if (!supabaseUrl) return null;

  const verifyKey =
    publicAnonKey && !publicAnonKey.startsWith('sb_secret_')
      ? publicAnonKey
      : serviceKey;

  if (!verifyKey) return null;

  // 1. Bearer token from client Supabase Auth session
  const authHeader = req.headers.get('authorization') || '';
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  const bearerToken = match?.[1]?.trim();

  if (bearerToken) {
    const tokenVerifier = createSupabaseClient(supabaseUrl, verifyKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data, error } = await tokenVerifier.auth.getUser(bearerToken);
    if (error || !data?.user) {
      return null;
    }

    // Bind client to the authenticated user's JWT so RLS is enforced directly
    const userClientKey =
      publicAnonKey && !publicAnonKey.startsWith('sb_secret_')
        ? publicAnonKey
        : verifyKey;

    const userClient = createSupabaseClient(supabaseUrl, userClientKey, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: {
        headers: {
          Authorization: `Bearer ${bearerToken}`,
        },
      },
    });

    return { user: data.user, userClient, supabaseUrl };
  }

  // 2. Fallback to SSR cookies (only when a public anon key is configured)
  if (publicAnonKey && !publicAnonKey.startsWith('sb_secret_')) {
    const cookieStore = await cookies();
    const ssrClient = createServerClient(supabaseUrl, publicAnonKey, {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // Read-only in some contexts
          }
        },
      },
    });
    const { data, error } = await ssrClient.auth.getUser();
    if (!error && data?.user) {
      return { user: data.user, userClient: ssrClient, supabaseUrl };
    }
  }

  return null;
}
