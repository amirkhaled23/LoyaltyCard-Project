import { cache } from "react";
import { createServerClient } from "@supabase/ssr";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";

export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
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
            // Called from a Server Component; middleware or route handles refresh
          }
        },
      },
    }
  );
}

/**
 * Who is signed in, for a page render. The session JWT is checked locally
 * against the project's signing key, so a click does not pay a round trip to
 * the auth server first. Only a token that cannot be checked that way falls
 * back to the auth server.
 */
export const getViewer = cache(
  async (): Promise<{ id: string; email: string | null } | null> => {
    const supabase = await createClient();
    try {
      const { data } = await supabase.auth.getClaims();
      const claims = data?.claims as { sub?: string; email?: string } | null;
      if (claims?.sub) {
        return { id: claims.sub, email: claims.email ?? null };
      }
    } catch {
      // fall through to the auth server
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();
    return user ? { id: user.id, email: user.email ?? null } : null;
  }
);

export function createAdminClient() {
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    }
  );
}
