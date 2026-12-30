import {
  isValidElement,
  type ComponentProps,
  type ReactElement,
  type ReactNode,
} from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { hostElements, type TreeProps } from "@/components/ui/testTree";
import type { MealItem } from "@/lib/rules/logDetails";
import { catalogueChoices, choiceRows, mealVerdict } from "@/lib/rules/meal";
import { FOOD_GROUP_DOT } from "@/lib/ui/categories";
import { FoodChooser } from "./FoodChooser";

type Props = ComponentProps<typeof FoodChooser>;

const ids = (...list: string[]): MealItem[] => list.map((id) => ({ id }));
const NAMES = ["Tinh bột", "Đạm", "Rau quả", "Chất béo"];
const base: Props = {
  rows: choiceRows(catalogueChoices()),
  selected: [],
  onToggle: () => {},
  present: [],
  verdict: mealVerdict({ items: [], learning: null }),
};
const draw = (props: Partial<Props> = {}) =>
  renderToStaticMarkup(<FoodChooser {...base} {...props} />);

const classOf = (attrs: string) => / class="([^"]*)"/.exec(attrs)?.[1] ?? "";
const has = (classes: string, name: string) =>
  classes.split(" ").includes(name);

// The four group tiles: the only elements 32 px high.
const tiles = (html: string) =>
  [...html.matchAll(/<span class="([^"]*)">([^<]*)<\/span>/g)]
    .filter((match) => has(match[1], "h-8"))
    .map((match) => ({ classes: match[1], text: match[2] }));
const lines = (html: string) =>
  [...html.matchAll(/<p class="([^"]*)">([^<]*)<\/p>/g)].map((match) => ({
    classes: match[1],
    text: match[2],
  }));
// The chip rows, each with its buttons.
const groups = (html: string) =>
  [...html.matchAll(/<div role="group"([^>]*)>(.*?)<\/div>/g)].map((match) => ({
    label: / aria-label="([^"]*)"/.exec(match[1])?.[1],
    classes: classOf(match[1]),
    buttons: [...match[2].matchAll(/<button([^>]*)>(.*?)<\/button>/g)].map(
      (button) => ({
        attrs: button[1],
        classes: classOf(button[1]),
        // What the button holds, and its text without the tags inside.
        inner: button[2],
        text: button[2].replace(/<[^>]*>/g, ""),
      }),
    ),
  }));
const buttons = (html: string) =>
  groups(html).flatMap((group) => group.buttons);

// The text a button holds, whatever it is wrapped in.
const textOf = (node: ReactNode): string =>
  typeof node === "string" || typeof node === "number"
    ? String(node)
    : Array.isArray(node)
      ? node.map(textOf).join("")
      : isValidElement<TreeProps>(node)
        ? textOf(node.props.children)
        : "";
const press = (tree: ReactNode, text: string) => {
  const found = hostElements(tree, "button").filter(
    (button: ReactElement<TreeProps>) => textOf(button.props.children) === text,
  );
  expect(found).toHaveLength(1);
  (found[0].props.onClick as () => void)();
};

// Spec 2026-12-30 R33, R34, R35 (T11): the chooser of the meal sheet.
describe("FoodChooser", () => {
  it("B1 C2: four group tiles with a dashed border, and the line that no food is chosen", () => {
    const html = draw();
    expect(tiles(html).map((tile) => tile.text)).toEqual(NAMES);
    for (const tile of tiles(html))
      for (const name of [
        "h-8",
        "text-xs",
        "leading-4",
        "border-dashed",
        "text-muted",
      ])
        expect(has(tile.classes, name), `${tile.text}: ${name}`).toBe(true);
    expect(html).not.toContain("✓");
    expect(lines(html)).toHaveLength(1);
    const [line] = lines(html);
    expect(line.text).toBe("Chưa chọn món nào.");
    for (const name of [
      "text-[13px]",
      "leading-[18px]",
      "font-semibold",
      "text-muted",
    ])
      expect(has(line.classes, name), name).toBe(true);
    // Right under the tiles, above the first row of chips.
    expect(html.indexOf(">Chất béo</span>")).toBeLessThan(html.indexOf("<p "));
    expect(html.indexOf("<p ")).toBeLessThan(html.indexOf('role="group"'));
  });

  it("B1 C3: four rows of chips named after the groups, every food of the catalogue a button", () => {
    const html = draw();
    expect(groups(html).map((group) => group.label)).toEqual(NAMES);
    expect(groups(html).map((group) => group.buttons.length)).toEqual([
      10, 12, 18, 9,
    ]);
    for (const button of buttons(html)) {
      expect(button.attrs).toContain(' type="button"');
      expect(button.attrs).toContain(' aria-pressed="false"');
      for (const name of ["min-h-11", "text-[15px]", "glass"])
        expect(has(button.classes, name), `${button.text}: ${name}`).toBe(true);
    }
    expect(groups(html)[0].buttons.map((button) => button.text)).toEqual([
      "Cháo",
      "Bột gạo",
      "Cơm nát",
      "Khoai lang",
      "Khoai tây",
      "Bún, phở",
      "Mì, nui",
      "Bánh mì",
      "Yến mạch",
      "Ngô",
    ]);
  });

  it("B1 C4: a row scrolls sideways to the edges of the sheet and never wraps; each group has its dot", () => {
    const html = draw();
    for (const group of groups(html)) {
      for (const name of ["overflow-x-auto", "-mx-5", "px-5"])
        expect(has(group.classes, name), `${group.label}: ${name}`).toBe(true);
      expect(has(group.classes, "flex-wrap")).toBe(false);
      for (const button of group.buttons)
        for (const name of ["shrink-0", "whitespace-nowrap"])
          expect(has(button.classes, name), `${button.text}: ${name}`).toBe(
            true,
          );
    }
    const dots = Object.values(FOOD_GROUP_DOT);
    NAMES.forEach((name, index) => {
      // An empty element right before the name of the group.
      const dot = new RegExp(`<span([^>]*)></span>${name}<`).exec(html);
      expect(dot, name).not.toBeNull();
      for (const cls of ["size-2", "rounded-full", dots[index]])
        expect(has(classOf(dot?.[1] ?? ""), cls), `${name}: ${cls}`).toBe(true);
    });
  });

  it("B1 C5: the groups of the bowl are ticked and filled, the chosen foods too, and an unknown verdict has no line", () => {
    const html = draw({
      selected: ["id chao", "id thit_lon", "id bi_do"],
      present: ["starch", "protein", "veg"],
      verdict: { kind: "unknown", text: null, tone: null },
    });
    expect(tiles(html).map((tile) => tile.text)).toEqual([
      "✓ Tinh bột",
      "✓ Đạm",
      "✓ Rau quả",
      "Chất béo",
    ]);
    for (const tile of tiles(html).slice(0, 3))
      for (const name of ["bg-good-soft", "text-good-ink", "font-semibold"])
        expect(has(tile.classes, name), `${tile.text}: ${name}`).toBe(true);
    expect(has(tiles(html)[3].classes, "border-dashed")).toBe(true);
    const chosen = buttons(html).filter((button) =>
      button.attrs.includes(' aria-pressed="true"'),
    );
    expect(chosen.map((button) => button.text)).toEqual([
      "✓ Cháo",
      "✓ Thịt lợn",
      "✓ Bí đỏ",
    ]);
    for (const button of chosen)
      for (const name of ["bg-ink", "text-bg"])
        expect(has(button.classes, name), `${button.text}: ${name}`).toBe(true);
    expect(
      buttons(html).filter((button) =>
        button.attrs.includes(' aria-pressed="false"'),
      ),
    ).toHaveLength(46);
    expect(html).not.toContain("<p");
  });

  it("B1 C6: the line is green when full, amber when groups are missing, grey on a learning day", () => {
    const three = ids("chao", "thit_lon", "bi_do");
    const full = lines(
      draw({
        verdict: mealVerdict({
          items: ids("chao", "thit_lon", "bi_do", "dau_an"),
          learning: false,
        }),
      }),
    );
    expect(full.map((line) => line.text)).toEqual(["Đủ 4 nhóm."]);
    expect(has(full[0].classes, "text-good")).toBe(true);
    const missing = lines(
      draw({ verdict: mealVerdict({ items: three, learning: false }) }),
    );
    expect(missing.map((line) => line.text)).toEqual(["Thiếu chất béo."]);
    expect(has(missing[0].classes, "text-warn")).toBe(true);
    const learning = lines(
      draw({ verdict: mealVerdict({ items: three, learning: true }) }),
    );
    expect(learning.map((line) => line.text)).toEqual([
      "Đang tập ăn, chưa chấm thiếu.",
    ]);
    expect(has(learning[0].classes, "text-muted")).toBe(true);
  });

  it("B1 C7: a tap on a chip hands the food's key to the sheet", () => {
    const onToggle = vi.fn();
    press(FoodChooser({ ...base, onToggle }), "Thịt lợn");
    expect(onToggle).toHaveBeenCalledTimes(1);
    expect(onToggle).toHaveBeenCalledWith("id thit_lon");
  });

  // Spec 2026-12-30 R34 (T10): the tag of a food the baby has not had yet.
  it("B2a C6: a new food carries the tag mới after its name, chosen or not, and no other chip has a tag", () => {
    const fresh = new Set(["id ngo"]);
    const inner = (html: string, name: string) =>
      buttons(html).find((button) =>
        button.text.replace(/^✓ /, "").startsWith(name),
      )?.inner;
    const html = draw({ newKeys: fresh });
    expect(inner(html, "Ngô")).toMatch(/^Ngô ?<span[^>]*>mới<\/span>$/);
    expect(inner(html, "Cháo")).toBe("Cháo");
    expect(html.match(/<span[^>]*>mới<\/span>/g)).toHaveLength(1);
    const chosen = draw({ newKeys: fresh, selected: ["id ngo"] });
    expect(inner(chosen, "Ngô")).toMatch(/^✓ Ngô ?<span[^>]*>mới<\/span>$/);
    // Without the prop no chip is tagged.
    expect(draw()).not.toContain("mới");
  });
});

// Spec 2026-12-30 R32, R36 (T12): the row of bowls the baby had lately.
describe("FoodChooser and Bát gần đây", () => {
  const BOWLS = [
    {
      keys: ["id chao", "id thit_lon", "id bi_do"],
      label: "Cháo · thịt lợn · bí đỏ",
    },
    { keys: ["id bot_gao", "id trung"], label: "Bột gạo · trứng" },
  ];

  it("B2b G1: without bowls there is no row and no label", () => {
    expect(draw()).not.toContain("Bát gần đây");
    expect(draw({ bowls: [] })).not.toContain("Bát gần đây");
  });

  it("B2b C7: the bowls sit in a row of their own between the verdict and the first group, and the row scrolls sideways", () => {
    const html = draw({ bowls: BOWLS });
    const at = [
      "Chưa chọn món nào.",
      ">Bát gần đây</span>",
      'aria-label="Tinh bột"',
    ].map((text) => html.indexOf(text));
    expect(at.every((index) => index > -1)).toBe(true);
    expect(at).toEqual([...at].sort((a, b) => a - b));
    const rows = groups(html);
    expect(rows.map((row) => row.label)).toEqual(["Bát gần đây", ...NAMES]);
    const [row] = rows;
    expect(row.buttons.map((button) => button.text)).toEqual([
      "Cháo · thịt lợn · bí đỏ",
      "Bột gạo · trứng",
    ]);
    expect(has(row.classes, "overflow-x-auto")).toBe(true);
    expect(has(row.classes, "flex-wrap")).toBe(false);
    for (const button of row.buttons) {
      for (const name of ["min-h-11", "shrink-0", "whitespace-nowrap"])
        expect(has(button.classes, name), `${button.text}: ${name}`).toBe(true);
      // A bowl is something to do, not something that is on or off.
      expect(button.attrs).toContain(' type="button"');
      expect(button.attrs).not.toContain("aria-pressed");
    }
  });

  it("B2b C8: a tap on a bowl hands its keys to the sheet", () => {
    const onBowl = vi.fn();
    press(
      FoodChooser({ ...base, bowls: BOWLS.slice(0, 1), onBowl }),
      "Cháo · thịt lợn · bí đỏ",
    );
    expect(onBowl).toHaveBeenCalledTimes(1);
    expect(onBowl).toHaveBeenCalledWith(["id chao", "id thit_lon", "id bi_do"]);
  });
});

// Spec 2026-12-30 R34, R37 (T10, T11): a food that caused a reaction before.
describe("FoodChooser and a food that caused a reaction", () => {
  const REACTED = new Map([["id trung", "27/12"]]);
  const chip = (html: string, name: string) =>
    buttons(html).find((button) =>
      button.text.replace(/^[✓!] /, "").startsWith(name),
    );
  const dangerLines = (html: string) =>
    lines(html).filter((line) => has(line.classes, "text-danger"));

  it("B2b C3: while it is not chosen, its chip is marked with ! on the soft red, and no line is added", () => {
    const html = draw({ reacted: REACTED });
    const egg = chip(html, "Trứng");
    expect(egg?.text).toBe("! Trứng");
    for (const name of ["bg-danger-soft", "text-danger-ink"])
      expect(has(egg?.classes ?? "", name), name).toBe(true);
    expect(egg?.attrs).toContain(' aria-pressed="false"');
    expect(html).not.toContain("từng gây phản ứng");
    // No other chip is marked.
    expect(
      buttons(html).filter((button) => button.text.startsWith("! ")),
    ).toHaveLength(1);
  });

  it("B2b C4: once chosen it looks like every chosen chip, and a red line under the verdict says when it reacted", () => {
    const html = draw({
      reacted: REACTED,
      selected: ["id trung"],
      present: ["protein"],
      verdict: mealVerdict({ items: ids("trung"), learning: false }),
    });
    const egg = chip(html, "Trứng");
    expect(egg?.text).toBe("✓ Trứng");
    for (const name of ["bg-ink", "text-bg"])
      expect(has(egg?.classes ?? "", name), name).toBe(true);
    expect(has(egg?.classes ?? "", "bg-danger-soft")).toBe(false);
    expect(html).not.toContain("! ");
    expect(lines(html).map((line) => line.text)).toEqual([
      "Thiếu tinh bột, rau quả và chất béo.",
      "Trứng từng gây phản ứng ngày 27/12.",
    ]);
    const [reminder] = dangerLines(html);
    expect(reminder.text).toBe("Trứng từng gây phản ứng ngày 27/12.");
    // The size of the verdict line.
    for (const name of ["text-[13px]", "leading-[18px]", "font-semibold"])
      expect(has(reminder.classes, name), name).toBe(true);
    // Above the first row of chips.
    expect(html.indexOf("từng gây phản ứng")).toBeLessThan(
      html.indexOf('role="group"'),
    );
  });

  it("B2b C5: two such foods chosen give two lines, in the order of the rows and of the chips", () => {
    const html = draw({
      reacted: new Map([
        ["id sua_chua", "27/12"],
        ["id trung", "27/12"],
      ]),
      selected: ["id sua_chua", "id trung"],
      present: ["protein"],
    });
    expect(dangerLines(html).map((line) => line.text)).toEqual([
      "Trứng từng gây phản ứng ngày 27/12.",
      "Sữa chua từng gây phản ứng ngày 27/12.",
    ]);
  });
});
