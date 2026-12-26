import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { buildServiceWorker, cacheVersion } from "./build-sw";

describe("buildServiceWorker", () => {
  it("fills in the cache version", () => {
    const out = buildServiceWorker(
      readFileSync("sw/sw.template.js", "utf8"),
      "abc123",
    );
    expect(out).toContain('const CACHE_VERSION = "abc123";');
    expect(out).not.toContain("__CACHE_VERSION__");
  });

  it("refuses a template without the placeholder", () => {
    expect(() => buildServiceWorker("self.x = 1;", "v")).toThrow(
      "sw.template.js has no __CACHE_VERSION__",
    );
  });
});

// Spec 2026-12-26 R21: pages are kept by version, so two deployments of one
// commit (a redeploy after a changed variable) must not share a name.
describe("cacheVersion", () => {
  it("names the commit and the deployment, or dev off Vercel", () => {
    const sha = "33f6591";
    expect(
      cacheVersion({
        VERCEL_GIT_COMMIT_SHA: sha,
        VERCEL_DEPLOYMENT_ID: "dpl_1",
      }),
    ).toBe("33f6591-dpl_1");
    expect(cacheVersion({ VERCEL_GIT_COMMIT_SHA: sha })).toBe("33f6591");
    expect(cacheVersion({})).toBe("dev");
  });
});
