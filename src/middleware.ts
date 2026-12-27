import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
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
  // shop; a layout cannot read the URL by itself.
  const headers = new Headers(request.headers);
  headers.set("x-pathname", pathname);
  return NextResponse.next({ request: { headers } });
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
