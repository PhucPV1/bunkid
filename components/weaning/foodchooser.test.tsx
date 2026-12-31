import {
  isValidElement,
  type ComponentProps,
  type ReactElement,
  type ReactNode,
} from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { hostElements, type TreeProps } from "@/components/ui/testTree";
import { foodKey, type MealItem } from "@/lib/rules/logDetails";
import {
  catalogueChoices,
  choiceRows,
  mealChoices,
  mealVerdict,
} from "@/lib/rules/meal";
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

  // The markup of the tiles, word for word: the card "Ăn dặm hôm nay" draws
  // the same ones.
  it("C1/G2: the four group tiles are drawn exactly like this", () => {
    expect(draw({ present: ["starch", "protein"] })).toContain(
      '<div class="grid grid-cols-4 gap-1.5"><span class="flex h-8 items-center justify-center rounded-full px-1 text-xs leading-4 whitespace-nowrap bg-good-soft font-semibold text-good-ink">✓ Tinh bột</span><span class="flex h-8 items-center justify-center rounded-full px-1 text-xs leading-4 whitespace-nowrap bg-good-soft font-semibold text-good-ink">✓ Đạm</span><span class="flex h-8 items-center justify-center rounded-full px-1 text-xs leading-4 whitespace-nowrap border border-dashed border-muted font-medium text-muted">Rau quả</span><span class="flex h-8 items-center justify-center rounded-full px-1 text-xs leading-4 whitespace-nowrap border border-dashed border-muted font-medium text-muted">Chất béo</span></div>',
    );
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

// Spec 2026-12-30 R34, §5.5 item 14 (T10): a food of the family's own on a chip.
describe("FoodChooser and the foods of the family's own", () => {
  const U1 = "0b9d8f6e-3c2a-4e1b-9a7d-5f4c3b2a1e01";
  const U2 = "0b9d8f6e-3c2a-4e1b-9a7d-5f4c3b2a1e02";
  const GOI = {
    id: U1,
    name: "Bột gói gạo sữa",
    groups: ["protein", "starch"],
    allergens: ["milk"],
  };
  const BANH = {
    id: U2,
    name: "Bánh ăn dặm",
    groups: ["starch"],
    allergens: ["wheat"],
  };
  const KEY_GOI = foodKey({ own: U1 });
  const KEY_BANH = foodKey({ own: U2 });
  // The chooser with the two own foods among its chips; the biscuit and the
  // corn are foods the baby has not had.
  const drawOwn = (props: Partial<Props> = {}) =>
    draw({
      rows: choiceRows(mealChoices([GOI, BANH])),
      newKeys: new Set([KEY_BANH, "id ngo"]),
      ...props,
    });
  const chip = (html: string, name: string) =>
    buttons(html).find((button) =>
      button.text.replace(/^[✓!] /, "").startsWith(name),
    );
  // The small tags inside a chip: their classes and their words.
  const tags = (inner: string | undefined) =>
    [...(inner ?? "").matchAll(/<span class="([^"]*)">([^<]*)<\/span>/g)].map(
      (match) => ({ classes: match[1], text: match[2] }),
    );

  it("B3 C11: an own food carries the tag của nhà in place of mới, and the two tags look the same", () => {
    const html = drawOwn();
    const biscuit = chip(html, "Bánh ăn dặm");
    expect(biscuit?.inner).toMatch(/^Bánh ăn dặm ?<span[^>]*>của nhà<\/span>$/);
    expect(biscuit?.inner).not.toContain("mới");
    const corn = chip(html, "Ngô");
    expect(corn?.inner).toMatch(/^Ngô ?<span[^>]*>mới<\/span>$/);
    expect(tags(biscuit?.inner)).toHaveLength(1);
    expect(tags(corn?.inner)).toHaveLength(1);
    expect(tags(biscuit?.inner)[0].classes).toBe(tags(corn?.inner)[0].classes);
    // The cereal the baby has had is tagged too: the tag says whose food it is.
    expect(chip(html, "Bột gói gạo sữa")?.inner).toMatch(
      /^Bột gói gạo sữa ?<span[^>]*>của nhà<\/span>$/,
    );
    expect(html.match(/<span[^>]*>của nhà<\/span>/g)).toHaveLength(2);
    expect(html.match(/<span[^>]*>mới<\/span>/g)).toHaveLength(1);
  });

  it("B3 C12: a chosen own food is ticked and filled like every chosen chip, and keeps its tag", () => {
    const html = drawOwn({ selected: [KEY_GOI] });
    const cereal = chip(html, "Bột gói gạo sữa");
    expect(cereal?.inner).toMatch(
      /^✓ Bột gói gạo sữa ?<span[^>]*>của nhà<\/span>$/,
    );
    expect(cereal?.attrs).toContain(' aria-pressed="true"');
    for (const name of ["bg-ink", "text-bg"])
      expect(has(cereal?.classes ?? "", name), name).toBe(true);
  });

  it("B3 C13: an own food that caused a reaction is marked with ! on the soft red, and keeps its tag", () => {
    const html = drawOwn({ reacted: new Map([[KEY_GOI, "27/12"]]) });
    const cereal = chip(html, "Bột gói gạo sữa");
    expect(cereal?.inner).toMatch(
      /^! Bột gói gạo sữa ?<span[^>]*>của nhà<\/span>$/,
    );
    expect(cereal?.attrs).toContain(' aria-pressed="false"');
    for (const name of ["bg-danger-soft", "text-danger-ink"])
      expect(has(cereal?.classes ?? "", name), name).toBe(true);
  });
});

// Spec 2026-12-30 R39 (T14): the way in to the screen "Món của nhà".
describe("FoodChooser and Thêm món của nhà", () => {
  it("B3 G10: without onAddOwn there is no such button", () => {
    expect(draw()).not.toContain("Thêm món của nhà");
  });

  it("B3 C26: with onAddOwn, one text button ends the label line of Tinh bột, and a tap calls it", () => {
    const onAddOwn = vi.fn();
    const html = draw({ onAddOwn });
    const found = [
      ...html.matchAll(/<button([^>]*)>Thêm món của nhà<\/button>/g),
    ];
    expect(found).toHaveLength(1);
    const attrs = found[0][1];
    expect(attrs).toContain(' type="button"');
    // Something to do, not something that is on or off.
    expect(attrs).not.toContain("aria-pressed");
    for (const name of ["min-h-11", "text-accent-text"])
      expect(has(classOf(attrs), name), name).toBe(true);
    // What no test here can see, measured in a browser (plan B3, task 4):
    // the 44 px reach 13 px up into the gap above the label line and stop
    // where the chips start, 6 px under it (reaching into the chips would
    // hand them the taps on that strip), and the padding keeps the words on
    // the label's line.
    for (const name of ["-mt-[13px]", "-mb-1.5", "pt-[7px]"])
      expect(has(classOf(attrs), name), name).toBe(true);
    // After the name of the first group, before its row of chips.
    const at = [
      "></span>Tinh bột<",
      ">Thêm món của nhà</button>",
      'aria-label="Tinh bột"',
      "></span>Đạm<",
    ].map((text) => html.indexOf(text));
    expect(at.every((index) => index > -1)).toBe(true);
    expect(at).toEqual([...at].sort((a, b) => a - b));
    // The rows of chips are what they were.
    expect(groups(html).map((group) => group.buttons.length)).toEqual([
      10, 12, 18, 9,
    ]);
    press(FoodChooser({ ...base, onAddOwn }), "Thêm món của nhà");
    expect(onAddOwn).toHaveBeenCalledTimes(1);
  });
});
