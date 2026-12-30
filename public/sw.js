const CACHE_NAME = "stamp-staff-v6";
const CARD_CACHE = "stamp-cards-v2";
const KEEP = [CACHE_NAME, CARD_CACHE];

const OFFLINE_HTML = `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>من غير نت — سيل</title></head><body style="margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#FBF8F4;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Tahoma,Arial,sans-serif;color:#1C1917;text-align:center;padding:24px"><div><p style="font-size:18px;font-weight:700;margin:0 0 8px">النت واقف دلوقتي</p><p style="font-size:14px;color:#57534E;margin:0">افتح الصفحة تاني أول ما النت يرجع، وكارتك هيفتح عادي.</p></div></body></html>`;

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((k) => !KEEP.includes(k)).map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Wallet pass endpoints and live gift-state reads are never cached and never
  // intercepted: stale data there breaks add-to-wallet or double-gift checks.
  if (
    url.pathname.startsWith("/api/wallet/") ||
    url.pathname.startsWith("/api/staff/gifts")
  )
    return;

  // Customer card: keep the last known card so it still opens offline.
  if (url.pathname.startsWith("/c/") || url.pathname.startsWith("/api/card/")) {
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res && res.ok) {
            const clone = res.clone();
            caches.open(CARD_CACHE).then((cache) => cache.put(request, clone));
          }
          return res;
        })
        .catch(async () => {
          const cached = await caches.match(request);
          if (cached) return cached;
          if (request.mode === "navigate") {
            return new Response(OFFLINE_HTML, {
              status: 200,
              headers: { "Content-Type": "text/html; charset=utf-8" },
            });
          }
          return new Response("{}", {
            status: 503,
            headers: { "Content-Type": "application/json" },
          });
        })
    );
    return;
  }

  // Network-first with 3s timeout for staff API calls and staff pages
  if (url.pathname.startsWith("/api/staff/") || url.pathname.startsWith("/s/")) {
    event.respondWith(
      Promise.race([
        fetch(request).then((res) => {
          if (res.ok) {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
          }
          return res;
        }),
        new Promise((_, reject) =>
          setTimeout(() => reject(new Error("timeout")), 3000)
        ),
      ]).catch(() => caches.match(request))
    );
    return;
  }

  // Cache-first for immutable Next.js static assets
  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request).then((res) => {
            if (res.ok) {
              const clone = res.clone();
              caches
                .open(CACHE_NAME)
                .then((cache) => cache.put(request, clone));
            }
            return res;
          })
      )
    );
  }
});
