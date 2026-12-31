import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ALLOWED_HOSTS = new Set([
  "maps.app.goo.gl",
  "goo.gl",
  "www.google.com",
  "google.com",
  "maps.google.com",
]);

const SHORT_HOSTS = new Set(["maps.app.goo.gl", "goo.gl"]);

const bodySchema = z.object({
  url: z.string().trim().min(6).max(1000),
});

function isValidCoord(lat: number, lng: number): boolean {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180 &&
    !(lat === 0 && lng === 0)
  );
}

function parseCoordsFromUrlString(
  raw: string
): { latitude: number; longitude: number } | null {
  const candidates = [
    // !3d<lat>!4d<lng> (most precise pin coordinates in Google Maps URLs)
    /!3d(-?\d{1,3}\.\d+)!4d(-?\d{1,3}\.\d+)/,
    // @lat,lng viewport coordinates
    /@(-?\d{1,3}\.\d+),(-?\d{1,3}\.\d+)/,
    // q=lat,lng / ll=lat,lng / center=lat,lng query params
    /[?&](?:q|ll|center|query)=(-?\d{1,3}\.\d+)(?:%2C|,)\s*(-?\d{1,3}\.\d+)/i,
    // bare /search/lat,lng path
    /\/search\/(-?\d{1,3}\.\d+),\s*(-?\d{1,3}\.\d+)/i,
  ];
  for (const re of candidates) {
    const match = raw.match(re);
    if (match) {
      const latitude = Number(match[1]);
      const longitude = Number(match[2]);
      if (isValidCoord(latitude, longitude)) {
        return {
          latitude: Number(latitude.toFixed(6)),
          longitude: Number(longitude.toFixed(6)),
        };
      }
    }
  }
  return null;
}

function parseAllowedGoogleMapsUrl(raw: string): URL | null {
  try {
    const u = new URL(raw);
    if (u.protocol !== "https:") return null;
    if (!ALLOWED_HOSTS.has(u.hostname.toLowerCase())) return null;
    return u;
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid_url" }, { status: 400 });
  }

  const url = parseAllowedGoogleMapsUrl(parsed.data.url);
  if (!url) {
    return NextResponse.json({ error: "unsupported_host" }, { status: 400 });
  }

  const direct = parseCoordsFromUrlString(url.toString());
  if (direct) {
    return NextResponse.json(direct);
  }

  if (!SHORT_HOSTS.has(url.hostname.toLowerCase())) {
    return NextResponse.json({ error: "coords_not_found" }, { status: 400 });
  }

  try {
    const res = await fetch(url.toString(), {
      method: "GET",
      redirect: "follow",
      headers: {
        "User-Agent": "Mozilla/5.0",
      },
      signal: AbortSignal.timeout(5_000),
    });

    const finalUrl = parseAllowedGoogleMapsUrl(res.url);
    if (!finalUrl) {
      return NextResponse.json({ error: "unsupported_host" }, { status: 400 });
    }

    const fromFinal = parseCoordsFromUrlString(finalUrl.toString());
    if (fromFinal) {
      return NextResponse.json(fromFinal);
    }

    const html = (await res.text()).slice(0, 60_000);
    const ogMatch = html.match(
      /property=["']og:image["'][^>]+content=["']([^"']+)["']/i
    );
    if (ogMatch) {
      const fromOg = parseCoordsFromUrlString(
        ogMatch[1].replace(/&amp;/g, "&")
      );
      if (fromOg) return NextResponse.json(fromOg);
    }

    const fromHtml = parseCoordsFromUrlString(html);
    if (fromHtml) {
      return NextResponse.json(fromHtml);
    }

    return NextResponse.json({ error: "coords_not_found" }, { status: 400 });
  } catch {
    return NextResponse.json({ error: "resolve_failed" }, { status: 400 });
  }
}
