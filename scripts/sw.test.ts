import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { buildServiceWorker } from "./build-sw";

const ORIGIN = "https://bunkid.test";
type Listener = (event: Record<string, unknown>) => void;

// Each fake page links one static file named after it; "/" links two.
function pageHtml(url: string): string {
  if (url.startsWith("/_next/")) return `asset ${url}`;
  if (url === "/")
    return '<script src="/_next/static/chunks/app.js"></script><link href="/_next/static/css/a.css">';
  return `<script src="/_next/static/chunks${url}.js"></script>`;
}

// `failing`: the URLs cache.add() rejects, as a file that cannot be fetched.
function fakeCaches(failing: ReadonlySet<string>) {
  const stores = new Map<string, Map<string, Response>>();
  // Path and query, like the real Cache: "/a" and "/a?x=1" are two entries.
  const keyOf = (input: string | Request) => {
    const url =
      typeof input === "string" ? new URL(input, ORIGIN) : new URL(input.url);
    return url.pathname + url.search;
  };
  const open = async (name: string) => {
    if (!stores.has(name)) stores.set(name, new Map());
    const store = stores.get(name)!;
    return {
      match: async (input: string | Request) =>
        store.get(keyOf(input))?.clone(),
      put: async (input: string | Request, response: Response) => {
        store.set(keyOf(input), response);
      },
      add: vi.fn(async (url: string) => {
        if (failing.has(url)) throw new TypeError("Failed to fetch");
        store.set(keyOf(url), new Response(pageHtml(url)));
      }),
      addAll: vi.fn(async (urls: string[]) => {
        for (const url of urls)
          store.set(keyOf(url), new Response(pageHtml(url)));
      }),
    };
  };
  return {
    stores,
    api: {
      open,
      // The real caches.match looks through every cache, oldest first.
      match: async (input: string | Request) => {
        for (const store of stores.values()) {
          const found = store.get(keyOf(input));
          if (found) return found.clone();
        }
        return undefined;
      },
      keys: async () => [...stores.keys()],
      delete: async (name: string) => stores.delete(name),
    },
  };
}

function loadWorker(
  fetchImpl: (request: Request) => Promise<Response>,
  failing: ReadonlySet<string> = new Set(),
  version = "test",
) {
  const listeners: Record<string, Listener> = {};
  const caches = fakeCaches(failing);
  const windowClient = {
    focus: vi.fn(async () => undefined),
    navigate: vi.fn(async () => undefined),
  };
  const self = {
    location: { origin: ORIGIN },
    addEventListener: (type: string, listener: Listener) => {
      listeners[type] = listener;
    },
    skipWaiting: vi.fn(async () => undefined),
    registration: { showNotification: vi.fn(async () => undefined) },
    clients: {
      claim: vi.fn(async () => undefined),
      matchAll: vi.fn(async () => [] as (typeof windowClient)[]),
      openWindow: vi.fn(async () => undefined),
    },
  };
  const source = buildServiceWorker(
    readFileSync("sw/sw.template.js", "utf8"),
    version,
  );
  new Function("self", "caches", "fetch", source)(self, caches.api, fetchImpl);
  return { listeners, caches, self, windowClient };
}

async function dispatch(listener: Listener, extra: Record<string, unknown>) {
  let waited: Promise<unknown> | undefined;
  let responded: Promise<Response> | undefined;
  listener({
    ...extra,
    waitUntil: (p: Promise<unknown>) => (waited = p),
    respondWith: (p: Promise<Response>) => (responded = p),
  });
  await waited;
  return responded ? await responded : undefined;
}

afterEach(() => vi.useRealTimers());

describe("service worker", () => {
  it("install caches the shell, every page and the static files each page links", async () => {
    const { listeners, caches, self } = loadWorker(async () => new Response());
    await dispatch(listeners.install, {});
    const store = caches.stores.get("be-yeu-test")!;
    expect([...store.keys()]).toEqual(
      expect.arrayContaining([
        "/",
        "/offline",
        "/manifest.webmanifest",
        "/icons/icon-192.png",
        "/icons/icon.svg",
        "/icons/maskable-512.png",
        "/nhat-ky",
        "/thong-ke",
        "/kham-pha",
        "/suc-khoe",
        "/tien-ich",
        "/tang-truong/chieu-cao",
        "/dot-om",
        "/dot-om/chi-tiet",
        "/cai-dat/thanh-vien",
        "/cai-dat/nhac-thuoc",
        "/dang-nhap",
        "/khan-cap",
        "/_next/static/chunks/app.js",
        "/_next/static/css/a.css",
        "/_next/static/chunks/offline.js",
        "/_next/static/chunks/nhat-ky.js",
      ]),
    );
    expect(self.skipWaiting).toHaveBeenCalled();
  });

  // Spec 2026-12-30 R7.
  it("C1/C3: install keeps the page Ăn dặm, so it opens without the network", async () => {
    const { listeners, caches } = loadWorker(async () => new Response());
    await dispatch(listeners.install, {});
    expect([...caches.stores.get("be-yeu-test")!.keys()]).toContain("/an-dam");
  });

  // Spec 2026-12-30 R7.
  it("D/C12: install keeps the page Lộ trình, so it opens without the network", async () => {
    const { listeners, caches } = loadWorker(async () => new Response());
    await dispatch(listeners.install, {});
    expect([...caches.stores.get("be-yeu-test")!.keys()]).toContain(
      "/an-dam/lo-trinh",
    );
  });

  // Spec 2026-12-30 R7.
  it("E2/C14: install keeps the page Bé đã thử, so it opens without the network", async () => {
    const { listeners, caches } = loadWorker(async () => new Response());
    await dispatch(listeners.install, {});
    expect([...caches.stores.get("be-yeu-test")!.keys()]).toContain(
      "/an-dam/da-thu",
    );
  });

  // Spec 2026-12-26 R7: a page of the version before may still be open.
  it("activate keeps this version and the one before it, and deletes the rest", async () => {
    const { listeners, caches, self } = loadWorker(async () => new Response());
    await caches.api.open("be-yeu-older");
    await caches.api.open("be-yeu-old");
    await caches.api.open("be-yeu-test");
    await dispatch(listeners.activate, {});
    expect([...caches.stores.keys()]).toEqual(["be-yeu-old", "be-yeu-test"]);
    expect(self.clients.claim).toHaveBeenCalled();
  });

  it("activate on a first install has nothing to delete", async () => {
    const { listeners, caches } = loadWorker(async () => new Response());
    await caches.api.open("be-yeu-test");
    await dispatch(listeners.activate, {});
    expect([...caches.stores.keys()]).toEqual(["be-yeu-test"]);
  });

  const navigate = (listeners: Record<string, Listener>, path: string) =>
    dispatch(listeners.fetch, {
      request: { method: "GET", url: `${ORIGIN}${path}`, mode: "navigate" },
    });

  // Spec 2026-12-26 R2, R3.
  it("a kept page opens at once, without the network", async () => {
    // A network that never answers.
    const network = vi.fn(() => new Promise<Response>(() => {}));
    const { listeners } = loadWorker(network);
    await dispatch(listeners.install, {});
    expect(await (await navigate(listeners, "/nhat-ky"))!.text()).toContain(
      "chunks/nhat-ky.js",
    );
    expect(await (await navigate(listeners, "/nhat-ky?x=1"))!.text()).toContain(
      "chunks/nhat-ky.js",
    );
    // Spec 2026-11-26 §6.1: an episode's page opens whatever its id.
    expect(
      await (await navigate(listeners, "/dot-om/chi-tiet?id=abc"))!.text(),
    ).toContain("chunks/dot-om/chi-tiet.js");
    expect(network).not.toHaveBeenCalled();
  });

  // Spec 2026-12-26 R4.
  it("a page that is not kept goes to the network, is kept, and falls back to /offline", async () => {
    let online = true;
    const network = vi.fn(async () => {
      if (!online) throw new TypeError("Failed to fetch");
      return new Response("fresh page", { status: 200 });
    });
    const { listeners } = loadWorker(network);
    await dispatch(listeners.install, {});
    expect(await (await navigate(listeners, "/trang-moi?a=1"))!.text()).toBe(
      "fresh page",
    );
    online = false;
    expect(await (await navigate(listeners, "/trang-moi?a=2"))!.text()).toBe(
      "fresh page",
    );
    expect(network).toHaveBeenCalledTimes(1);
    expect(await (await navigate(listeners, "/xem-them"))!.text()).toContain(
      "chunks/offline.js",
    );
  });

  it("a page that failed or was redirected is not kept", async () => {
    const answers = [
      new Response("not found", { status: 404 }),
      Object.defineProperty(new Response("moved"), "redirected", {
        value: true,
      }),
      new Response("fresh page"),
    ];
    const network = vi.fn(async () => answers.shift()!);
    const { listeners } = loadWorker(network);
    const text = async () => (await navigate(listeners, "/trang-moi"))!.text();
    expect(await text()).toBe("not found");
    expect(await text()).toBe("moved");
    expect(await text()).toBe("fresh page");
    expect(network).toHaveBeenCalledTimes(3);
  });

  // Spec 2026-12-26 R19: `bun run build` on this computer always writes the
  // version "dev", so a kept page would never be replaced.
  it("a build made on this computer asks the network first", async () => {
    let online = true;
    const network = vi.fn(async (request: Request) => {
      if (!online) throw new TypeError("Failed to fetch");
      return new Response(`fresh ${new URL(request.url).pathname}`);
    });
    const { listeners } = loadWorker(network, new Set(), "dev");
    await dispatch(listeners.install, {});
    expect(await (await navigate(listeners, "/nhat-ky"))!.text()).toBe(
      "fresh /nhat-ky",
    );
    expect(
      await dispatch(listeners.fetch, {
        request: {
          method: "GET",
          url: `${ORIGIN}/nhat-ky?_rsc=a1`,
          mode: "cors",
        },
      }),
    ).toBeUndefined();
    online = false;
    expect(await (await navigate(listeners, "/nhat-ky"))!.text()).toBe(
      "fresh /nhat-ky",
    );
    expect(await (await navigate(listeners, "/thong-ke"))!.text()).toContain(
      "chunks/thong-ke.js",
    );
  });

  // Spec 2026-12-26 R20.
  it("a full disk does not turn a good answer into a failure", async () => {
    const { listeners, caches } = loadWorker(
      async (request) => new Response(`net ${new URL(request.url).pathname}`),
    );
    await dispatch(listeners.install, {});
    const open = caches.api.open;
    caches.api.open = async (name) => ({
      ...(await open(name)),
      put: async () => {
        throw new DOMException("full", "QuotaExceededError");
      },
    });
    expect(await (await navigate(listeners, "/trang-moi"))!.text()).toBe(
      "net /trang-moi",
    );
    for (const path of ["/moi?_rsc=a1", "/_next/static/chunks/new.js"])
      expect(
        await (await dispatch(listeners.fetch, {
          request: { method: "GET", url: `${ORIGIN}${path}`, mode: "cors" },
        }))!.text(),
      ).toBe(`net ${path.split("?")[0]}`);
  });

  // Spec 2026-12-26 R5: the address carries a one-time code.
  it("/auth/ always goes to the network and is never kept", async () => {
    let online = true;
    const network = vi.fn(async () => {
      if (!online) throw new TypeError("Failed to fetch");
      return new Response("signed in", { status: 200 });
    });
    const { listeners, caches } = loadWorker(network);
    await dispatch(listeners.install, {});
    const callback = () => navigate(listeners, "/auth/callback?code=abc");
    expect(await (await callback())!.text()).toBe("signed in");
    expect(await (await callback())!.text()).toBe("signed in");
    expect(network).toHaveBeenCalledTimes(2);
    expect(
      [...caches.stores.get("be-yeu-test")!.keys()].some((key) =>
        key.startsWith("/auth/"),
      ),
    ).toBe(false);
    online = false;
    expect(await (await callback())!.text()).toContain("chunks/offline.js");
  });

  // Spec 2026-12-26 R3, R6: what a tab switch asks Next for.
  it("page data is kept per address, and never answers for a page", async () => {
    let online = true;
    const network = vi.fn(async (request: Request) => {
      if (!online) throw new TypeError("Failed to fetch");
      return new Response(`data ${new URL(request.url).search}`);
    });
    const { listeners } = loadWorker(network);
    await dispatch(listeners.install, {});
    const data = (path: string) =>
      dispatch(listeners.fetch, {
        request: { method: "GET", url: `${ORIGIN}${path}`, mode: "cors" },
      });
    expect(await (await data("/moi?_rsc=a1"))!.text()).toBe("data ?_rsc=a1");
    expect(await (await data("/moi?_rsc=a1"))!.text()).toBe("data ?_rsc=a1");
    expect(network).toHaveBeenCalledTimes(1);
    expect(await (await data("/moi?_rsc=b2"))!.text()).toBe("data ?_rsc=b2");
    online = false;
    expect(await (await data("/moi?_rsc=a1"))!.text()).toBe("data ?_rsc=a1");
    // Not kept and no network: the request fails, and Next loads the page.
    await expect(data("/moi?_rsc=c3")).rejects.toThrow("Failed to fetch");
    expect(await (await navigate(listeners, "/moi"))!.text()).toContain(
      "chunks/offline.js",
    );
  });

  // Spec 2026-12-26 R22: Next answers a failed request by loading the page.
  it("page data that does not come within 2 seconds fails when the page itself is kept", async () => {
    let answer = (_: Response) => {};
    const network = vi.fn(
      () => new Promise<Response>((resolve) => (answer = resolve)),
    );
    const { listeners } = loadWorker(network);
    await dispatch(listeners.install, {});
    vi.useFakeTimers();
    const data = (path: string) =>
      dispatch(listeners.fetch, {
        request: { method: "GET", url: `${ORIGIN}${path}`, mode: "cors" },
      });
    let failed = false;
    const waiting = data("/nhat-ky?_rsc=a1").catch(() => (failed = true));
    await vi.advanceTimersByTimeAsync(1999);
    expect(failed).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    await waiting;
    expect(failed).toBe(true);
    // What comes late is kept for the next time.
    answer(new Response("late data"));
    await vi.advanceTimersByTimeAsync(0);
    expect(await (await data("/nhat-ky?_rsc=a1"))!.text()).toBe("late data");
    expect(network).toHaveBeenCalledTimes(1);

    // Without a kept page there is nothing to fall back on: it waits.
    const patient = data("/moi?_rsc=a1");
    await vi.advanceTimersByTimeAsync(60_000);
    answer(new Response("slow data"));
    expect(await (await patient)!.text()).toBe("slow data");
  });

  // Spec 2026-12-26 R7, R8: only files named by their content cross versions.
  it("static files are also found in the cache of the version before; page data is not", async () => {
    const network = vi.fn(async () => new Response("from the network"));
    const { listeners, caches } = loadWorker(network);
    const before = await caches.api.open("be-yeu-old");
    await before.put("/_next/static/chunks/old.js", new Response("old chunk"));
    await before.put("/nhat-ky?_rsc=a1", new Response("old data"));
    await caches.api.open("be-yeu-test");
    const get = (path: string) =>
      dispatch(listeners.fetch, {
        request: { method: "GET", url: `${ORIGIN}${path}`, mode: "cors" },
      });
    expect(await (await get("/_next/static/chunks/old.js"))!.text()).toBe(
      "old chunk",
    );
    expect(network).not.toHaveBeenCalled();
    expect(await (await get("/nhat-ky?_rsc=a1"))!.text()).toBe(
      "from the network",
    );
  });

  it("static files are cache-first; other hosts and non-GET requests are left alone", async () => {
    const network = vi.fn(async () => new Response("asset", { status: 200 }));
    const { listeners } = loadWorker(network);
    const get = (url: string, method = "GET") =>
      dispatch(listeners.fetch, { request: { method, url, mode: "cors" } });
    await get(`${ORIGIN}/_next/static/chunks/x.js`);
    await get(`${ORIGIN}/_next/static/chunks/x.js`);
    expect(network).toHaveBeenCalledTimes(1);
    expect(await get("https://abc.supabase.co/rest/v1/logs")).toBeUndefined();
    expect(await get(`${ORIGIN}/api/x`, "POST")).toBeUndefined();
  });

  // Spec 2026-12-24 R6: the scenes of the home page.
  it("install keeps the scenes, and one that fails does not stop the install", async () => {
    const { listeners, caches, self } = loadWorker(
      async () => new Response(),
      new Set(["/art/scenes/sleep-toi-night.svg"]),
    );
    await dispatch(listeners.install, {});
    const store = caches.stores.get("be-yeu-test")!;
    expect(store.has("/art/scenes/awake-sang-light.svg")).toBe(true);
    expect(store.has("/art/scenes/sleep-toi-dark.svg")).toBe(true);
    expect(store.has("/art/scenes/sleep-toi-night.svg")).toBe(false);
    // A scene is not a page: nothing is read out of it.
    expect(
      [...store.keys()].some((key) =>
        key.startsWith("/_next/static/chunks/art"),
      ),
    ).toBe(false);
    expect(self.skipWaiting).toHaveBeenCalled();
  });

  it("scenes are cache-first", async () => {
    const network = vi.fn(async () => new Response("<svg/>", { status: 200 }));
    const { listeners } = loadWorker(network);
    const get = (path: string) =>
      dispatch(listeners.fetch, {
        request: { method: "GET", url: `${ORIGIN}${path}`, mode: "no-cors" },
      });
    expect(await (await get("/art/scenes/awake-trua-light.svg"))!.text()).toBe(
      "<svg/>",
    );
    await get("/art/scenes/awake-trua-light.svg");
    expect(network).toHaveBeenCalledTimes(1);
    expect(await get("/content/vaccines.vi.json")).toBeUndefined();
  });

  it("push always shows a notification, even with a broken payload", async () => {
    const { listeners, self } = loadWorker(async () => new Response());
    await dispatch(listeners.push, {
      data: {
        json: () => ({
          title: "Đến giờ bú rồi",
          body: "Cữ trước lúc 07:00",
          tag: "feed:b1",
          url: "/",
        }),
      },
    });
    await dispatch(listeners.push, {
      data: {
        json: () => {
          throw new SyntaxError("bad json");
        },
      },
    });
    expect(self.registration.showNotification).toHaveBeenNthCalledWith(
      1,
      "Đến giờ bú rồi",
      expect.objectContaining({
        body: "Cữ trước lúc 07:00",
        tag: "feed:b1",
        data: { url: "/" },
      }),
    );
    expect(self.registration.showNotification).toHaveBeenNthCalledWith(
      2,
      "Kim Bun có thông báo mới",
      expect.objectContaining({ data: { url: "/" } }),
    );
  });

  it("notificationclick focuses an open window or opens a new one", async () => {
    const { listeners, self, windowClient } = loadWorker(
      async () => new Response(),
    );
    const close = vi.fn();
    const click = () =>
      dispatch(listeners.notificationclick, {
        notification: { close, data: { url: "/tiem-chung" } },
      });
    await click();
    expect(self.clients.openWindow).toHaveBeenCalledWith("/tiem-chung");
    self.clients.matchAll.mockResolvedValueOnce([windowClient]);
    await click();
    expect(windowClient.focus).toHaveBeenCalled();
    expect(windowClient.navigate).toHaveBeenCalledWith("/tiem-chung");
    expect(close).toHaveBeenCalledTimes(2);
  });
});
