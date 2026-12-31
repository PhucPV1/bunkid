import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { hostElements } from "@/components/ui/testTree";
import { bowl, logOn, mealOn } from "@/lib/rules/testMeals";
import { allergenRows, type BookRow } from "@/lib/rules/triedFoods";
import { AllergenList, BookRows } from "./TriedFoods";

// React writes "<!-- -->" between the pieces of a text; it is dropped.
const markup = (node: Parameters<typeof renderToStaticMarkup>[0]) =>
  renderToStaticMarkup(node).replaceAll("<!-- -->", "");

const food = (
  key: string,
  name: string,
  state: "reacted" | "tried" | "untried" = "untried",
  own = false,
) => ({ key, name, state, own });
const STARCH: BookRow = {
  group: "starch",
  tried: 2,
  foods: [
    food("id chao", "Cháo", "tried"),
    food("id khoai_lang", "Khoai lang", "reacted"),
    food("id ngo", "Ngô"),
    ...["a", "b", "c", "d", "e", "f", "g"].map((key) => food(key, key)),
    food("own 1", "Bánh ăn dặm", "untried", true),
    food("own 2", "Bột gói gạo sữa", "tried", true),
  ],
};

// Spec 2026-12-30 R53 (T17).
describe("BookRows", () => {
  const html = markup(<BookRows rows={[STARCH]} onPick={() => {}} />);
  const chips = [
    ...html.matchAll(/<button type="button"([^>]*)>(.*?)<\/button>/g),
  ].map((match) => ({ tag: match[1], inner: match[2] }));
  const chip = (text: string) => {
    const found = chips.filter(({ inner }) =>
      inner
        .replace(/<span.*/, "")
        .trim()
        .endsWith(text),
    );
    expect(found, text).toHaveLength(1);
    const classes = /class="([^"]*)"/.exec(found[0].tag)?.[1].split(" ") ?? [];
    return { ...found[0], classes };
  };

  it("E2/C7: the label of a row names the group with its dot, and how many of its chips were tried", () => {
    expect(html).toMatch(
      /<span aria-hidden="true" class="[^"]*\bbg-cat-diaper\b[^"]*"><\/span>Tinh bột ?<span class="font-medium">· đã thử 2 trên 12 món<\/span>/,
    );
    expect(chips).toHaveLength(12);
  });

  it("E2/C7: a chip reads its state without colour, says it opens something, and names the family's own foods", () => {
    const tried = chip("✓ Cháo");
    for (const name of ["bg-ink", "text-bg"])
      expect(tried.classes).toContain(name);
    const reacted = chip("! Khoai lang");
    for (const name of ["bg-danger-soft", "text-danger-ink"])
      expect(reacted.classes).toContain(name);
    const untried = chip("Ngô");
    expect(untried.inner).toBe("Ngô");
    expect(untried.classes).toContain("glass");
    for (const text of ["Bánh ăn dặm", "✓ Bột gói gạo sữa"])
      expect(chip(text).inner).toMatch(/>của nhà<\/span>$/);
    expect(html.match(/>của nhà</g)).toHaveLength(2);
    for (const { tag } of chips) {
      expect(tag).toContain('aria-haspopup="dialog"');
      expect(tag).not.toContain("aria-pressed");
      expect(tag).toContain("min-h-11");
    }
  });

  it("E2/C7: a tap on a chip hands the key of its food over", () => {
    const onPick = vi.fn();
    const buttons = hostElements(
      BookRows({ rows: [STARCH], onPick }),
      "button",
    );
    expect(buttons).toHaveLength(12);
    (buttons[2].props.onClick as (event: unknown) => void)({ type: "click" });
    expect(onPick.mock.calls).toEqual([["id ngo"]]);
  });
});

// Spec 2026-12-30 R51 (T17).
describe("AllergenList", () => {
  it("E2/C8: nine rows to read, not to tap, each with its state as a chip and, when there is one, a line in its colour", () => {
    const rows = allergenRows([
      mealOn("2026-12-23", bowl("trung")),
      mealOn("2026-12-24", bowl("trung", "chao")),
      mealOn("2026-12-25", bowl("sua_chua")),
      logOn(
        "2026-12-25",
        "reaction",
        { foods: [{ id: "sua_chua" }], signs: ["vomit", "rash"] },
        "11:00",
      ),
    ]);
    const html = markup(<AllergenList rows={rows} />);
    const items = html.split("<li").slice(1);
    expect(items).toHaveLength(9);
    for (const tag of ["<a ", "<button"]) expect(html).not.toContain(tag);
    expect(items[0]).toContain(">Sữa bò</span>");
    expect(items[0]).toMatch(
      /<span class="[^"]*\bfont-semibold text-danger"[^>]*>Sữa chua 25\/12: nôn<\/span>/,
    );
    expect(items[0]).toMatch(/bg-danger-soft[^>]*>Có phản ứng<\/span>/);
    expect(items[1]).toContain(">Trứng</span>");
    expect(items[1]).toMatch(
      /<span class="[^"]*\btext-muted"[^>]*>Đã ăn 2 lần<\/span>/,
    );
    expect(items[1]).toMatch(/bg-good-soft[^>]*>Ổn<\/span>/);
    for (const item of items.slice(2)) {
      expect(item).toMatch(/bg-line[^>]*>Chưa thử<\/span>/);
      // The name in its box, and the state: no line under the name, not even
      // an empty one.
      expect(item.match(/<span/g)).toHaveLength(3);
    }
  });
});
