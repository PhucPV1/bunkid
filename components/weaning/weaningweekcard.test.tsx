import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { addDays } from "@/lib/rules/days";
import {
  bowl,
  FULL_BOWL,
  LONG_AGO,
  mealOn,
  NOW,
  TODAY,
  weekOfMeals,
} from "@/lib/rules/testMeals";
import { weaningWeek } from "@/lib/rules/weaningDays";
import type { LogRow } from "@/lib/supabase/rows";
import { ICON_PATHS } from "@/lib/ui/icons";
import { WeaningWeekCard } from "./WeaningWeekCard";

const draw = (logs: LogRow[], learningFrom = LONG_AGO) =>
  renderToStaticMarkup(
    <WeaningWeekCard week={weaningWeek({ logs, now: NOW, learningFrom })} />,
  );
const count = (html: string, text: string) => html.split(text).length - 1;
const YES = 'aria-label="có"';
const NO = 'aria-label="không có"';
const TICK = `<path d="${ICON_PATHS.check}">`;
const NAMES = ["Tinh bột", "Đạm", "Rau quả", "Chất béo", "Đủ 4 nhóm"];

// The seven cells of the row that starts with that name, each as what it
// holds: "" for an empty one.
const cells = (html: string, name: string) => {
  const from = html.indexOf(`>${name}</`);
  expect(from, name).toBeGreaterThan(-1);
  return [
    ...html
      .slice(from)
      .matchAll(/<div class="flex justify-center">(.*?)<\/div>/g),
  ]
    .slice(0, 7)
    .map((match) => match[1]);
};
const answers = (html: string, name: string) =>
  cells(html, name).map((cell) =>
    cell.includes(YES) ? "có" : cell.includes(NO) ? "không có" : cell,
  );

// Spec 2026-12-30 R73, R74 (T21).
describe("WeaningWeekCard", () => {
  it("C1/C41: a grid of the seven days by the four groups: a dot, a ring, or nothing on a day that does not count", () => {
    const html = draw(weekOfMeals(TODAY));
    expect(html).toContain(">7 ngày qua</h2>");
    const heads = [...html.matchAll(/>(T[2-7]|CN)</g)].map((match) => match[1]);
    expect(heads).toEqual(["T4", "T5", "T6", "T7", "CN", "T2", "T3"]);
    let from = 0;
    for (const name of NAMES) {
      const at = html.indexOf(`>${name}</`, from);
      expect(at, name).toBeGreaterThan(-1);
      from = at;
    }
    expect(count(html, `role="img" ${YES}`)).toBe(15);
    expect(count(html, `role="img" ${NO}`)).toBe(5);
    expect(answers(html, "Tinh bột")).toEqual([
      "có",
      "có",
      "có",
      "",
      "",
      "có",
      "không có",
    ]);
    expect(answers(html, "Đạm")).toEqual([
      "có",
      "có",
      "có",
      "",
      "",
      "có",
      "có",
    ]);
    expect(answers(html, "Rau quả")).toEqual(answers(html, "Chất béo"));
    expect(answers(html, "Chất béo")).toEqual([
      "có",
      "có",
      "có",
      "",
      "",
      "không có",
      "không có",
    ]);
    // Each row's dots wear the colour of its group.
    ["bg-cat-diaper", "bg-cat-med", "bg-cat-tummy", "bg-cat-bath"].forEach(
      (colour, index) => {
        const dots = cells(html, NAMES[index]).filter((cell) =>
          cell.includes(YES),
        );
        expect(count(html, colour), colour).toBe(dots.length);
        for (const dot of dots) expect(dot, NAMES[index]).toContain(colour);
      },
    );
    // A missing group is a ring, not a paler dot.
    const rings = NAMES.slice(0, 4)
      .flatMap((name) => cells(html, name))
      .filter((cell) => cell.includes(NO));
    expect(rings).toHaveLength(5);
    for (const ring of rings) {
      expect(ring).toContain("border-2");
      expect(ring).not.toContain("bg-");
    }
    const last = cells(html, "Đủ 4 nhóm");
    expect(
      last.map((cell) =>
        cell.includes(TICK) ? "✓" : cell.replace(/<[^>]*>/g, ""),
      ),
    ).toEqual(["✓", "✓", "✓", "", "", "–", "–"]);
  });

  it("C1/C42: under the grid the two totals, each with its chip", () => {
    const html = draw(weekOfMeals(TODAY));
    const [, totals] = html.split('<div class="h-px bg-line"></div>');
    expect(totals).toMatch(
      />Đủ 4 nhóm<.*>3 trên 5 ngày có ghi<.*class="[^"]*\bbg-line\b[^"]*">Sót 2 ngày<.*>Thịt, cá, trứng<.*>3 trên 5 ngày có ghi · nên mỗi ngày<.*class="[^"]*\bbg-warn-soft\b[^"]*">Còn thiếu</s,
    );
    expect(html).not.toContain("Chưa đủ dữ liệu 7 ngày.");
  });

  // The week above has three days of each: here the two numbers differ.
  it("C1/C42: each total has its own number and its own chip", () => {
    const html = draw([
      mealOn(addDays(TODAY, -4), FULL_BOWL),
      mealOn(addDays(TODAY, -3), FULL_BOWL),
      mealOn(addDays(TODAY, -2), bowl("trung")),
      mealOn(addDays(TODAY, -1), bowl("trung")),
    ]);
    const [, totals] = html.split('<div class="h-px bg-line"></div>');
    expect(totals).toMatch(
      />Đủ 4 nhóm<.*>2 trên 4 ngày có ghi<.*>Sót 2 ngày<.*>Thịt, cá, trứng<.*>4 trên 4 ngày có ghi · nên mỗi ngày<.*>Đều</s,
    );
  });

  it("C1/C43: with fewer than three counted days the grid stays and one line stands for the totals", () => {
    const html = draw(weekOfMeals(TODAY), "2026-12-12");
    expect(count(html, YES)).toBe(3);
    expect(count(html, NO)).toBe(5);
    expect(html).toMatch(
      /class="[^"]*\btext-muted\b[^"]*">Chưa đủ dữ liệu 7 ngày\.</,
    );
    expect(html).not.toContain("ngày có ghi");
    expect(html).not.toContain("Thịt, cá, trứng");
  });

  it("C1/C46: a week of full bowls is all dots and ticks, and both totals are even", () => {
    const html = draw(
      [1, 2, 3, 4, 5, 6, 7].map((daysAgo) =>
        mealOn(addDays(TODAY, -daysAgo), FULL_BOWL),
      ),
    );
    expect(count(html, YES)).toBe(28);
    expect(count(html, NO)).toBe(0);
    expect(count(html, TICK)).toBe(7);
    expect(html).toContain(">7 trên 7 ngày có ghi<");
    expect(html).toContain(">7 trên 7 ngày có ghi · nên mỗi ngày<");
    expect(html.match(/class="[^"]*\bbg-good-soft\b[^"]*">Đều</g)).toHaveLength(
      2,
    );
  });
});
