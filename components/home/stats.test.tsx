import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { artMark, hostElements } from "@/components/ui/testTree";
import type { HomeStatTile } from "@/lib/rules/summaryText";
import type { LogRow } from "@/lib/supabase/rows";
import { ICON_PATHS } from "@/lib/ui/icons";
import { RecentCard } from "./RecentCard";
import { GROUP_LABEL } from "./sectionTitle";
import { StatsSection } from "./StatsSection";

const NOW = new Date("2026-11-14T05:00:00Z");
const tile = (
  label: string,
  value: string,
  note: string,
  tone: HomeStatTile["tone"],
  explain: string | null = null,
): HomeStatTile => ({ label, value, note, tone, explain });
const tiles: HomeStatTile[] = [
  tile("Giấc ngủ", "13g 5p", "Bình thường", "good"),
  tile("Cữ bú", "8", "Bình thường", "good"),
  tile("Tã ướt", "6", "Đánh giá sau 24 giờ đầu", "muted"),
];
// Every <p> of the section as [class, text].
const P_TAG = /<p class="([^"]*)">([^<]+)<\/p>/g;
const lines = (html: string) =>
  [...html.matchAll(P_TAG)].map((m) => [m[1], m[2]]);
const bottle = (i: number): LogRow =>
  ({
    id: `b${i}`,
    baby_id: "b1",
    type: "bottle",
    started_at: new Date(NOW.getTime() - i * 3_600_000).toISOString(),
    ended_at: new Date(NOW.getTime() - i * 3_600_000).toISOString(),
    details: { ml: 90, milk: "formula" },
    note: null,
    created_by: "u1",
    created_at: NOW.toISOString(),
    updated_at: NOW.toISOString(),
  }) as LogRow;

// Spec 2026-11-19 §3.5.
describe("StatsSection", () => {
  it("shows a group label, three tiles and the totals line", () => {
    const html = renderToStaticMarkup(
      <StatsSection
        tiles={tiles}
        totals="Bình 180 ml · Tã bẩn 2"
        vitaminD={null}
      />,
    );
    expect(html).toContain(`<h2 class="${GROUP_LABEL}">24 giờ qua</h2>`);
    expect(html).toContain("grid-cols-3");
    expect(html).toContain(">13g 5p</span>");
    expect(html).toContain(">Bình thường</span>");
    expect(html).toContain("text-good");
    expect(lines(html)).toEqual([
      [
        "px-1 text-[13px] leading-[18px] text-muted tabular-nums",
        "Bình 180 ml · Tã bẩn 2",
      ],
    ]);
  });

  it("links to Thống kê from the title row, with a 44 px tall touch target", () => {
    const html = renderToStaticMarkup(
      <StatsSection tiles={tiles} totals={null} vitaminD={null} />,
    );
    // Spec 2026-12-24 (lần 2) R39: the page comes back to Hôm nay.
    const link =
      html.match(/<a [^>]*href="\/thong-ke\?tu=hom-nay"[^>]*>/)?.[0] ?? "";
    expect(link).toContain("min-h-11");
    expect(link).toContain("text-[13px]");
    expect(link).toContain("font-semibold");
    expect(link).toContain("text-accent-text");
    expect(html).toContain(
      '>Thống kê<svg width="14" height="14" viewBox="0 0 24 24"',
    );
    expect(html).toContain(`d="${ICON_PATHS.chevronRight}"`);
    expect(html.indexOf("24 giờ qua")).toBeLessThan(html.indexOf("Thống kê"));
    expect(html.indexOf("Thống kê")).toBeLessThan(html.indexOf("grid-cols-3"));
  });

  it("explains each yellow or red rating under the tiles, in tile order", () => {
    const rated = [
      tile("Giấc ngủ", "9g", "Cần chú ý", "warn", "Bé ngủ ít hơn chuẩn"),
      tile("Cữ bú", "5", "Cần chú ý", "warn", "Ít cữ bú hơn chuẩn"),
      tile("Tã ướt", "2", "Báo bác sĩ", "danger", "Rất ít tã ướt"),
    ];
    const html = renderToStaticMarkup(
      <StatsSection tiles={rated} totals="Tã bẩn 1" vitaminD={null} />,
    );
    expect(lines(html)).toEqual([
      ["px-1 text-[13px] leading-[18px] text-warn", "Bé ngủ ít hơn chuẩn"],
      ["px-1 text-[13px] leading-[18px] text-warn", "Ít cữ bú hơn chuẩn"],
      ["px-1 text-[13px] leading-[18px] text-danger", "Rất ít tã ướt"],
      ["px-1 text-[13px] leading-[18px] text-muted tabular-nums", "Tã bẩn 1"],
    ]);
    expect(html.indexOf("Bé ngủ ít hơn chuẩn")).toBeGreaterThan(
      html.indexOf("Báo bác sĩ"),
    );
  });

  it("draws no line at all when no rating needs a word and the totals are zero", () => {
    const html = renderToStaticMarkup(
      <StatsSection tiles={tiles} totals={null} vitaminD={null} />,
    );
    expect(lines(html)).toEqual([]);
    expect(html).not.toContain("<p ");
  });

  // Spec 2026-12-24 (lần 2) R23: the time of today's Vitamin D closes the
  // section, in the type of the totals line.
  it("ends with the Vitamin D line, after the totals line when there is one", () => {
    const muted = "px-1 text-[13px] leading-[18px] text-muted tabular-nums";
    const both = renderToStaticMarkup(
      <StatsSection
        tiles={tiles}
        totals="Bình 180 ml · Tã bẩn 2"
        vitaminD="08:10"
      />,
    );
    expect(lines(both)).toEqual([
      [muted, "Bình 180 ml · Tã bẩn 2"],
      [muted, "Vitamin D đã uống 08:10"],
    ]);
    const alone = renderToStaticMarkup(
      <StatsSection tiles={tiles} totals={null} vitaminD="08:10" />,
    );
    expect(lines(alone)).toEqual([[muted, "Vitamin D đã uống 08:10"]]);
    expect(alone.endsWith(">Vitamin D đã uống 08:10</p></section>")).toBe(true);
  });
});

describe("RecentCard", () => {
  it("lists at most six records with chip, description, who and time", () => {
    const logs = [1, 2, 3, 4, 5, 6, 7].map(bottle);
    const html = renderToStaticMarkup(
      <RecentCard
        logs={logs}
        now={NOW}
        nameOf={() => "Ba"}
        pending={new Set(["b1"])}
        onOpen={() => {}}
      />,
    );
    expect(html).toContain(">Gần đây</h2>");
    expect(html).toContain('href="/nhat-ky"');
    expect(html).toContain(">Tất cả</a>");
    // "<li " with the space: an art icon's <linearGradient> also starts with "<li".
    expect(html.match(/<li /g)).toHaveLength(6);
    expect(html).toContain("bg-cat-bottle/15 text-cat-bottle");
    // Spec 2026-12-24 R13: the art icon, 20 px in the 32 px chip.
    expect(html.split(artMark("bottle"))).toHaveLength(7);
    expect(html.match(/width="20" height="20"/g)).toHaveLength(6);
    expect(html).not.toContain(`d="${ICON_PATHS.bottle}"`);
    expect(html).toContain(">Bình 90 ml sữa công thức</span>");
    expect(html).toContain(">11:00</span>");
    expect(html).toContain("Ba");
    expect(html.match(/aria-label="Chờ đồng bộ"/g)).toHaveLength(1);
  });

  it("spec 2026-11-27 §6.2: a symptom row reads Cả ngày instead of its time", () => {
    const symptom = {
      ...bottle(1),
      id: "y1",
      type: "symptom",
      details: { codes: ["cough"] },
    } as LogRow;
    const html = renderToStaticMarkup(
      <RecentCard
        logs={[symptom]}
        now={NOW}
        nameOf={() => "Ba"}
        pending={new Set()}
        onOpen={() => {}}
      />,
    );
    expect(html).toContain(">Cả ngày</span>");
    expect(html).not.toContain(">11:00</span>");
  });

  // Spec 2026-12-30 R26.
  it("A1 C10: the row of an old-style Ăn dặm meal wears the orange of Ăn dặm", () => {
    const meal = {
      ...bottle(2),
      id: "m1",
      type: "solids",
      details: { food: "Cháo bí đỏ", amount: "some", isNew: false },
    } as LogRow;
    const html = renderToStaticMarkup(
      <RecentCard
        logs={[bottle(1), meal]}
        now={NOW}
        nameOf={() => "Ba"}
        pending={new Set()}
        onOpen={() => {}}
      />,
    );
    const rows = html
      .split("<button")
      .filter((part) => part.includes("Ăn dặm · Cháo bí đỏ · vừa"));
    expect(rows).toHaveLength(1);
    expect(rows[0]).toContain("bg-cat-solids/15 text-cat-solids");
    expect(rows[0]).not.toContain("bg-cat-bottle/15");
  });

  // Spec 2026-12-16 R34 (T14).
  it("every row is a button with a chevron that opens its log", () => {
    const logs = [1, 2, 3, 4, 5, 6, 7].map(bottle);
    const onOpen = vi.fn();
    const tree = RecentCard({
      logs,
      now: NOW,
      nameOf: () => "Ba",
      pending: new Set(),
      onOpen,
    });
    const html = renderToStaticMarkup(tree);
    expect(html.match(/<li [^>]*><button type="button"/g)).toHaveLength(6);
    expect(html.match(/min-h-\[60px\] w-full/g)).toHaveLength(6);
    expect(html.split(`d="${ICON_PATHS.chevronRight}"`)).toHaveLength(7);
    // Long text wraps to a second line instead of being cut on the first.
    expect(html).not.toContain("truncate");
    expect(html.match(/line-clamp-2/g)).toHaveLength(6);
    const rows = hostElements(tree, "button");
    (rows[2].props.onClick as () => void)();
    expect(onOpen.mock.calls).toEqual([[logs[2]]]);
  });

  // Spec 2026-12-24 R104: a type from a newer release keeps its row, without a chip.
  it("draws a row without a chip for a type it does not know", () => {
    const html = renderToStaticMarkup(
      <RecentCard
        logs={[{ ...bottle(1), type: "teeth", details: {} } as LogRow]}
        now={NOW}
        nameOf={() => "Ba"}
        pending={new Set()}
        onOpen={() => {}}
      />,
    );
    expect(html.match(/<li /g)).toHaveLength(1);
    expect(html).not.toContain("size-8");
    // The row keeps its arrow; it has no art icon.
    expect(html).not.toContain('viewBox="0 0 64 64"');
  });

  it("says so when nothing was logged", () => {
    const html = renderToStaticMarkup(
      <RecentCard
        logs={[]}
        now={NOW}
        nameOf={() => "Ba"}
        pending={new Set()}
        onOpen={() => {}}
      />,
    );
    expect(html).toContain("Chưa có ghi chép nào trong 24 giờ qua.");
    expect(html).not.toContain("<li");
  });
});
