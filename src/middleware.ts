import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/** The pages a customer or a member of staff sees, where Arabic is the default. */
const ARABIC_BY_DEFAULT = [/^\/c\//, /^\/j\//, /^\/s\//];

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

  // The customer's card, the join page and the staff screen open in Arabic for
  // anyone who has not chosen a language yet: that is the language at the
  // counter. The cookie is set on the request as well as the response, so the
  // very first paint is Arabic and right-to-left with no flash of English.
  // Someone who taps EN keeps English on every later visit.
  const chosen = request.cookies.get("stamp_lang")?.value;
  if (!chosen && ARABIC_BY_DEFAULT.some((pattern) => pattern.test(pathname))) {
    request.cookies.set("stamp_lang", "ar");
    const response = NextResponse.next({ request });
    response.cookies.set("stamp_lang", "ar", {
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
      sameSite: "lax",
    });
    return response;
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
