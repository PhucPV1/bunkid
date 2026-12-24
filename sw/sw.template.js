// Source of public/sw.js. scripts/build-sw.ts fills in the cache version.
const CACHE_VERSION = "__CACHE_VERSION__";
const CACHE = `be-yeu-${CACHE_VERSION}`;
const SHELL = [
  "/",
  "/offline",
  "/manifest.webmanifest",
  "/icons/icon.svg",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/maskable-512.png",
  "/icons/apple-touch-icon.png",
];
// Every page is a static client shell, the same for every user, so it is safe to keep.
const PAGES = [
  "/nhat-ky",
  "/thong-ke",
  "/tang-truong",
  "/tang-truong/chieu-cao",
  "/dot-om",
  "/dot-om/chi-tiet",
  "/on-trang",
  "/nhac",
  "/anh",
  "/bao-cao",
  "/cam-nang",
  "/tien-ich",
  "/kham-pha",
  "/suc-khoe",
  "/cai-dat",
  "/cai-dat/ho-so",
  "/cai-dat/thanh-vien",
  "/cai-dat/cu-bu",
  "/cai-dat/nhac-thuoc",
  "/cai-app",
  "/dang-nhap",
  "/khai-bao-be",
  "/chua-duoc-moi",
];
const GUIDES = [
  "/khan-cap",
  "/tiem-chung",
  "/trieu-chung",
  "/benh-thuong-gap",
  "/bong-be",
  "/phat-trien",
];
// Spec 2026-12-24 R6: the 24 scenes of the home page (lib/rules/art.ts, SCENE_PATHS).
const ART = [
  "/art/scenes/awake-sang-light.svg",
  "/art/scenes/awake-sang-dark.svg",
  "/art/scenes/awake-sang-night.svg",
  "/art/scenes/awake-trua-light.svg",
  "/art/scenes/awake-trua-dark.svg",
  "/art/scenes/awake-trua-night.svg",
  "/art/scenes/awake-chieu-light.svg",
  "/art/scenes/awake-chieu-dark.svg",
  "/art/scenes/awake-chieu-night.svg",
  "/art/scenes/awake-toi-light.svg",
  "/art/scenes/awake-toi-dark.svg",
  "/art/scenes/awake-toi-night.svg",
  "/art/scenes/sleep-sang-light.svg",
  "/art/scenes/sleep-sang-dark.svg",
  "/art/scenes/sleep-sang-night.svg",
  "/art/scenes/sleep-trua-light.svg",
  "/art/scenes/sleep-trua-dark.svg",
  "/art/scenes/sleep-trua-night.svg",
  "/art/scenes/sleep-chieu-light.svg",
  "/art/scenes/sleep-chieu-dark.svg",
  "/art/scenes/sleep-chieu-night.svg",
  "/art/scenes/sleep-toi-light.svg",
  "/art/scenes/sleep-toi-dark.svg",
  "/art/scenes/sleep-toi-night.svg",
];
const FALLBACK_TITLE = "Kim Bun có thông báo mới";

function staticAssets(html) {
  return [...new Set(html.match(/\/_next\/static\/[^"'\s)<>\\]+/g) || [])];
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      await cache.addAll(SHELL);
      const optional = [...PAGES, ...GUIDES];
      // The scenes are kept too, but they are not pages: nothing is read out of them below.
      await Promise.allSettled(
        [...optional, ...ART].map((url) => cache.add(url)),
      );
      const assets = [];
      for (const url of ["/", "/offline", ...optional]) {
        const page = await cache.match(url);
        if (page) assets.push(...staticAssets(await page.text()));
      }
      await Promise.allSettled(
        [...new Set(assets)].map((url) => cache.add(url)),
      );
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)),
      );
      await self.clients.claim();
    })(),
  );
});

async function networkFirst(request) {
  const cache = await caches.open(CACHE);
  // The OAuth callback URL carries a one-time code; never keep it.
  const keep = !new URL(request.url).pathname.startsWith("/auth/");
  try {
    const response = await fetch(request);
    if (keep && response.status === 200 && !response.redirected)
      await cache.put(request, response.clone());
    return response;
  } catch {
    return (
      (await cache.match(request, { ignoreSearch: true })) ||
      (await cache.match("/offline")) ||
      Response.error()
    );
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.status === 200) await cache.put(request, response.clone());
  return response;
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  // Supabase and every other host go straight to the network.
  if (url.origin !== self.location.origin) return;
  if (request.mode === "navigate") event.respondWith(networkFirst(request));
  else if (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/art/")
  )
    event.respondWith(cacheFirst(request));
});

function readPayload(event) {
  try {
    const data = event.data ? event.data.json() : null;
    return data && typeof data === "object" ? data : {};
  } catch {
    return {};
  }
}

self.addEventListener("push", (event) => {
  const data = readPayload(event);
  const title =
    typeof data.title === "string" && data.title ? data.title : FALLBACK_TITLE;
  event.waitUntil(
    self.registration.showNotification(title, {
      body: typeof data.body === "string" ? data.body : "",
      tag: typeof data.tag === "string" ? data.tag : undefined,
      icon: "/icons/icon-192.png",
      data: { url: typeof data.url === "string" ? data.url : "/" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || "/";
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({
        type: "window",
        includeUncontrolled: true,
      });
      for (const client of windows) {
        try {
          await client.focus();
          await client.navigate(url);
          return;
        } catch {
          // An uncontrolled window cannot navigate; open a new one instead.
        }
      }
      await self.clients.openWindow(url);
    })(),
  );
});
