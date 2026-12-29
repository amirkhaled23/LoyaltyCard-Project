import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function middleware(request: NextRequest) {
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

  // The owner layout needs the path to keep /app/billing open for an expired
  // shop; a layout cannot read the URL by itself. Skip cloning headers on public
  // routes so they stay cacheable.
  if (pathname.startsWith("/app")) {
    const headers = new Headers(request.headers);
    headers.set("x-pathname", pathname);
    return NextResponse.next({ request: { headers } });
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
