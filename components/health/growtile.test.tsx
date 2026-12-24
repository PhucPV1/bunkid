import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { artMark } from "@/components/ui/testTree";
import { HEALTH_TILES } from "@/lib/nav";
import { ICON_PATHS } from "@/lib/ui/icons";
import { GrowTile } from "./GrowTile";

const [VACCINE, MILESTONES, MEMORIES, STATS] = HEALTH_TILES;
const NOTE = "line-clamp-2 text-[13px] leading-[18px]";
const tile = (
  item = VACCINE,
  content: Parameters<typeof GrowTile>[0]["content"] = {
    value: "3/12",
    unit: "mũi",
    note: "10/12 · Sởi",
  },
) => renderToStaticMarkup(<GrowTile item={item} content={content} />);

// Spec 2026-12-24 R44.
describe("GrowTile", () => {
  it("is one link: 140 px tall at least, 26 px corners, its category at 10% over the page colour, and an edge", () => {
    const html = tile();
    expect(html).toMatch(
      /^<a class="flex min-h-\[140px\] flex-col rounded-\[26px\] border border-edge px-4 py-3\.5 text-ink bg-bg bg-linear-to-b from-cat-temp\/10 to-cat-temp\/10" href="\/tiem-chung">/,
    );
    expect(html.match(/<a /g)).toHaveLength(1);
    expect(html).not.toContain("glass");
    expect(html).not.toContain("<button");
  });

  it("the first row is the art icon at 44 px and a muted arrow", () => {
    const html = tile();
    expect(html).toContain(
      '<svg viewBox="0 0 64 64" width="44" height="44" aria-hidden="true">',
    );
    expect(html).toContain(artMark("vaccine"));
    expect(html).toMatch(
      new RegExp(
        `<svg[^>]*width="18" height="18"[^>]*class="text-muted"[^>]*><path d="${ICON_PATHS.chevronRight}"`,
      ),
    );
    expect(html.indexOf(artMark("vaccine"))).toBeLessThan(
      html.indexOf(ICON_PATHS.chevronRight),
    );
  });

  it("then the name in ink, the value with its unit, and the note", () => {
    const html = tile();
    // The name has no colour class of its own: it takes the tile's text-ink.
    expect(html).toContain(
      '<span class="mt-2 text-[15px] leading-5 font-bold">Tiêm chủng</span>',
    );
    expect(html).not.toContain("text-cat-");
    expect(html).toContain(
      '<span class="text-[28px] leading-8 font-bold tabular-nums">3/12<span class="ml-1 text-[15px] font-semibold text-muted">mũi</span></span>',
    );
    expect(html).toContain(
      `<span class="${NOTE} text-muted">10/12 · Sởi</span>`,
    );
    const order = [">Tiêm chủng<", ">3/12<", ">10/12 · Sởi<"].map((t) =>
      html.indexOf(t),
    );
    expect(order.every((i) => i >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });

  it("no unit, no unit span", () => {
    const html = tile(VACCINE, { value: "—", note: "Mũi tiếp theo" });
    expect(html).toContain(
      '<span class="text-[28px] leading-8 font-bold tabular-nums">—</span>',
    );
  });

  it("a warning note is semibold in the warn colour", () => {
    const html = tile(VACCINE, {
      value: "0/12",
      unit: "mũi",
      note: "Quá hạn: Lao (BCG)",
      warn: true,
    });
    expect(html).toContain(
      `<span class="${NOTE} font-semibold text-warn">Quá hạn: Lao (BCG)</span>`,
    );
  });

  it.each([
    [
      VACCINE,
      "bg-bg bg-linear-to-b from-cat-temp/10 to-cat-temp/10",
      "vaccine",
      "/tiem-chung",
    ],
    [
      MILESTONES,
      "bg-bg bg-linear-to-b from-cat-diaper/10 to-cat-diaper/10",
      "milestone",
      "/phat-trien",
    ],
    [
      MEMORIES,
      "bg-bg bg-linear-to-b from-cat-feed/10 to-cat-feed/10",
      "memory",
      "/anh",
    ],
    [
      STATS,
      "bg-bg bg-linear-to-b from-cat-sleep/10 to-cat-sleep/10",
      "stats",
      "/thong-ke",
    ],
  ] as const)(
    "%o has its own tint, art icon and address",
    (item, tint, art, href) => {
      const html = tile(item, { value: "1", note: "x" });
      expect(html).toContain(`text-ink ${tint}" href="${href}"`);
      expect(html).toContain(artMark(art));
      expect(html).toContain(`>${item.label}</span>`);
    },
  );
});
