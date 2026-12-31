import type { ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { keptState } from "@/components/ui/testState";
import { findElements } from "@/components/ui/testTree";
import { WEANING } from "@/lib/content/weaning";
import {
  allFoodsBut,
  logOn,
  mealOn,
  NOW,
  PACK,
  TODAY,
  weekOfMeals,
} from "@/lib/rules/testMeals";
import { roadSteps } from "@/lib/rules/weaningRoad";
import type { Baby } from "@/lib/supabase/rows";
import { ICON_PATHS } from "@/lib/ui/icons";
import type { FoodTips } from "./FoodTips";
import { RoadScreen } from "./RoadScreen";
import { RoadTimeline } from "./RoadTimeline";

// What the whole-life list of Ăn dặm answers, and what it was asked with.
const state = vi.hoisted(() => ({
  logs: {} as { data?: unknown[] },
  asked: [] as unknown[][],
  // The family's own foods, and what that list was asked with.
  own: {} as { data?: unknown[] },
  ownAsked: [] as unknown[][],
}));
// What the screen handed the timeline and the suggestions in the latest draw;
// null when it drew none.
const seen = vi.hoisted(() => ({
  timeline: null as ComponentProps<typeof RoadTimeline> | null,
  tips: null as ComponentProps<typeof FoodTips> | null,
}));
const openInstant = vi.hoisted(() => vi.fn());

vi.mock("react", async (importOriginal) => {
  const { withKeptState } = await import("@/components/ui/testState");
  return withKeptState(await importOriginal<typeof import("react")>());
});
vi.mock("@/lib/data/weaning", () => ({
  useWeaningLogs: (...args: unknown[]) => {
    state.asked.push(args);
    return state.logs;
  },
}));
vi.mock("@/lib/data/ownFoods", () => ({
  useOwnFoods: (...args: unknown[]) => {
    state.ownAsked.push(args);
    return state.own;
  },
}));
vi.mock("@/components/actions/QuickActions", () => ({
  useQuickActions: () => ({ openInstant }),
}));
vi.mock("./FoodTips", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./FoodTips")>();
  return {
    FoodTips: (props: ComponentProps<typeof FoodTips>) => {
      seen.tips = props;
      return actual.FoodTips(props);
    },
  };
});
vi.mock("./RoadTimeline", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./RoadTimeline")>();
  return {
    RoadTimeline: (props: ComponentProps<typeof RoadTimeline>) => {
      seen.timeline = props;
      return actual.RoadTimeline(props);
    },
  };
});

const CHECK = `d="${ICON_PATHS.check}"`;
const ALERT = `d="${ICON_PATHS.alert}"`;
const UP = `d="${ICON_PATHS.chevronUp}"`;
const DOWN = `d="${ICON_PATHS.chevronDown}"`;
const [MILK, SIX, NINE, TWELVE] = WEANING.stages;

const babyBorn = (dob: string, allergies: string | null = null) =>
  ({ id: "b1", name: "Bun", dob, allergies }) as Baby;
// React writes "<!-- -->" between the pieces of a text; it is dropped.
const markup = (node: Parameters<typeof renderToStaticMarkup>[0]) =>
  renderToStaticMarkup(node).replaceAll("<!-- -->", "");
const draw = (dob: string, open = false, allergies?: string) => {
  keptState.rewind();
  Object.assign(seen, { timeline: null, tips: null });
  state.asked = [];
  state.ownAsked = [];
  return markup(<RoadScreen baby={babyBorn(dob, allergies)} open={open} />);
};
// The timeline alone at that age, cut into its stages; the lines of an open
// stage stay inside it.
const stagesOf = (ageDays: number, openId: string | null) => {
  const html = markup(
    <RoadTimeline
      steps={roadSteps(ageDays)}
      openId={openId}
      onToggle={() => {}}
    />,
  );
  const stages = html.split(/(?=<li[^>]*class="flex gap-3")/).slice(1);
  expect(stages).toHaveLength(4);
  return { html, stages };
};
const count = (html: string, piece: string) => html.split(piece).length - 1;
// The rows of the only list in a piece of the page.
const rowsOf = (html: string) => {
  expect(count(html, "<ul")).toBe(1);
  return html
    .slice(html.indexOf("<ul"), html.indexOf("</ul>"))
    .split("<li")
    .slice(1);
};
// Those lines and no other, each after one icon of that shape and colour.
const expectPoints = (
  html: string,
  lines: readonly string[],
  icon: string,
  colour: string,
) => {
  const rows = rowsOf(html);
  expect(rows).toHaveLength(lines.length);
  rows.forEach((row, index) => {
    expect(row).toContain(`>${lines[index]}<`);
    expect(count(row, "<svg")).toBe(1);
    expect(row).toContain(icon);
    expect(row).toMatch(new RegExp(`<svg[^>]*class="[^"]*\\b${colour}\\b`));
  });
};
const heading = (title: string, colour: string) =>
  `<span class="text-base font-bold ${colour}">${title}</span>`;
// The round node of a stage: its classes, then what it holds.
const node = (classes: string, holds: string) =>
  new RegExp(
    `<span aria-hidden="true" class="[^"]*size-7[^"]* ${classes.replaceAll("/", "\\/")}">${holds}`,
  );
const DONE = node("bg-good text-bg", `<svg[^>]*><path ${CHECK}`);
const own = (mark: string) =>
  node("bg-accent text-on-accent ring-5 ring-accent-tint", `${mark}</span>`);
const ahead = (mark: string) =>
  node("border-2 border-muted/50 bg-glass-solid text-muted", `${mark}</span>`);
// Each mark is found after the one before it.
const expectOrder = (html: string, marks: string[]) => {
  let from = 0;
  for (const mark of marks) {
    const at = html.indexOf(mark, from);
    expect(at, mark).toBeGreaterThan(-1);
    from = at + mark.length;
  }
};

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
  keptState.reset();
  state.logs = { data: undefined };
  state.own = { data: undefined };
  openInstant.mockClear();
});
afterEach(() => {
  vi.useRealTimers();
});

// Spec 2026-12-30 R77, R118 (T23): the four stages as a timeline.
describe("RoadTimeline", () => {
  it("D/C4: at 183 days the first stage is done, the second is the baby's own and open, the last two are ahead", () => {
    const { html, stages } = stagesOf(183, "6-8m");
    stages.forEach((stage, index) => {
      expect(stage).toContain(`>${WEANING.stages[index].title}</span>`);
      expect(stage).toContain(`>${WEANING.stages[index].summary}</span>`);
    });
    expect(stages[0]).toMatch(DONE);
    expect(stages[1]).toMatch(own("6"));
    expect(stages[2]).toMatch(ahead("9"));
    expect(stages[3]).toMatch(ahead("12"));
    expect(stages[0]).toContain(heading(MILK.title, "text-ink"));
    expect(stages[1]).toContain(heading(SIX.title, "text-ink"));
    expect(stages[2]).toContain(heading(NINE.title, "text-ink"));
    expect(stages[3]).toContain(heading(TWELVE.title, "text-muted"));
    // Screen readers do not see the node, so the list says where the baby is.
    expect(count(html, 'aria-current="step"')).toBe(1);
    expect(stages[1]).toMatch(/^<li[^>]*aria-current="step"/);
    // A stage with nothing to open is not a button and has no arrow.
    expect(stages[0]).not.toContain("<button");
    for (const arrow of [UP, DOWN]) expect(stages[0]).not.toContain(arrow);
    expect(stages[1]).toMatch(/<button type="button"[^>]*aria-expanded="true"/);
    expect(stages[1]).toContain(UP);
    expect(stages[1]).not.toContain(DOWN);
    for (const stage of stages.slice(2)) {
      expect(stage).toMatch(/<button type="button"[^>]*aria-expanded="false"/);
      expect(stage).toContain(DOWN);
      expect(stage).not.toContain(UP);
    }
    // The button names the list it opens.
    const listId = /aria-controls="([^"]+)"/.exec(stages[1])?.[1];
    expect(listId).toBeTruthy();
    expect(stages[1]).toContain(`id="${listId}"`);
    expect(SIX.items).toHaveLength(4);
    expectPoints(html, SIX.items, CHECK, "text-good");
    expect(stages[1]).toContain("<ul");
  });

  it("D/C5: at 150 days the first stage is the baby's own and cannot be opened; the next one is open", () => {
    const { html, stages } = stagesOf(150, "6-8m");
    expect(stages[0]).toMatch(own("0"));
    expect(stages[0]).toMatch(/^<li[^>]*aria-current="step"/);
    expect(count(html, "aria-current")).toBe(1);
    expect(stages[0]).not.toContain("<button");
    expect(stages[1]).toMatch(ahead("6"));
    expect(stages[1]).toContain(heading(SIX.title, "text-ink"));
    expect(stages[1]).toContain('aria-expanded="true"');
    expectPoints(html, SIX.items, CHECK, "text-good");
    expect(stages[1]).toContain("<ul");
    expect(stages[2]).toContain(heading(NINE.title, "text-muted"));
    expect(stages[3]).toContain(heading(TWELVE.title, "text-muted"));
  });

  it("D/C6: past the last stage all four are done and none is open", () => {
    const { html, stages } = stagesOf(800, null);
    for (const stage of stages) expect(stage).toMatch(DONE);
    expect(html).not.toContain("aria-current");
    expect(count(html, "<button")).toBe(3);
    expect(count(html, 'aria-expanded="false"')).toBe(3);
    expect(html).not.toContain('aria-expanded="true"');
    expect(html).not.toContain("<ul");
  });

  it("D/C7: a tap on a stage hands its id over", () => {
    const onToggle = vi.fn();
    const buttons = findElements(
      RoadTimeline({ steps: roadSteps(183), openId: "6-8m", onToggle }),
      (element) => element.type === "button",
    );
    expect(buttons).toHaveLength(3);
    expect(markup(buttons[1])).toContain(`>${NINE.title}</span>`);
    (buttons[1].props.onClick as () => void)();
    expect(onToggle.mock.calls).toEqual([["9-11m"]]);
  });
});

// Spec 2026-12-30 R70, R77 (T21, T23): the page Lộ trình.
describe("RoadScreen", () => {
  it("D/C8: the baby's stage is open at first; a tap opens another in its place, and a tap on the open one closes it", () => {
    const opened = (dob: string) => {
      draw(dob);
      return seen.timeline?.openId;
    };
    expect(opened("2026-06-01")).toBe("6-8m");
    expect(seen.timeline?.steps).toEqual(roadSteps(212));
    seen.timeline?.onToggle("9-11m");
    expect(opened("2026-06-01")).toBe("9-11m");
    seen.timeline?.onToggle("9-11m");
    expect(opened("2026-06-01")).toBeNull();
    keptState.reset();
    // 300 days old.
    expect(opened("2026-03-05")).toBe("9-11m");
    expect(seen.timeline?.steps).toEqual(roadSteps(300));
  });

  it("D/C9: the head, the stages, what not to feed yet, then the sources", () => {
    const html = draw("2026-06-01");
    expect(html).toContain(">Lộ trình</h1>");
    expect(html).toContain(">Bun · 6 tháng 29 ngày</p>");
    expect(html).toMatch(
      /<a[^>]*href="\/an-dam"[^>]*>(?:(?!<\/a>).)*Ăn dặm<\/a>/,
    );
    expectOrder(html, [
      "<ol",
      "</ol>",
      ">Chưa nên cho ăn</h2>",
      "</ul>",
      "Nguồn: Bộ Y tế (QĐ 318/2026), Viện Dinh dưỡng Quốc gia, WHO, CDC, NHS, AAP.</p>",
    ]);
    expect(WEANING.avoid).toHaveLength(3);
    const after = html.slice(html.indexOf(">Chưa nên cho ăn</h2>"));
    expectPoints(after, WEANING.avoid, ALERT, "text-warn");
  });
});

// Spec 2026-12-30 R18, R78, R123 (T23): the suggestions of the page.
describe("RoadScreen and Tuần này nên thử", () => {
  const WEEK = weekOfMeals(TODAY);

  it("D/C25: where the phase is open it reads the whole-life list, and a tap on a food opens the meal sheet with it chosen", () => {
    state.logs = { data: WEEK };
    const html = draw("2026-06-01", true);
    expect(state.asked).toEqual([["b1", true]]);
    expectOrder(html, [
      ">Chưa nên cho ăn</h2>",
      ">Tuần này nên thử</h2>",
      ">Thịt gà</span>",
      ">Thịt, cá, trứng · Bun chưa thử</span>",
      ">Nguồn:",
    ]);
    seen.tips?.onPick("mi_nui");
    expect(openInstant.mock.calls).toEqual([
      ["solids", { chosen: "id mi_nui" }],
    ]);
  });

  // The user's own rule of 2026-12-31 (plan E1, Spec Deviations).
  it("E1/C29: the suggestions read the baby's allergy profile, and it is printed under them", () => {
    state.logs = { data: [] };
    const names = () => seen.tips?.tips.map((tip) => tip.name);
    const html = draw("2026-06-01", true, "lúa mì");
    expect(names()).toEqual(["Thịt lợn", "Cá", "Cháo"]);
    expect(html).toContain(">Hồ sơ dị ứng: lúa mì</p>");
    const without = draw("2026-06-01", true);
    expect(names()).toEqual(["Thịt lợn", "Mì, nui", "Cháo"]);
    expect(without).not.toContain("Hồ sơ dị ứng");
  });

  // Plan E2, Spec Deviations.
  it("E2/C33: the suggestions go by the family's list of foods as it is now; until it has loaded, by what the meals kept", () => {
    const { own: id, name, groups } = PACK;
    state.logs = {
      data: [
        ...WEEK,
        mealOn("2026-12-24", {
          items: [{ ...PACK, allergens: [] }],
          amount: "some",
        }),
        logOn(
          "2026-12-24",
          "reaction",
          { foods: [{ own: id, name }], signs: ["vomit"] },
          "11:00",
        ),
      ],
    };
    const names = () => seen.tips?.tips.map((tip) => tip.name);
    draw("2026-06-01", true);
    expect(names()).toEqual(["Thịt gà", "Mì, nui", "Cà rốt"]);
    expect(state.ownAsked).toEqual([["b1", true]]);
    state.own = { data: [{ id, name, groups, allergens: ["wheat"] }] };
    draw("2026-06-01", true);
    expect(names()).toEqual(["Thịt gà", "Cá", "Cà rốt"]);
    // In the reading days nothing is suggested, and the list is not read.
    draw("2026-07-20", false);
    expect(state.ownAsked).toEqual([["b1", false]]);
  });

  it("D/C26: no suggestion while the list is not loaded, once every food was tried, or in the reading phase whatever the device kept", () => {
    const expectNone = (html: string) => {
      expect(html).toContain(">Chưa nên cho ăn</h2>");
      expect(html).not.toContain("Tuần này nên thử");
      expect(html).not.toContain("Mỗi lần một món mới, cách nhau 3–5 ngày.");
    };
    expectNone(draw("2026-06-01", true));
    state.logs = { data: allFoodsBut() };
    expectNone(draw("2026-06-01", true));
    // A query that is switched off still answers with the copy the device
    // kept.
    state.logs = { data: WEEK };
    expectNone(draw("2026-07-20", false));
    expect(state.asked).toEqual([["b1", false]]);
  });
});
