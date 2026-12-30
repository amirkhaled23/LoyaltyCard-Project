import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

export async function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  // A sign-in code that lands anywhere but the callback route is a session
  // waiting to be exchanged. Supabase sends the code to the project's Site URL
  // when the exact redirect it was given is not on its allow list, which put a
  // shop owner on the marketing page with "?code=..." in the URL instead of
  // signed in. Forward it to the route that can finish the job, keeping the
  // rest of the query (next, error) with it.
  if ((pathname === "/" || pathname === "/login") && request.nextUrl.searchParams.has("code")) {
    const callback = request.nextUrl.clone();
    callback.pathname = "/auth/callback";
    return NextResponse.redirect(callback, 302);
  }
  // Strip UTF-8 BOM (%EF%BB%BF or \uFEFF) from URLs
  if (pathname.includes("%EF%BB%BF") || pathname.includes("\uFEFF")) {
    const cleanPath = pathname
      .replace(/%EF%BB%BF/gi, "")
      .replace(/\uFEFF/g, "");
    const url = request.nextUrl.clone();
    url.pathname = cleanPath || "/";
    url.search = search;
    return NextResponse.redirect(url, 308);
  }

  const isProtected =
    pathname.startsWith("/app") ||
    pathname === "/pay" ||
    pathname.startsWith("/pay/") ||
    pathname === "/onboarding" ||
    pathname.startsWith("/onboarding/");

  if (!isProtected) {
    return NextResponse.next();
  }

  // The owner layout needs the path to keep /app/billing open for an expired
  // shop; a layout cannot read the URL by itself.
  const requestHeaders = new Headers(request.headers);
  if (pathname.startsWith("/app")) {
    requestHeaders.set("x-pathname", pathname);
  }

  let response = NextResponse.next({ request: { headers: requestHeaders } });

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseAnonKey) {
    return response;
  }

  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        response = NextResponse.next({ request: { headers: requestHeaders } });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options)
        );
      },
    },
  });

  let isAuthenticated = false;
  try {
    const { data } = await supabase.auth.getClaims();
    if ((data?.claims as { sub?: string } | null)?.sub) {
      isAuthenticated = true;
    }
  } catch {
    // Fall back to the auth server check below.
  }
  if (!isAuthenticated) {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    isAuthenticated = Boolean(user);
  }

  if (!isAuthenticated) {
    const staleAuthCookies = request.cookies
      .getAll()
      .filter((c) => /^sb-[a-z0-9-]+-auth-token/i.test(c.name));

    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.search = "";
    if (!(pathname === "/app" && !search)) {
      loginUrl.searchParams.set("next", `${pathname}${search}`);
    }
    if (staleAuthCookies.length > 0) {
      loginUrl.searchParams.set("reason", "session_expired");
    }

    const redirectResponse = NextResponse.redirect(loginUrl);
    staleAuthCookies.forEach((c) => {
      redirectResponse.cookies.set(c.name, "", { path: "/", maxAge: 0 });
    });
    return redirectResponse;
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
