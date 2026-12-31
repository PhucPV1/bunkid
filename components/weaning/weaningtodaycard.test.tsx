import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { artMark } from "@/components/ui/testTree";
import { dayWithoutFat, LONG_AGO, NOW, TODAY } from "@/lib/rules/testMeals";
import { weaningToday } from "@/lib/rules/weaningDays";
import type { LogRow } from "@/lib/supabase/rows";
import { WeaningTodayCard } from "./WeaningTodayCard";

const today = (logs: LogRow[]) =>
  weaningToday({ logs, now: NOW, ageDays: 212, learningFrom: LONG_AGO });
// The four group tiles: the only elements 32 px high.
const tiles = (html: string) =>
  [...html.matchAll(/<span class="([^"]*)">([^<]*)<\/span>/g)]
    .filter((match) => match[1].split(" ").includes("h-8"))
    .map((match) => ({
      text: match[2],
      dashed: match[1].split(" ").includes("border-dashed"),
    }));

// Spec 2026-12-30 R71, R90–R93, R119 (T26).
describe("WeaningTodayCard", () => {
  it("C1/C27: says how many meals there were, which groups they had and what the next one should have", () => {
    const html = renderToStaticMarkup(
      <WeaningTodayCard today={today(dayWithoutFat(TODAY))} />,
    );
    expect(html).toContain(">Ăn dặm hôm nay<");
    expect(html).toContain(">Đã ăn 3 bữa · nên 1–2 bữa<");
    expect(html).toMatch(/class="[^"]*\bbg-warn-soft\b[^"]*">Còn thiếu</);
    expect(tiles(html)).toEqual([
      { text: "✓ Tinh bột", dashed: false },
      { text: "✓ Đạm", dashed: false },
      { text: "✓ Rau quả", dashed: false },
      { text: "Chất béo", dashed: true },
    ]);
    expect(html).toContain(">Bữa sau nên có chất béo.<");
    expect(html).toContain("bg-cat-solids/15");
    expect(html).toContain(artMark("solids"));
    // On the page Ăn dặm the card has nothing to tap.
    expect(html).not.toContain("<a");
    expect(html).not.toContain("<button");
  });

  it("C1/C28: with an address the whole card is one link; a day with no meal has four dashed tiles, no chip and no note", () => {
    const html = renderToStaticMarkup(
      <WeaningTodayCard today={today([])} href="/an-dam?tu=hom-nay" />,
    );
    expect(html).toMatch(/^<a [^>]*href="\/an-dam\?tu=hom-nay"[^>]*>.*<\/a>$/s);
    expect(html.match(/<a /g)).toHaveLength(1);
    expect(html).toContain(">Chưa ghi bữa nào · nên 1–2 bữa<");
    expect(tiles(html)).toEqual(
      ["Tinh bột", "Đạm", "Rau quả", "Chất béo"].map((text) => ({
        text,
        dashed: true,
      })),
    );
    expect(html).not.toContain("rounded-full px-2.5");
    expect(html).not.toContain("Bữa sau");
    expect(html).not.toContain("14 ngày đầu");
  });
});
