import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { photoBatches, photoPaths } from "@/lib/rules/photos";
import { knownLinks, usePhotoLinks } from "./photos";

// A server that never answers: what is drawn is what the cache already has.
vi.mock("@/lib/supabase/client", () => ({
  supabase: () => ({
    storage: {
      from: () => ({ createSignedUrls: () => new Promise(() => {}) }),
    },
  }),
}));

type Photo = { storage_path: string };
const MINUTE = 60_000;
const photo = (name: string): Photo => ({ storage_path: `f/b/${name}.jpg` });
const OLD = Array.from({ length: 30 }, (_, i) => photo(`p${i}`));
const NEW = photo("new");
const keyOf = (photos: Photo[]) => ["photo-urls", ...photoPaths(photos)];
const linksOf = (photos: Photo[], from = "https://x.test") =>
  Object.fromEntries(
    photoPaths(photos).map((path) => [path, `${from}/${path}`]),
  );

let client: QueryClient;
beforeEach(() => {
  client = new QueryClient();
});
afterEach(() => client.clear());

// The links of these photos were signed together, that many minutes ago.
const signed = (photos: Photo[], minutesAgo = 0) =>
  client.setQueryData(keyOf(photos), linksOf(photos), {
    updatedAt: Date.now() - minutesAgo * MINUTE,
  });

function draw(photos: Photo[]): Record<string, string> {
  function Probe() {
    return JSON.stringify(usePhotoLinks(photos));
  }
  const html = renderToStaticMarkup(
    createElement(QueryClientProvider, { client }, createElement(Probe)),
  );
  return JSON.parse(html.replaceAll("&quot;", '"'));
}

// Spec 2026-12-31 R17, R18.
describe("usePhotoLinks", () => {
  it("B/C1: asks for the file and the small copy of every photo, in runs of 24", () => {
    expect(draw(OLD)).toEqual({});
    const keys = client
      .getQueryCache()
      .getAll()
      .map((query) => query.queryKey);
    expect(keys).toEqual([keyOf(OLD.slice(0, 24)), keyOf(OLD.slice(24))]);
    expect(keys.map((key) => key.length - 1)).toEqual([48, 12]);
  });

  it("B/C2: a new photo shifts every run, and the old photos keep their links", () => {
    photoBatches(OLD).forEach((run) => signed(run));
    expect(draw([NEW, ...OLD])).toEqual(linksOf(OLD));
  });

  it("B/C3: links of 54 minutes ago still stand in, links of 56 minutes ago do not", () => {
    photoBatches(OLD).forEach((run) => signed(run, 54));
    expect(draw([NEW, ...OLD])).toEqual(linksOf(OLD));
    client.clear();
    photoBatches(OLD).forEach((run) => signed(run, 56));
    expect(draw([NEW, ...OLD])).toEqual({});
  });

  it("B/C3: of two links to one file, the one signed last stands in", () => {
    const now = Date.now();
    const [a, b] = OLD;
    client.setQueryData(keyOf([a, b]), linksOf([a, b], "https://late.test"), {
      updatedAt: now - MINUTE,
    });
    client.setQueryData(keyOf([a]), linksOf([a], "https://early.test"), {
      updatedAt: now - 2 * MINUTE,
    });
    expect(knownLinks(client, photoPaths([a]), now)).toEqual(
      linksOf([a], "https://late.test"),
    );
  });

  it("B/C4: a run that is signed shows, while the next one is still waiting", () => {
    signed(OLD.slice(0, 24));
    expect(draw(OLD)).toEqual(linksOf(OLD.slice(0, 24)));
  });
});
