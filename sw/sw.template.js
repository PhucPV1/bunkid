// Source of public/sw.js. scripts/build-sw.ts fills in the cache version.
const CACHE_VERSION = "__CACHE_VERSION__";
const CACHE = `be-yeu-${CACHE_VERSION}`;
// Spec 2026-12-26 R19: scripts/build-sw.ts names every build made off Vercel
// "dev". A page kept under a name that never changes would never be replaced.
const LOCAL = CACHE_VERSION === "dev";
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
  "/an-dam",
  "/an-dam/lo-trinh",
  "/an-dam/da-thu",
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
const PAGE_DATA_WAIT_MS = 2000;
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
      // Spec 2026-12-26 R7: the version before stays, oldest first in keys(),
      // because the page on screen may still be of that version.
      const others = (await caches.keys()).filter((key) => key !== CACHE);
      await Promise.all(others.slice(0, -1).map((key) => caches.delete(key)));
      await self.clients.claim();
    })(),
  );
});

// Spec 2026-12-26 R20: a copy that cannot be kept (full disk) must not cost
// the page its good answer.
async function keepCopy(cache, key, response) {
  if (response.status !== 200 || response.redirected) return;
  await cache.put(key, response.clone()).catch(() => {});
}

// Spec 2026-12-26 R2–R5: a page is a static shell of this version, so the kept
// one opens at once and the network is not asked. A new version arrives as a
// new service worker and shows the next time the app is opened. Pages are kept
// by path alone: the shell is the same whatever follows the "?".
async function page(request) {
  const cache = await caches.open(CACHE);
  const { pathname } = new URL(request.url);
  // The OAuth callback URL carries a one-time code; never keep it.
  const keep = !pathname.startsWith("/auth/");
  const kept = keep ? await cache.match(pathname) : undefined;
  if (kept && !LOCAL) return kept;
  try {
    const response = await fetch(request);
    if (keep) await keepCopy(cache, pathname, response);
    return response;
  } catch {
    return kept || (await cache.match("/offline")) || Response.error();
  }
}

// Spec 2026-12-26 R6: what Next loads for a tab switch. Kept for this version
// only, so an open page of the version before gets the new data and Next then
// loads the new page. `_rsc` is a hash of the headers Next varies on.
// R22: when it does not come in time and the page itself is kept, the request
// fails, which makes Next load that page; what comes late is kept all the same.
async function pageData(request) {
  const cache = await caches.open(CACHE);
  const kept = await cache.match(request, { ignoreVary: true });
  if (kept) return kept;
  const hasPage = await cache.match(new URL(request.url).pathname);
  const loading = fetch(request).then(async (response) => {
    await keepCopy(cache, request, response);
    return response;
  });
  if (!hasPage) return loading;
  const tooLate = new Promise((_, reject) => {
    setTimeout(() => reject(new TypeError("Too slow")), PAGE_DATA_WAIT_MS);
  });
  return Promise.race([loading, tooLate]);
}

// Static files and scenes. R8: a file this version does not hold may be one
// that a page of the version before, still on screen, asks for.
async function cacheFirst(request) {
  const cache = await caches.open(CACHE);
  const cached = (await cache.match(request)) || (await caches.match(request));
  if (cached) return cached;
  const response = await fetch(request);
  await keepCopy(cache, request, response);
  return response;
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  // Supabase and every other host go straight to the network.
  if (url.origin !== self.location.origin) return;
  if (request.mode === "navigate") event.respondWith(page(request));
  else if (url.searchParams.has("_rsc")) {
    if (!LOCAL) event.respondWith(pageData(request));
  } else if (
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
