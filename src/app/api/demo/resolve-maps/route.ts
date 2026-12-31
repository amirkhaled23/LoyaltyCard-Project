import { NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ALLOWED_HOSTS = new Set([
  "maps.app.goo.gl",
  "goo.gl",
  "www.google.com",
  "google.com",
  "maps.google.com",
  "g.page",
  "share.google",
]);

const SHORT_HOSTS = new Set(["maps.app.goo.gl", "goo.gl", "g.page", "share.google"]);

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
    /!3d(-?\d{1,3}\.\d+)!4d(-?\d{1,3}\.\d+)/,
    /@(-?\d{1,3}\.\d+),(-?\d{1,3}\.\d+)/,
    /[?&](?:q|ll|center|query)=(-?\d{1,3}\.\d+)(?:%2C|,)\s*(-?\d{1,3}\.\d+)/i,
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

function cleanPlaceName(raw: string): string {
  let name = raw
    .replace(/\+/g, " ")
    .replace(/\s*[-–—|·]\s*(Google Maps|خرائط Google).*$/i, "")
    .replace(/\s*@\s*-?\d+\.\d+.*$/, "")
    .replace(/\s+/g, " ")
    .trim();
  if (/^-?\d+(\.\d+)?\s*,\s*-?\d+(\.\d+)?$/.test(name)) return "";
  if (/^google maps$/i.test(name) || name === "خرائط Google") return "";
  if (name.length > 60) name = name.slice(0, 60).trim();
  return name;
}

function extractPlaceNameFromUrl(rawUrl: string): string {
  const placeMatch = rawUrl.match(/\/maps\/place\/([^/?#]+)/i);
  if (placeMatch?.[1]) {
    try {
      return cleanPlaceName(decodeURIComponent(placeMatch[1]));
    } catch {
      return cleanPlaceName(placeMatch[1]);
    }
  }
  try {
    const u = new URL(rawUrl);
    const q = u.searchParams.get("q") || u.searchParams.get("query") || "";
    if (q) return cleanPlaceName(q);
  } catch {
    // ignore
  }
  return "";
}

function extractPlaceNameFromHtml(html: string): string {
  const ogTitle = html.match(
    /property=["']og:title["'][^>]+content=["']([^"']+)["']/i
  );
  if (ogTitle?.[1]) {
    const cleaned = cleanPlaceName(ogTitle[1].replace(/&amp;/g, "&").replace(/&#39;/g, "'").replace(/&quot;/g, '"'));
    if (cleaned) return cleaned;
  }
  const title = html.match(/<title[^>]*>([^<]+)<\/title>/i);
  if (title?.[1]) {
    const cleaned = cleanPlaceName(title[1].replace(/&amp;/g, "&").replace(/&#39;/g, "'").replace(/&quot;/g, '"'));
    if (cleaned) return cleaned;
  }
  return "";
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
  const ip = getClientIp(request);
  const rl = checkRateLimit(`demo-maps:${ip}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "rate_limited" }, { status: 429 });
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

  const directCoords = parseCoordsFromUrlString(url.toString());
  const directName = extractPlaceNameFromUrl(url.toString());
  if (directCoords && !SHORT_HOSTS.has(url.hostname.toLowerCase())) {
    return NextResponse.json({
      latitude: directCoords.latitude,
      longitude: directCoords.longitude,
      placeName: directName,
    });
  }

  if (!SHORT_HOSTS.has(url.hostname.toLowerCase())) {
    if (directName) {
      return NextResponse.json({
        latitude: null,
        longitude: null,
        placeName: directName,
      });
    }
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
    let placeName = extractPlaceNameFromUrl(finalUrl.toString());
    let coords = fromFinal;

    if (!coords || !placeName) {
      const html = (await res.text()).slice(0, 60_000);
      if (!placeName) {
        placeName = extractPlaceNameFromHtml(html);
      }
      if (!coords) {
        const ogMatch = html.match(
          /property=["']og:image["'][^>]+content=["']([^"']+)["']/i
        );
        if (ogMatch) {
          coords = parseCoordsFromUrlString(ogMatch[1].replace(/&amp;/g, "&"));
        }
        if (!coords) {
          coords = parseCoordsFromUrlString(html);
        }
      }
    }

    if (!coords && !placeName) {
      return NextResponse.json({ error: "coords_not_found" }, { status: 400 });
    }

    return NextResponse.json({
      latitude: coords?.latitude ?? null,
      longitude: coords?.longitude ?? null,
      placeName,
    });
  } catch {
    return NextResponse.json({ error: "resolve_failed" }, { status: 400 });
  }
}
