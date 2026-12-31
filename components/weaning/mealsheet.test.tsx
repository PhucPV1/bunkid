import {
  isValidElement,
  type ComponentProps,
  type ReactElement,
  type ReactNode,
} from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ClockInput } from "@/components/quick/ClockInput";
import { DayLine } from "@/components/quick/DayLine";
import { TimeChips } from "@/components/quick/TimeChips";
import { Segmented } from "@/components/ui/Segmented";
import type { Sheet } from "@/components/ui/Sheet";
import { keptState } from "@/components/ui/testState";
import {
  findElements,
  hostElements,
  type TreeProps,
} from "@/components/ui/testTree";
import { FOODS } from "@/lib/content/foods";
import { foodKey } from "@/lib/rules/logDetails";
import {
  catalogueChoices,
  choiceRows,
  newKeys,
  orderedRows,
} from "@/lib/rules/meal";
import { foodHistory } from "@/lib/rules/weaningHistory";
import type { FoodChooser } from "./FoodChooser";
import { MealSheet } from "./MealSheet";
import type { OwnFoodSheet } from "./OwnFoodSheet";

// The write of the sheet, in place of the outbox: what "Lưu" would queue.
const add = vi.hoisted(() => vi.fn());
// The write of the screen "Món của nhà", in place of the server: what "Lưu
// món" would send.
const addOwn = vi.hoisted(() => vi.fn());
// What the sheet hands its Sheet, its chooser and the screen "Món của nhà";
// all three are still drawn. `sheet` is the Sheet drawn last, `sheets` every
// Sheet of the latest draw; the chooser and the screen are null when the
// latest draw had none.
const seen = vi.hoisted(() => ({
  sheet: null as ComponentProps<typeof Sheet> | null,
  sheets: [] as ComponentProps<typeof Sheet>[],
  chooser: null as ComponentProps<typeof FoodChooser> | null,
  ownSheet: null as ComponentProps<typeof OwnFoodSheet> | null,
}));
vi.mock("react", async (importOriginal) => {
  const { withKeptState } = await import("@/components/ui/testState");
  return withKeptState(await importOriginal<typeof import("react")>());
});
vi.mock("@/lib/data/logs", () => ({
  useAddInstant: () => ({ mutate: add, isPending: false }),
}));
// What a query hands the sheet: `data`, and what React Query says of a read
// that is in flight or that failed.
type Answer<T> = {
  data: T | undefined;
  isFetching?: boolean;
  isStale?: boolean;
  isError?: boolean;
  error?: unknown;
};
// The two queries of Ăn dặm and the list of the family's own foods: what each
// was asked with, and what it answers. `data` undefined is a list, or a first
// meal, that has not loaded.
const state = vi.hoisted(() => ({
  logs: { data: undefined } as Answer<unknown[]>,
  first: { data: undefined } as Answer<string | null>,
  own: { data: undefined } as Answer<unknown[]>,
  asked: {
    logs: [] as unknown[][],
    first: [] as unknown[][],
    own: [] as unknown[][],
    addOwn: [] as unknown[][],
  },
}));
vi.mock("@/lib/data/weaning", () => ({
  useWeaningLogs: (...args: unknown[]) => {
    state.asked.logs.push(args);
    return state.logs;
  },
  useFirstSolidsAt: (...args: unknown[]) => {
    state.asked.first.push(args);
    return state.first;
  },
}));
vi.mock("@/lib/data/ownFoods", () => ({
  useOwnFoods: (...args: unknown[]) => {
    state.asked.own.push(args);
    return state.own;
  },
  useAddOwnFood: (...args: unknown[]) => {
    state.asked.addOwn.push(args);
    return { mutate: addOwn, isPending: false };
  },
}));
vi.mock("@/lib/hooks/useOnline", () => ({ useOnline: () => true }));
vi.mock("@/components/ui/Sheet", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/components/ui/Sheet")>();
  return {
    ...actual,
    Sheet: (props: ComponentProps<typeof Sheet>) => {
      seen.sheet = props;
      seen.sheets.push(props);
      return actual.Sheet(props);
    },
  };
});
vi.mock("@/components/weaning/OwnFoodSheet", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/components/weaning/OwnFoodSheet")>();
  const { useState } = await import("react");
  return {
    OwnFoodSheet: (props: ComponentProps<typeof OwnFoodSheet>) => {
      seen.ownSheet = props;
      // testState tells states apart by the order of the useState calls, and
      // the two sheets are drawn in turn at the same place. Three states that
      // nobody sets keep what is typed on this screen off the three states of
      // the meal sheet's own Sheet.
      useState();
      useState();
      useState();
      return actual.OwnFoodSheet(props);
    },
  };
});
vi.mock("@/components/weaning/FoodChooser", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/components/weaning/FoodChooser")>();
  return {
    FoodChooser: (props: ComponentProps<typeof FoodChooser>) => {
      seen.chooser = props;
      return actual.FoodChooser(props);
    },
  };
});

// 10:00 in Vietnam on 30/12/2026.
const NOW = new Date("2026-12-30T03:00:00.000Z");
const onSaved = vi.fn();
const onClose = vi.fn();
// The food the sheet is opened with, when it is.
let chosen: string | undefined;

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
  keptState.reset();
  chosen = undefined;
  seen.sheet = null;
  seen.sheets = [];
  seen.chooser = null;
  seen.ownSheet = null;
  state.logs = { data: undefined };
  state.first = { data: undefined };
  state.own = { data: undefined };
  state.asked = { logs: [], first: [], own: [], addOwn: [] };
  add.mockReset();
  addOwn.mockReset();
  onSaved.mockReset();
  onClose.mockReset();
});
afterEach(() => {
  vi.useRealTimers();
});

const render = () => {
  keptState.rewind();
  // What this draw does not have must not be read from the draw before.
  seen.sheets = [];
  seen.chooser = null;
  seen.ownSheet = null;
  return renderToStaticMarkup(
    <MealSheet
      babyId="b1"
      userId="u1"
      onSaved={onSaved}
      onClose={onClose}
      {...(chosen === undefined ? {} : { chosen })}
    />,
  );
};
// A tap on a chip, then the sheet as it is drawn after it.
const toggle = (...keys: string[]) => {
  let html = "";
  for (const key of keys) {
    seen.chooser?.onToggle(key);
    html = render();
  }
  return html;
};
const chips = () =>
  findElements(seen.sheet?.children, (el) => el.type === TimeChips)[0]
    .props as unknown as ComponentProps<typeof TimeChips>;
const typeTime = (time: string) =>
  (
    findElements(TimeChips(chips()), (el) => el.type === ClockInput)[0]
      .props as unknown as ComponentProps<typeof ClockInput>
  ).onChange(time);
// "Đổi ngày" of "Giờ khác".
const pickDay = (day: string) =>
  (
    findElements(TimeChips(chips()), (el) => el.type === DayLine)[0]
      .props as unknown as ComponentProps<typeof DayLine>
  ).onPick(day);
// "Lượng": the segmented control of the sheet.
const chooseAmount = (value: string) => {
  const [amount] = findElements(
    seen.sheet?.children,
    (el) => el.type === Segmented && el.props.label === "Lượng",
  );
  (amount.props.onChange as (next: string) => void)(value);
  return render();
};
const pressSave = () => {
  const [form] = hostElements(seen.sheet?.children, "form");
  (form.props.onSubmit as (e: unknown) => void)({ preventDefault() {} });
};
const alertOf = (html: string) =>
  /<p role="alert"[^>]*>([^<]*)<\/p>/.exec(html)?.[1] ?? null;
const sorted = (keys: readonly string[] | undefined) =>
  [...(keys ?? [])].sort();
// The lines under the group tiles: the verdict, with its classes.
const verdicts = (html: string) =>
  [...html.matchAll(/<p class="([^"]*)">([^<]*)<\/p>/g)].map((match) => ({
    classes: match[1].split(" "),
    text: match[2],
  }));
// What a chip holds, by the name of its food.
const chipOf = (html: string, name: string) =>
  [...html.matchAll(/<button[^>]*aria-pressed="[^"]*"[^>]*>(.*?)<\/button>/g)]
    .map((match) => match[1])
    .find((inner) => inner.replace(/^✓ /, "").startsWith(name));

type Saved = { type: string; details: unknown; at: Date };
type Handlers = {
  onSuccess: (id: string) => void;
  onError: (error: unknown) => void;
};
const written = () => add.mock.calls[0] as [Saved, Handlers];

const FOUR = {
  items: [
    { id: "chao" },
    { id: "thit_lon" },
    { id: "bi_do" },
    { id: "dau_an" },
  ],
  amount: "lots",
};
// The four foods tapped out of order, "Nhiều", the time left at "Bây giờ".
const fillFour = () => {
  render();
  toggle("id dau_an", "id bi_do", "id thit_lon", "id chao");
  chooseAmount("lots");
};

// Spec 2026-12-30 R32, R34, R35, R38, R113, R116 (T11, T13): the meal sheet.
describe("MealSheet", () => {
  it("B1 C8, B3 C34: opens as Ăn dặm with the verdict, the group rows and the way in to Món của nhà, Lượng at Vừa, Lúc nào? at Bây giờ and Lưu", () => {
    const html = render();
    expect(seen.sheet).toMatchObject({
      title: "Ăn dặm",
      art: "solids",
      iconColor: "cat-solids",
      dirty: false,
    });
    const order = [
      "Chưa chọn món nào.",
      'aria-label="Tinh bột"',
      ">Lượng</span>",
      ">Lúc nào?</span>",
    ].map((text) => html.indexOf(text));
    expect(order.every((at) => at > -1)).toBe(true);
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(html).toMatch(/aria-pressed="true"[^>]*>Vừa<\/button>/);
    expect(html).toMatch(/aria-pressed="true"[^>]*>Bây giờ<\/button>/);
    expect(html).toMatch(/<button[^>]*type="submit"[^>]*>Lưu<\/button>/);
    for (const text of ["Món mới", "Phản ứng (nếu có)", "Bát gần đây"])
      expect(html).not.toContain(text);
    // R39, R115: the way in to "Món của nhà" is there, also while the list of
    // the family's own foods has not loaded.
    expect(typeof seen.chooser?.onAddOwn).toBe("function");
    expect(html).toContain(">Thêm món của nhà</button>");
  });

  it("B1 C9: Lưu with no food chosen asks for one and writes nothing", () => {
    render();
    pressSave();
    expect(alertOf(render())).toBe("Chọn ít nhất một món");
    expect(add).not.toHaveBeenCalled();
  });

  it("B1 C10: the chosen foods reach the chooser with their groups; without a first day there is no verdict", () => {
    render();
    toggle("id chao", "id thit_lon", "id bi_do");
    expect(sorted(seen.chooser?.selected)).toEqual(
      sorted(["id chao", "id thit_lon", "id bi_do"]),
    );
    expect(seen.chooser?.present).toEqual(["starch", "protein", "veg"]);
    expect(seen.chooser?.verdict.kind).toBe("unknown");
    expect(seen.sheet?.dirty).toBe(true);
  });

  it("B1 C11: a fourth group fills the bowl", () => {
    render();
    toggle("id chao", "id thit_lon", "id bi_do");
    const html = toggle("id dau_an");
    expect(html).toMatch(/<p class="[^"]*">Đủ 4 nhóm\.<\/p>/);
    // Every group of the bowl reaches the tiles, not only the first three.
    expect(seen.chooser?.present).toEqual(["starch", "protein", "veg", "fat"]);
    expect(
      html.match(/>✓ (Tinh bột|Đạm|Rau quả|Chất béo)<\/span>/g),
    ).toHaveLength(4);
  });

  it("B1 C12: a second tap on a chip takes the food out again", () => {
    render();
    const html = toggle("id chao", "id chao");
    expect(seen.chooser?.selected).toEqual([]);
    expect(html).toContain("Chưa chọn món nào.");
    expect(seen.sheet?.dirty).toBe(false);
  });

  it("B1 C13: Lưu writes one solids log with the foods by group and the amount, at this minute", () => {
    fillFour();
    pressSave();
    expect(add).toHaveBeenCalledTimes(1);
    expect(written()[0]).toStrictEqual({
      type: "solids",
      details: FOUR,
      at: NOW,
    });
    expect(alertOf(render()) ?? "").toBe("");
    expect(onSaved).not.toHaveBeenCalled();
  });

  it("B1 C14: once written, the sheet reports what was saved, then closes", () => {
    fillFour();
    pressSave();
    written()[1].onSuccess("id-moi");
    expect(onSaved).toHaveBeenCalledTimes(1);
    expect(onSaved).toHaveBeenCalledWith({
      id: "id-moi",
      type: "solids",
      details: FOUR,
      at: NOW,
    });
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onSaved.mock.invocationCallOrder[0]).toBeLessThan(
      onClose.mock.invocationCallOrder[0],
    );
  });

  it("B1 C15: a write that fails says why and leaves the sheet open", () => {
    fillFour();
    pressSave();
    written()[1].onError(new Error("boom"));
    expect(alertOf(render())).toBe("Có lỗi xảy ra: boom");
    expect(onClose).not.toHaveBeenCalled();
    expect(onSaved).not.toHaveBeenCalled();
  });

  it("B1 C16: a time ahead of now is refused", () => {
    render();
    toggle("id chao");
    chips().onChip("custom");
    render();
    typeTime("10:02");
    render();
    pressSave();
    expect(alertOf(render())).toBe("Giờ ghi không được ở tương lai");
    expect(add).not.toHaveBeenCalled();
  });

  it("B1 C17: 15p trước saves the meal a quarter of an hour ago", () => {
    render();
    toggle("id chao");
    chips().onChip("15m");
    render();
    expect(seen.sheet?.dirty).toBe(true);
    pressSave();
    expect(add).toHaveBeenCalledTimes(1);
    expect(written()[0].at).toEqual(new Date("2026-12-30T02:45:00.000Z"));
  });

  it("B1 C20: another amount alone makes the sheet ask before it closes", () => {
    render();
    chooseAmount("lots");
    expect(seen.sheet?.dirty).toBe(true);
  });

  it("B1 C21: another time alone makes the sheet ask before it closes", () => {
    render();
    chips().onChip("5m");
    render();
    expect(seen.sheet?.dirty).toBe(true);
  });

  // R130 (T34). The schema takes at most 20 foods (R11): "Lưu" must not write
  // a meal that no screen could read afterwards.
  it("B3 G6: a bowl of more than 20 foods is refused, and nothing is written", () => {
    render();
    expect(seen.chooser?.rows).toEqual(choiceRows(catalogueChoices()));
    toggle(...FOODS.foods.slice(0, 21).map((food) => `id ${food.id}`));
    pressSave();
    expect(alertOf(render())).toBe("Chọn tối đa 20 món");
    expect(add).not.toHaveBeenCalled();
    toggle("id chao");
    pressSave();
    expect(add).toHaveBeenCalledTimes(1);
    expect((written()[0].details as { items: unknown[] }).items).toHaveLength(
      20,
    );
  });
});

// Spec 2026-12-30 R78 (T23): the sheet as the page Lộ trình opens it.
describe("MealSheet opened with a food", () => {
  it("D/C28: the food is chosen, and the sheet asks before it closes only once the foods are not those it opened with", () => {
    chosen = "id thit_bo";
    render();
    expect(seen.chooser?.selected).toEqual(["id thit_bo"]);
    expect(seen.chooser?.present).toEqual(["protein"]);
    expect(seen.sheet?.dirty).toBe(false);
    toggle("id thit_bo");
    expect(seen.chooser?.selected).toEqual([]);
    expect(seen.sheet?.dirty).toBe(true);
    toggle("id thit_bo");
    expect(seen.chooser?.selected).toEqual(["id thit_bo"]);
    expect(seen.sheet?.dirty).toBe(false);
    toggle("id chao");
    expect(sorted(seen.chooser?.selected)).toEqual(["id chao", "id thit_bo"]);
    expect(seen.sheet?.dirty).toBe(true);
    // One food again, but not the one it opened with.
    toggle("id thit_bo");
    expect(seen.chooser?.selected).toEqual(["id chao"]);
    expect(seen.sheet?.dirty).toBe(true);
  });

  it("D/C29: Lưu alone writes a meal with that food, new to the baby", () => {
    chosen = "id thit_bo";
    state.logs = { data: [] };
    render();
    pressSave();
    expect(add).toHaveBeenCalledTimes(1);
    expect(written()[0]).toStrictEqual({
      type: "solids",
      details: { items: [{ id: "thit_bo", fresh: true }], amount: "some" },
      at: NOW,
    });
  });
});

// A log as the whole-life list holds it.
const log = (id: string, type: string, at: string, details: unknown) => ({
  id,
  baby_id: "b1",
  type,
  started_at: at,
  ended_at: at,
  details,
  note: null,
  created_by: "u1",
  created_at: at,
  updated_at: at,
});
const mealOf = (id: string, at: string, ...ids: string[]) =>
  log(id, "solids", at, {
    items: ids.map((food) => ({ id: food })),
    amount: "some",
  });
const MEAL1 = mealOf("m1", "2026-12-20T02:00:00.000Z", "chao", "thit_lon");
const MEAL2 = mealOf("m2", "2026-12-28T02:00:00.000Z", "chao", "bi_do");
const MEAL3 = mealOf("m3", "2026-12-29T02:00:00.000Z", "ngo");
const BOTTLE = log("b9", "bottle", "2026-12-29T03:00:00.000Z", {
  ml: 90,
  milk: "formula",
});
const TYPED = log("t9", "solids", "2026-12-25T02:00:00.000Z", {
  food: "Cháo bí đỏ",
  amount: "some",
  isNew: false,
});
const savedItems = () => (written()[0].details as { items: unknown[] }).items;

// Spec 2026-12-30 R18, R28, R33–R35, R38, R114, R123 (T10, T11, T13): the
// sheet reads the meals the baby has had.
describe("MealSheet and the meals already logged", () => {
  it("B2a G3: with the list loaded but the first meal not known, a bowl that lacks groups has no verdict line", () => {
    state.logs.data = [MEAL1, MEAL2];
    render();
    const html = toggle("id chao");
    expect(verdicts(html)).toEqual([]);
    expect(seen.chooser?.verdict.kind).toBe("unknown");
  });

  it("B2a G4: while the list is not loaded, no food is saved as fresh", () => {
    render();
    toggle("id chao", "id thit_bo");
    pressSave();
    expect(savedItems()).toStrictEqual([{ id: "chao" }, { id: "thit_bo" }]);
  });

  it("B2a C7: the sheet asks for the two queries of its baby, switched on", () => {
    render();
    expect(state.asked.logs.length).toBeGreaterThan(0);
    expect(state.asked.first.length).toBeGreaterThan(0);
    for (const args of [...state.asked.logs, ...state.asked.first])
      expect(args).toEqual(["b1", true]);
  });

  it("B2a C8: with nothing loaded the chips keep the catalogue's order, none is new and there is no verdict", () => {
    render();
    toggle("id chao", "id thit_lon");
    expect(seen.chooser?.rows).toEqual(choiceRows(catalogueChoices()));
    expect(seen.chooser?.newKeys).toBeInstanceOf(Set);
    expect(seen.chooser?.newKeys?.size).toBe(0);
    expect(seen.chooser?.verdict.kind).toBe("unknown");
  });

  it("B2a C9: after the learning days the bowl is marked, foods the baby has had come first, and the others are new", () => {
    state.logs.data = [MEAL1, MEAL2, MEAL3];
    state.first.data = "2026-12-01T02:00:00.000Z";
    render();
    const html = toggle("id chao", "id thit_lon", "id bi_do");
    expect(verdicts(html).map((line) => line.text)).toEqual([
      "Thiếu chất béo.",
    ]);
    expect(verdicts(html)[0].classes).toContain("text-warn");
    expect(
      seen.chooser?.rows.starch.slice(0, 3).map((choice) => choice.name),
    ).toEqual(["Cháo", "Ngô", "Bột gạo"]);
    expect(chipOf(html, "Bột gạo")).toMatch(
      /^Bột gạo ?<span[^>]*>mới<\/span>$/,
    );
    expect(chipOf(html, "Cháo")).toBe("✓ Cháo");
    expect(chipOf(html, "Ngô")).toBe("Ngô");
  });

  it("B2a C10: on the eleventh day since the first meal the bowl is not marked", () => {
    state.logs.data = [MEAL1, MEAL2, MEAL3];
    state.first.data = "2026-12-20T02:00:00.000Z";
    render();
    const html = toggle("id chao", "id thit_lon", "id bi_do");
    expect(verdicts(html).map((line) => line.text)).toEqual([
      "Đang tập ăn, chưa chấm thiếu.",
    ]);
    expect(verdicts(html)[0].classes).toContain("text-muted");
  });

  it("B2a C11: the baby's very first meal is a learning day", () => {
    state.logs.data = [];
    state.first.data = null;
    render();
    const html = toggle("id chao");
    expect(verdicts(html).map((line) => line.text)).toEqual([
      "Đang tập ăn, chưa chấm thiếu.",
    ]);
  });

  it("B2a C12: a meal in the list counts as the first one when the server knows of none", () => {
    state.logs.data = [mealOf("m0", "2026-12-10T02:00:00.000Z", "chao")];
    state.first.data = null;
    render();
    const html = toggle("id chao");
    // The learning days began on 10/12: today is the 21st day.
    expect(verdicts(html).map((line) => line.text)).toEqual([
      "Thiếu đạm, rau quả và chất béo.",
    ]);
  });

  it("B2a C13: the day of the meal is the day of the time chosen", () => {
    state.logs.data = [];
    state.first.data = "2026-12-10T02:00:00.000Z";
    render();
    const today = toggle("id chao");
    expect(verdicts(today).map((line) => line.text)).toEqual([
      "Thiếu đạm, rau quả và chất béo.",
    ]);
    chips().onChip("custom");
    render();
    // The 13th day since the first meal.
    pickDay("2026-12-22");
    expect(verdicts(render()).map((line) => line.text)).toEqual([
      "Đang tập ăn, chưa chấm thiếu.",
    ]);
  });

  it("B2a C14: Lưu marks as fresh the food no meal of the list has had", () => {
    state.logs.data = [MEAL1, MEAL2];
    render();
    toggle("id chao", "id thit_bo");
    pressSave();
    expect(savedItems()).toStrictEqual([
      { id: "chao" },
      { id: "thit_bo", fresh: true },
    ]);
  });

  // R129 (T34): the kept list may hold logs of any type this device wrote.
  it("B2a C15, B3 G5: logs of other types and meals typed by hand in the list change nothing", () => {
    const meals = [MEAL1, MEAL2, MEAL3];
    const history = foodHistory(meals);
    state.logs.data = [MEAL1, BOTTLE, MEAL2, TYPED, MEAL3];
    state.first.data = "2026-12-01T02:00:00.000Z";
    expect(() => render()).not.toThrow();
    expect(seen.chooser?.rows).toEqual(
      orderedRows(history, catalogueChoices()),
    );
    expect(seen.chooser?.newKeys).toEqual(newKeys(history, catalogueChoices()));
    // As in C9.
    expect(
      seen.chooser?.rows.starch.slice(0, 3).map((choice) => choice.name),
    ).toEqual(["Cháo", "Ngô", "Bột gạo"]);
    expect(seen.chooser?.newKeys?.size).toBe(45);
    // The bowls are those of the three meals with foods, and no other.
    expect(seen.chooser?.bowls?.map((bowl) => bowl.label)).toEqual([
      "Ngô",
      "Cháo · bí đỏ",
      "Cháo · thịt lợn",
    ]);
    toggle("id com_nat");
    pressSave();
    expect(add).toHaveBeenCalledTimes(1);
    expect(savedItems()).toStrictEqual([{ id: "com_nat", fresh: true }]);
  });
});

// Spec 2026-12-30 R127, R128 (T34): what the device kept is used while it is
// read again, and after a re-read that failed. The sheet reads `data` alone.
describe("MealSheet and a kept copy that is being read again", () => {
  const FAILED = {
    isFetching: false,
    isError: true,
    error: new Error("mất mạng"),
  };
  const READING = { isFetching: true, isStale: true };

  // R127: the tag "mới" and `fresh` follow the kept list, and "Lưu" does not
  // wait for the re-read.
  const savesFromTheKeptList = () => {
    state.first.data = "2026-12-01T02:00:00.000Z";
    render();
    toggle("id ngo", "id chao");
    expect(seen.chooser?.newKeys?.has("id ngo")).toBe(true);
    expect(seen.chooser?.newKeys?.has("id chao")).toBe(false);
    pressSave();
    // Inside the call itself: nothing was awaited, and no timer was started.
    expect(add).toHaveBeenCalledTimes(1);
    expect(vi.getTimerCount()).toBe(0);
    expect(savedItems()).toStrictEqual([
      { id: "chao" },
      { id: "ngo", fresh: true },
    ]);
  };

  it("B3 G1: while the kept list is read again, the tag mới and fresh follow it, and Lưu writes at once", () => {
    state.logs = { data: [MEAL1], ...READING };
    savesFromTheKeptList();
  });

  it("B3 G2: after a re-read of the list that failed, the tag mới and fresh still follow the kept list", () => {
    state.logs = { data: [MEAL1], ...FAILED };
    savesFromTheKeptList();
  });

  it("B3 G3: while the kept first meal is read again, the bowl is marked by it", () => {
    state.first = { data: "2026-12-01T02:00:00.000Z", ...READING };
    state.logs.data = [];
    render();
    expect(verdicts(toggle("id chao")).map((line) => line.text)).toEqual([
      "Thiếu đạm, rau quả và chất béo.",
    ]);
  });

  it("B3 G4: after a re-read of the first meal that failed, the learning days still count from the kept one", () => {
    state.first = { data: "2026-12-28T02:00:00.000Z", ...FAILED };
    state.logs.data = [];
    render();
    expect(verdicts(toggle("id chao")).map((line) => line.text)).toEqual([
      "Đang tập ăn, chưa chấm thiếu.",
    ]);
  });
});

// Spec 2026-12-30 R36, R123 (T12): the bowls come from the list the sheet reads.
describe("MealSheet and Bát gần đây", () => {
  const THREE = ["id chao", "id thit_lon", "id bi_do"];

  it("B2b C9: a tap on a bowl puts its foods in place of the ones chosen", () => {
    state.logs.data = [
      mealOf("m5", "2026-12-21T02:00:00.000Z", "chao", "thit_lon", "bi_do"),
    ];
    render();
    toggle("id ngo");
    expect(seen.chooser?.bowls).toStrictEqual([
      { keys: THREE, label: "Cháo · thịt lợn · bí đỏ" },
    ]);
    seen.chooser?.onBowl?.(seen.chooser.bowls?.[0].keys ?? []);
    render();
    expect(sorted(seen.chooser?.selected)).toEqual(sorted(THREE));
    expect(seen.chooser?.present).toEqual(["starch", "protein", "veg"]);
  });

  it("B2b C10: while the list is not loaded there is no bowl and no label", () => {
    const html = render();
    expect(seen.chooser?.bowls).toEqual([]);
    expect(html).not.toContain("Bát gần đây");
  });
});

// Spec 2026-12-30 R34, R37, R123 (T11): foods that caused a reaction.
describe("MealSheet and a food that caused a reaction", () => {
  const REACTION1 = log("r1", "reaction", "2026-12-21T02:00:00.000Z", {
    foods: [{ id: "trung" }],
    signs: ["rash"],
  });
  const REACTION2 = log("r2", "reaction", "2026-12-27T02:00:00.000Z", {
    foods: [{ id: "trung" }, { id: "sua_chua" }],
    signs: ["hives", "vomit"],
    note: "Sau 20 phút",
  });

  it("B2b C6: the chooser gets the day of each food's latest reaction, and choosing such a food adds its line", () => {
    state.logs.data = [MEAL1, REACTION1, REACTION2];
    render();
    const html = toggle("id trung");
    expect([...(seen.chooser?.reacted ?? [])].sort()).toEqual([
      ["id sua_chua", "27/12"],
      ["id trung", "27/12"],
    ]);
    expect(html).toContain(">Trứng từng gây phản ứng ngày 27/12.</p>");
  });

  it("B2b C7: while the list is not loaded no food is drawn as one that reacted", () => {
    const html = render();
    expect(seen.chooser?.reacted).toBeInstanceOf(Map);
    expect(seen.chooser?.reacted?.size).toBe(0);
    expect(html).not.toMatch(/<button[^>]*>! /);
  });
});

// After a second reader broke the code on purpose: wrong code these tests let
// through. No row of the plans' Cases covers them; each is tied to its rule.
describe("MealSheet, pinned after the review", () => {
  it("§7.0 (with B2a C12): the earliest solids log of the list starts the learning days, typed or not and wherever it stands in the list", () => {
    // A typed meal on 10/12 between two later meals with foods: today is the 21st day.
    const list = [
      mealOf("m7", "2026-12-25T02:00:00.000Z", "chao"),
      { ...TYPED, id: "t7", started_at: "2026-12-10T02:00:00.000Z" },
      mealOf("m8", "2026-12-28T02:00:00.000Z", "bi_do"),
    ];
    for (const first of [null, "2026-12-29T02:00:00.000Z"]) {
      keptState.reset();
      state.logs = { data: list };
      state.first = { data: first };
      render();
      const html = toggle("id chao");
      expect(verdicts(html).map((line) => line.text)).toEqual([
        "Thiếu đạm, rau quả và chất béo.",
      ]);
    }
  });

  it("R35, R116 (plan B2a's deviation): an emptied Giờ khác is judged by now, breaks nothing, and Lưu refuses it", () => {
    state.logs.data = [];
    state.first.data = "2026-12-10T02:00:00.000Z";
    render();
    toggle("id chao");
    chips().onChip("custom");
    render();
    typeTime("");
    let html = "";
    expect(() => {
      html = render();
    }).not.toThrow();
    // Now is the 21st day since the first meal.
    expect(verdicts(html).map((line) => line.text)).toEqual([
      "Thiếu đạm, rau quả và chất béo.",
    ]);
    pressSave();
    expect(alertOf(render())).toBe("Chọn giờ hợp lệ");
    expect(add).not.toHaveBeenCalled();
  });

  it("R36: every bowl of the list reaches the chooser, newest first", () => {
    state.logs.data = [
      mealOf("m5", "2026-12-21T02:00:00.000Z", "chao", "thit_lon"),
      mealOf("m6", "2026-12-22T02:00:00.000Z", "bot_gao"),
      mealOf("m7", "2026-12-23T02:00:00.000Z", "bi_do", "dau_an"),
    ];
    render();
    expect(seen.chooser?.bowls?.map((bowl) => bowl.label)).toEqual([
      "Bí đỏ · dầu ăn",
      "Bột gạo",
      "Cháo · thịt lợn",
    ]);
  });
});

// Rows of own_foods: a bought cereal, with its groups written out of order,
// and a biscuit.
const U1 = "0b9d8f6e-3c2a-4e1b-9a7d-5f4c3b2a1e01";
const U2 = "0b9d8f6e-3c2a-4e1b-9a7d-5f4c3b2a1e02";
const ownRow = (
  id: string,
  name: string,
  groups: string[],
  allergens: string[],
) => ({
  id,
  name,
  groups,
  allergens,
  baby_id: "b1",
  created_by: "u1",
  created_at: "2026-12-20T02:00:00.000Z",
  updated_at: "2026-12-20T02:00:00.000Z",
});
const GOI = ownRow(U1, "Bột gói gạo sữa", ["protein", "starch"], ["milk"]);
const BANH = ownRow(U2, "Bánh ăn dặm", ["starch"], ["wheat"]);
// What a meal keeps of each.
const GOI_ITEM = {
  own: U1,
  name: "Bột gói gạo sữa",
  groups: ["starch", "protein"],
  allergens: ["milk"],
};
const BANH_ITEM = {
  own: U2,
  name: "Bánh ăn dặm",
  groups: ["starch"],
  allergens: ["wheat"],
};
const KEY_GOI = foodKey({ own: U1 });
const KEY_BANH = foodKey({ own: U2 });
// The cereal and pumpkin, on 26/12/2026.
const MEAL_GOI = log("mg", "solids", "2026-12-26T02:00:00.000Z", {
  items: [GOI_ITEM, { id: "bi_do" }],
  amount: "some",
});
const bowlLabels = () => seen.chooser?.bowls?.map((bowl) => bowl.label);

// Spec 2026-12-30 R17, R33–R36, R38, R115, R120 (T10, T12, T13): the foods of
// the family's own on the meal sheet.
describe("MealSheet and the foods of the family's own", () => {
  it("B3 G8: a meal with an own food that is no longer there gives no bowl and no chip", () => {
    state.own.data = [];
    state.logs.data = [MEAL1, MEAL_GOI];
    const html = render();
    expect(bowlLabels()).toEqual(["Cháo · thịt lợn"]);
    expect(html).not.toContain("Bột gói gạo sữa");
  });

  it("B3 C14: while the own foods have not loaded, or could not be, the sheet has the catalogue alone", () => {
    for (const own of [
      { data: undefined },
      { data: undefined, isError: true },
    ]) {
      keptState.reset();
      state.own = own;
      state.asked.own = [];
      const html = render();
      expect(seen.chooser?.rows).toEqual(choiceRows(catalogueChoices()));
      // No chip is tagged as a food of the family's own.
      expect(html).not.toMatch(/>của nhà</);
      expect(state.asked.own.length).toBeGreaterThan(0);
      for (const args of state.asked.own) expect(args).toEqual(["b1", true]);
    }
  });

  const openWithOwnFoods = () => {
    state.own.data = [GOI, BANH];
    state.logs.data = [MEAL1, MEAL_GOI];
    state.first.data = "2026-12-01T02:00:00.000Z";
    return render();
  };

  it("B3 C15: an own food is a chip of its row, by its meals; it counts for the tag mới, the bowls and the groups", () => {
    openWithOwnFoods();
    const starch = seen.chooser?.rows.starch.map((choice) => choice.name) ?? [];
    expect(starch.slice(0, 2)).toEqual(["Cháo", "Bột gói gạo sữa"]);
    expect(starch[starch.length - 1]).toBe("Bánh ăn dặm");
    expect(starch).toHaveLength(12);
    expect(seen.chooser?.newKeys?.has(KEY_BANH)).toBe(true);
    expect(seen.chooser?.newKeys?.has(KEY_GOI)).toBe(false);
    expect(bowlLabels()).toEqual([
      "Bột gói gạo sữa · bí đỏ",
      "Cháo · thịt lợn",
    ]);
    const html = toggle(KEY_GOI);
    expect(seen.chooser?.present).toEqual(["starch", "protein"]);
    expect(verdicts(html).map((line) => line.text)).toEqual([
      "Thiếu rau quả và chất béo.",
    ]);
  });

  it("B3 C16: Lưu writes the own foods with a copy of their name, groups and allergens, fresh when new", () => {
    openWithOwnFoods();
    toggle(KEY_GOI, KEY_BANH);
    pressSave();
    expect(add).toHaveBeenCalledTimes(1);
    expect(written()[0].details).toStrictEqual({
      items: [{ ...BANH_ITEM, fresh: true }, GOI_ITEM],
      amount: "some",
    });
  });
});

// A soup, as the server hands it back once it is added.
const U3 = "0b9d8f6e-3c2a-4e1b-9a7d-5f4c3b2a1e03";
const SUP = ownRow(U3, "Súp bí đỏ hộp", ["veg", "fat"], ["milk"]);
const SUP_ITEM = {
  own: U3,
  name: "Súp bí đỏ hộp",
  groups: ["veg", "fat"],
  allergens: ["milk"],
};
const KEY_SUP = foodKey({ own: U3 });
type OwnHandlers = {
  onSuccess: (row: typeof SUP) => void;
  onError: (error: unknown) => void;
};
const textOf = (node: ReactNode): string =>
  typeof node === "string" || typeof node === "number"
    ? String(node)
    : Array.isArray(node)
      ? node.map(textOf).join("")
      : isValidElement<TreeProps>(node)
        ? textOf(node.props.children)
        : "";
// On the screen "Món của nhà", which is the Sheet drawn last: typing in "Tên
// món", and a tap on each button of its form by what the button says.
const typeOwnName = (value: string) => {
  const [input] = hostElements(seen.sheet?.children, "input");
  (input.props.onChange as (event: unknown) => void)({ target: { value } });
  return render();
};
const pressOwn = (...labels: string[]) => {
  for (const label of labels) {
    const found = hostElements(seen.sheet?.children, "button").filter(
      (button: ReactElement<TreeProps>) =>
        textOf(button.props.children) === label,
    );
    expect(found, label).toHaveLength(1);
    (found[0].props.onClick as () => void)();
    render();
  }
};
const titles = () => seen.sheets.map((sheet) => sheet.title);

// Spec 2026-12-30 R38, R39, R40, R115 (T14): from the meal sheet to the screen
// "Món của nhà" and back. Both sheets are the real ones.
describe("MealSheet and the screen Món của nhà", () => {
  // Cháo chosen, "Nhiều", then a tap on "Thêm món của nhà".
  const openOwnSheet = () => {
    render();
    toggle("id chao");
    chooseAmount("lots");
    seen.chooser?.onAddOwn?.();
    return render();
  };

  it("B3 C35: Thêm món của nhà puts the screen Món của nhà in place of the meal sheet, which is not closed", () => {
    state.own.data = [GOI];
    openOwnSheet();
    expect(seen.ownSheet).toMatchObject({
      babyId: "b1",
      taken: ["Bột gói gạo sữa"],
    });
    expect(state.asked.addOwn).toEqual([["b1"]]);
    // One Sheet, and it is not the meal sheet's.
    expect(titles()).toEqual(["Món của nhà"]);
    expect(seen.chooser).toBeNull();
    expect(onClose).not.toHaveBeenCalled();
  });

  it("B3 C36: closing that screen brings the meal sheet back as it was left", () => {
    state.own.data = [GOI];
    openOwnSheet();
    seen.sheet?.onClose();
    const html = render();
    expect(titles()).toEqual(["Ăn dặm"]);
    expect(seen.ownSheet).toBeNull();
    expect(seen.chooser?.selected).toEqual(["id chao"]);
    expect(html).toMatch(/aria-pressed="true"[^>]*>Nhiều<\/button>/);
    expect(onClose).not.toHaveBeenCalled();
  });

  it("B3 C37: a food declared there comes back chosen on the meal sheet, and Lưu writes the meal with it", () => {
    state.own.data = [GOI];
    openOwnSheet();
    typeOwnName("Súp bí đỏ hộp");
    pressOwn("Rau quả", "Chất béo", "Sữa bò");
    pressSave();
    expect(addOwn).toHaveBeenCalledTimes(1);
    const [sent, handlers] = addOwn.mock.calls[0] as [unknown, OwnHandlers];
    expect(sent).toStrictEqual({
      name: "Súp bí đỏ hộp",
      groups: ["veg", "fat"],
      allergens: ["milk"],
    });
    // The hook of the write puts the new row in the kept list, then tells
    // the screen.
    state.own = { data: [GOI, SUP] };
    handlers.onSuccess(SUP);
    const html = render();
    expect(titles()).toEqual(["Ăn dặm"]);
    expect(seen.ownSheet).toBeNull();
    expect(seen.chooser?.selected).toEqual(["id chao", KEY_SUP]);
    expect(chipOf(html, "Súp bí đỏ hộp")).toMatch(
      /^✓ Súp bí đỏ hộp ?<span[^>]*>của nhà<\/span>$/,
    );
    expect(seen.chooser?.present).toEqual(["starch", "veg", "fat"]);
    pressSave();
    expect(add).toHaveBeenCalledTimes(1);
    // The list of meals has not loaded: no food is saved as fresh.
    expect(written()[0].details).toStrictEqual({
      items: [{ id: "chao" }, SUP_ITEM],
      amount: "lots",
    });
    expect(onClose).not.toHaveBeenCalled();
  });

  it("B3 C38: while the own foods have not loaded the screen still opens, with no name taken", () => {
    render();
    seen.chooser?.onAddOwn?.();
    expect(() => render()).not.toThrow();
    expect(titles()).toEqual(["Món của nhà"]);
    expect(seen.ownSheet?.taken).toEqual([]);
  });
});
