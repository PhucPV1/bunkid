import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { PageHeader } from "@/components/ui/PageHeader";
import { keptState } from "@/components/ui/testState";
import { TRIAGE } from "@/lib/content/triage";
import { logsKey } from "@/lib/data/logs";
import {
  evaluateTriage,
  questionText,
  RESULT_TITLE,
  visibleQuestions,
} from "@/lib/rules/triage";
import { FEVER_UNMEASURED } from "@/lib/rules/triageSteps";
import { ageDays } from "@/lib/rules/time";
import type { Baby, EmergencyContactRow, LogRow } from "@/lib/supabase/rows";
import type { StepBar } from "./StepBar";
import type { StepChips } from "./StepChips";
import type { StepQuestions } from "./StepQuestions";
import type { StepTiles } from "./StepTiles";
import type { TemperatureCard } from "./TemperatureCard";
import type { TriageResult } from "./TriageResult";
import { TriageScreen } from "./TriageScreen";

// What TriageScreen asks of the chrome, and what it hands each of its parts
// in the last render. A part that was not drawn is null.
const { state, noted } = vi.hoisted(() => {
  const state = {
    hideChrome: undefined as boolean | undefined,
    header: null as ComponentProps<typeof PageHeader> | null,
    tiles: null as ComponentProps<typeof StepTiles> | null,
    card: null as ComponentProps<typeof TemperatureCard> | null,
    chips: null as ComponentProps<typeof StepChips> | null,
    questions: null as ComponentProps<typeof StepQuestions> | null,
    bar: null as ComponentProps<typeof StepBar> | null,
    result: null as ComponentProps<typeof TriageResult> | null,
  };
  // A module with one of its hook-free components wrapped: the wrapper notes
  // the props it is given under `part`, then draws as the component does.
  const noted = <M extends object>(
    actual: M,
    name: keyof M,
    part: Exclude<keyof typeof state, "hideChrome">,
  ): M => ({
    ...actual,
    [name]: (props: never) => {
      state[part] = props;
      return (actual[name] as (props: never) => unknown)(props);
    },
  });
  return { state, noted };
});
vi.mock("react", async (importOriginal) => {
  const { withKeptState } = await import("@/components/ui/testState");
  return withKeptState(await importOriginal<typeof import("react")>());
});
vi.mock("@/components/actions/ChromeVisibility", () => ({
  useHideChrome: (hide: boolean) => {
    state.hideChrome = hide;
  },
}));
// PageHeader has hooks, so it is drawn as an element, not called.
vi.mock("@/components/ui/PageHeader", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/components/ui/PageHeader")>();
  return {
    ...actual,
    PageHeader: (props: ComponentProps<typeof PageHeader>) => {
      state.header = props;
      return <actual.PageHeader {...props} />;
    },
  };
});
vi.mock("./StepTiles", async (original) =>
  noted(await original<typeof import("./StepTiles")>(), "StepTiles", "tiles"),
);
vi.mock("./TemperatureCard", async (original) =>
  noted(
    await original<typeof import("./TemperatureCard")>(),
    "TemperatureCard",
    "card",
  ),
);
vi.mock("./StepChips", async (original) =>
  noted(await original<typeof import("./StepChips")>(), "StepChips", "chips"),
);
vi.mock("./StepQuestions", async (original) =>
  noted(
    await original<typeof import("./StepQuestions")>(),
    "StepQuestions",
    "questions",
  ),
);
vi.mock("./StepBar", async (original) =>
  noted(await original<typeof import("./StepBar")>(), "StepBar", "bar"),
);
vi.mock("./TriageResult", async (original) =>
  noted(
    await original<typeof import("./TriageResult")>(),
    "TriageResult",
    "result",
  ),
);

const scrollTo = vi.fn();
beforeEach(() => {
  keptState.reset();
  state.hideChrome = undefined;
  scrollTo.mockClear();
  vi.stubGlobal("window", { scrollTo });
});
afterEach(() => {
  vi.unstubAllGlobals();
});

// 105 days old on the day the test runs: every group has chips and signs.
const baby = {
  id: "b1",
  family_id: "f1",
  name: "Bun",
  dob: new Date(Date.now() - 105 * 86_400_000).toISOString().slice(0, 10),
} as Baby;
const AGE = ageDays(baby.dob, new Date());

// The family's own number, for the call list of a result.
const CONTACTS: EmergencyContactRow[] = [
  {
    id: "c1",
    family_id: "f1",
    label: "Bác sĩ Lan",
    phone: "0900000000",
    sort: 0,
    created_by: "u1",
    created_at: "2026-11-01T00:00:00Z",
  },
];

// Every render goes through here: it rewinds the kept state and forgets what
// the last render handed out.
function renderScreen(
  logs: LogRow[] | null = [],
  back?: { href: string; label: string },
) {
  keptState.rewind();
  Object.assign(state, {
    header: null,
    tiles: null,
    card: null,
    chips: null,
    questions: null,
    bar: null,
    result: null,
  });
  const client = new QueryClient();
  if (logs) client.setQueryData(logsKey("b1"), logs);
  client.setQueryData(["emergency-contacts", "f1"], CONTACTS);
  return renderToStaticMarkup(
    <QueryClientProvider client={client}>
      <TriageScreen baby={baby} back={back} />
    </QueryClientProvider>,
  );
}

const log = (type: string, details: object): LogRow => {
  // An hour ago.
  const at = new Date(Date.now() - 3_600_000).toISOString();
  return {
    id: `${type}1`,
    baby_id: "b1",
    type,
    started_at: at,
    ended_at: at,
    details,
    note: null,
    created_by: "u1",
    created_at: at,
    updated_at: at,
  } as LogRow;
};
const loggedTemperature = (celsius: number) =>
  log("temperature", { celsius, method: "nach" });

const DISCLAIMER = ">Thông tin tham khảo, không thay thế bác sĩ.</p>";
const FIXED_BAR = "fixed inset-x-4";
const TEL = 'href="tel:115"';
const ERROR = "Nhiệt độ từ 30 đến 43°C, ví dụ 38,5.";
// The first sign of a level the baby's age shows, as the list words it.
const sign = (level: "red" | "yellow", group?: string) => {
  const found = visibleQuestions(TRIAGE.questions, AGE).find(
    (question) =>
      question.level === level && (!group || question.group === group),
  );
  if (!found) throw new Error("content");
  return { ...found, shown: questionText(found, AGE) };
};
const order = (html: string, parts: string[]) => {
  const at = parts.map((part) => html.indexOf(part));
  expect(at, parts.join(" | ")).not.toContain(-1);
  expect(
    [...at].sort((a, b) => a - b),
    parts.join(" | "),
  ).toEqual(at);
};
const tileStates = () => state.tiles?.tiles.map((tile) => tile.state);
// The conclusion card of a result, whole: from its opening tag to the tag
// that closes it.
const alertCard = (html: string) => {
  const from = html.indexOf('<div role="alert"');
  let depth = 0;
  for (const tag of html.slice(from).matchAll(/<div\b|<\/div>/g)) {
    depth += tag[0] === "</div>" ? -1 : 1;
    if (depth === 0) return html.slice(from, from + tag.index + 6);
  }
  throw new Error("no card");
};

// Spec 2026-12-24 (lần 2) §5.5 (T15): what one step draws.
describe("TriageScreen: a step", () => {
  // R39.
  it("draws the back button it is given", () => {
    const html = renderScreen([], {
      href: "/dot-om/chi-tiet?id=e1",
      label: "Đợt ốm",
    });
    expect(html).toMatch(
      /<a[^>]*href="\/dot-om\/chi-tiet\?id=e1"[^>]*>.*Đợt ốm<\/a>/,
    );
    expect(html).not.toContain('href="/tien-ich"');
  });

  // R48, R50, R51, R63.
  it("the first step, top to bottom: back, title, tiles, the group's name, the temperature card with its chip, the signs, the disclaimer, the bar", () => {
    const html = renderScreen();
    order(html, [
      'href="/tien-ich"',
      '<h1 class="text-[30px] leading-9 font-bold text-ink">Kiểm tra triệu chứng</h1>',
      '<div class="grid grid-cols-3 gap-2">',
      '<h2 class="text-[17px] leading-[22px] font-semibold text-ink">Sốt</h2>',
      ">Nhóm 1 trên 6</span>",
      "Nhiệt độ vừa đo (°C)",
      ">Sốt hoặc sờ thấy nóng</button>",
      "</section><ul ",
      sign("yellow", "fever").shown,
      `</ul><p class="px-1 text-[13px] text-muted"${DISCLAIMER}`,
      FIXED_BAR,
    ]);
    // R38: the default way back.
    expect(html).toMatch(/<a[^>]*href="\/tien-ich"[^>]*>.*Chăm sóc<\/a>/);
    expect(html).toMatch(
      /<span class="[^"]*\btext-\[13px\][^"]*\btext-muted\b[^"]*">Nhóm /,
    );
    // One tile per group, by its short name.
    expect(state.tiles?.tiles.map((tile) => tile.label)).toEqual([
      "Sốt",
      "Hô hấp",
      "Tiêu hóa",
      "Da",
      "Hành vi",
      "Khác",
    ]);
    expect(tileStates()).toEqual([
      "current",
      "unasked",
      "unasked",
      "unasked",
      "unasked",
      "unasked",
    ]);
    // The signs and the chips are those of the fever group alone.
    expect(state.questions?.questions.map((item) => item.group)).toEqual(
      Array(state.questions?.questions.length).fill("fever"),
    );
    expect(state.chips?.chips.map((chip) => chip.code)).toEqual(["fever"]);
    expect(html.split(DISCLAIMER)).toHaveLength(2);
  });

  // R50, R64, and what the one-page form had that the steps do not.
  it("no age line, no large 115 pill, no switches and no accordion", () => {
    const html = renderScreen();
    expect(html).not.toContain("Tuổi của bé");
    expect(html).not.toContain("Nhiệt độ gần nhất");
    expect(html).not.toContain("Bé đang có gì?");
    expect(html).not.toContain("Có dấu hiệu nào dưới đây?");
    expect(html).not.toContain('role="switch"');
    expect(html).not.toContain("aria-expanded");
    // 115 is the round button of the bar, and nothing else.
    expect(html.split(TEL)).toHaveLength(2);
    expect(html.indexOf(TEL)).toBeGreaterThan(html.indexOf(FIXED_BAR));
    expect(html).not.toContain(">Gọi cấp cứu 115</span>");
    expect(html).toContain('aria-label="Gọi cấp cứu 115"');
  });

  // R56.
  it("hides the tab bar, and leaves room for the bar's two rows", () => {
    const html = renderScreen();
    expect(state.hideChrome).toBe(true);
    const main = (/<main class="([^"]*)"/.exec(html)?.[1] ?? "").split(" ");
    expect(main).toContain("pb-14");
    expect(main).not.toContain("pb-4");
    expect(html.split(FIXED_BAR)).toHaveLength(2);
  });

  // R51: every step but the fever step.
  it("another step: no temperature card, the chips right above the signs", () => {
    renderScreen();
    state.tiles?.onOpen("breathing");
    const html = renderScreen();
    expect(state.card).toBeNull();
    expect(html).not.toContain("Nhiệt độ vừa đo");
    order(html, [
      ">Hô hấp</h2>",
      ">Nhóm 2 trên 6</span>",
      '<div role="group" aria-label="Hô hấp" class="flex flex-wrap gap-2">',
      "</div></div><ul ",
      `</ul><p class="px-1 text-[13px] text-muted"${DISCLAIMER}`,
    ]);
    expect(state.chips?.chips.map((chip) => chip.group)).toEqual(
      Array(state.chips?.chips.length).fill("breathing"),
    );
    expect(html).not.toContain("Sốt hoặc sờ thấy nóng");
    expect(tileStates()?.slice(0, 2)).toEqual(["unasked", "current"]);
  });

  // R49: the long name over the list, the short one on the tile.
  it("Hành vi, ăn bú is the name of its step and Hành vi its tile", () => {
    renderScreen();
    state.tiles?.onOpen("behaviour");
    const html = renderScreen();
    expect(html).toContain(">Hành vi, ăn bú</h2>");
    expect(html).toContain('aria-current="step"');
    expect(html).toMatch(/aria-current="step"[^>]*>Hành vi<\/button>/);
  });

  // R50, R51, R54, R56, R57.
  it("a reading from the diary fills the field, says so and locks the fever chip on; it opens nothing", () => {
    const html = renderScreen([loggedTemperature(38.5)]);
    expect(state.card).toMatchObject({
      value: "38,5",
      fromDiary: true,
      error: false,
      unmeasured: false,
    });
    expect(html).toContain('value="38,5"');
    expect(html).toContain(">Lấy từ nhật ký trong 6 giờ qua.</p>");
    expect(html).toMatch(
      /aria-pressed="true" aria-disabled="true"[^>]*>✓ Sốt hoặc sờ thấy nóng<\/button>/,
    );
    expect(html).toContain(">Bật theo nhiệt độ đã nhập.</p>");
    // The locked chip counts in n; it is no answer, and a locked text button
    // shows no number.
    expect(state.bar?.main).toBe("Tiếp: Hô hấp");
    expect(state.bar?.skip).toEqual({
      label: "Xem kết quả luôn",
      locked: true,
    });
    // Seen from another step, the fever tile shows the sign the reading
    // turned on.
    state.tiles?.onOpen("breathing");
    renderScreen([loggedTemperature(38.5)]);
    expect(state.tiles?.tiles[0]).toMatchObject({ state: "some", count: 1 });
    state.tiles?.onOpen("fever");
    renderScreen([loggedTemperature(38.5)]);
    // The same reading typed by hand is one.
    state.card?.onChange("38,5");
    const typed = renderScreen([loggedTemperature(38.5)]);
    expect(state.card).toMatchObject({ value: "38,5", fromDiary: false });
    expect(typed).not.toContain("Lấy từ nhật ký trong 6 giờ qua.");
    expect(state.bar?.skip).toEqual({
      label: "Xem kết quả luôn · đã chọn 1",
      locked: false,
    });
  });

  it("the field can be cleared of what the diary put there", () => {
    renderScreen([loggedTemperature(38.5)]);
    state.card?.onChange("");
    const html = renderScreen([loggedTemperature(38.5)]);
    expect(state.card).toMatchObject({ value: "", fromDiary: false });
    expect(html).not.toContain("Bật theo nhiệt độ đã nhập.");
    expect(state.bar?.main).toBe("Không có, sang Hô hấp");
    expect(state.bar?.skip).toEqual({
      label: "Xem kết quả luôn",
      locked: true,
    });
  });

  // R54: a reading under 35,5°C is a red finding of the result, so the steps
  // do not call it nothing.
  it("a temperature under 35,5°C is a sign of the fever group", () => {
    renderScreen();
    state.card?.onChange("35");
    const html = renderScreen();
    expect(state.bar).toMatchObject({
      main: "Tiếp: Hô hấp",
      skip: { label: "Xem kết quả luôn · đã chọn 1", locked: false },
    });
    // No chip is turned on for it.
    expect(html).not.toContain('aria-pressed="true"');
    expect(html).not.toContain("Bật theo nhiệt độ đã nhập.");
    state.bar?.onMain();
    const next = renderScreen();
    expect(state.tiles?.tiles[0]).toMatchObject({ state: "some", count: 1 });
    expect(next).toContain('aria-label="Sốt: 1 dấu hiệu"');
    expect(next).not.toContain('aria-label="Sốt: không có dấu hiệu"');
    // The other groups count their own picks only.
    expect(state.bar).toMatchObject({
      main: "Không có, sang Tiêu hóa",
      skip: { label: "Xem kết quả luôn · đã chọn 1", locked: false },
    });
    state.bar?.onSkip();
    expect(renderScreen()).toContain(">Thân nhiệt dưới 35,5°C</li>");
    expect(state.result?.result.level).toBe("red");

    // From the diary it counts too, and answers nothing.
    keptState.reset();
    renderScreen([loggedTemperature(35)]);
    expect(state.card).toMatchObject({ value: "35", fromDiary: true });
    expect(state.bar).toMatchObject({
      main: "Tiếp: Hô hấp",
      skip: { label: "Xem kết quả luôn", locked: true },
    });
    // At 35,5°C there is no such sign.
    keptState.reset();
    renderScreen();
    state.card?.onChange("35,5");
    renderScreen();
    expect(state.bar?.main).toBe("Không có, sang Hô hấp");
  });

  // R52.
  it("the fever chip on with an empty field asks for a reading", () => {
    const before = renderScreen();
    expect(before).not.toContain(FEVER_UNMEASURED);
    state.chips?.onToggle("fever");
    const html = renderScreen();
    expect(state.card?.unmeasured).toBe(true);
    expect(html.split(FEVER_UNMEASURED)).toHaveLength(2);
    order(html, [
      ">✓ Sốt hoặc sờ thấy nóng</button>",
      FEVER_UNMEASURED,
      "<ul ",
    ]);
    expect(state.bar?.main).toBe("Tiếp: Hô hấp");
    expect(state.bar?.skip).toEqual({
      label: "Xem kết quả luôn · đã chọn 1",
      locked: false,
    });
    state.card?.onChange("37,5");
    expect(renderScreen()).not.toContain(FEVER_UNMEASURED);
    expect(state.card?.unmeasured).toBe(false);
  });

  // R53.
  it("the sign about wet diapers keeps its line from the diary", () => {
    const open = (logs: LogRow[] | null) => {
      keptState.reset();
      renderScreen(logs);
      state.tiles?.onOpen("digestion");
      return renderScreen(logs);
    };
    expect(open([])).toContain(
      ">Nhật ký chưa ghi tã nào trong 24 giờ qua.</span>",
    );
    expect(state.questions?.notes).toEqual({
      few_wet_diapers: "Nhật ký chưa ghi tã nào trong 24 giờ qua.",
    });
    expect(open([log("diaper", { wet: true, dirty: false })])).toContain(
      ">Nhật ký ghi 1 tã ướt trong 24 giờ qua.</span>",
    );
    // While the diary has not loaded there is nothing to say.
    expect(open(null)).not.toContain("Nhật ký");
    expect(state.questions?.notes).toBeUndefined();
  });

  it("picking and typing never scroll the page", () => {
    renderScreen();
    state.chips?.onToggle("fever");
    renderScreen();
    state.questions?.onToggle(sign("yellow", "fever").code);
    renderScreen();
    state.card?.onChange("38");
    renderScreen();
    expect(state.questions?.checked.has(sign("yellow", "fever").code)).toBe(
      true,
    );
    expect(scrollTo).not.toHaveBeenCalled();
  });
});

// Spec 2026-12-24 (lần 2) §5.5 (T16): from step to step and to the result.
describe("TriageScreen: moving on", () => {
  // R58.
  it("the main button marks the group answered and opens the next one, from the top", () => {
    renderScreen();
    expect(state.bar?.main).toBe("Không có, sang Hô hấp");
    state.bar?.onMain();
    const html = renderScreen();
    expect(html).toContain(">Hô hấp</h2>");
    expect(tileStates()?.slice(0, 3)).toEqual(["none", "current", "unasked"]);
    expect(html).toContain('aria-label="Sốt: không có dấu hiệu"');
    expect(scrollTo).toHaveBeenCalledExactlyOnceWith({ top: 0 });
    expect(state.bar?.main).toBe("Không có, sang Tiêu hóa");
    // Something picked: the button reads on.
    state.chips?.onToggle("cough");
    renderScreen();
    expect(state.bar?.main).toBe("Tiếp: Tiêu hóa");
    expect(state.bar?.skip).toEqual({
      label: "Xem kết quả luôn · đã chọn 1",
      locked: false,
    });
    state.bar?.onMain();
    const next = renderScreen();
    expect(next).toContain(">Tiêu hóa</h2>");
    expect(next).toContain('aria-label="Hô hấp: 1 dấu hiệu"');
    expect(next).toMatch(/>Hô hấp · 1<\/button>/);
    // The main button counts its own group, the text button every group.
    expect(state.bar).toMatchObject({
      main: "Không có, sang Da",
      skip: { label: "Xem kết quả luôn · đã chọn 1", locked: false },
    });
    expect(scrollTo).toHaveBeenCalledTimes(2);
  });

  // R49.
  it("a tile opens its group and marks nothing; the last group has no text button", () => {
    renderScreen();
    state.tiles?.onOpen("other");
    const html = renderScreen();
    expect(html).toContain(">Khác</h2>");
    expect(html).toContain(">Nhóm 6 trên 6</span>");
    expect(tileStates()).toEqual([
      "unasked",
      "unasked",
      "unasked",
      "unasked",
      "unasked",
      "current",
    ]);
    expect(state.bar).toMatchObject({
      main: "Không có, xem kết quả",
      skip: null,
    });
    expect(scrollTo).toHaveBeenCalledExactlyOnceWith({ top: 0 });
    state.questions?.onToggle(sign("red", "other").code);
    renderScreen();
    expect(state.bar).toMatchObject({ main: "Xem kết quả", skip: null });
  });

  // R57.
  it("Xem kết quả luôn does nothing until something is answered", () => {
    renderScreen();
    expect(state.bar?.skip).toEqual({
      label: "Xem kết quả luôn",
      locked: true,
    });
    state.bar?.onSkip();
    renderScreen();
    expect(state.result).toBeNull();
    expect(state.bar?.skip?.locked).toBe(true);
    expect(scrollTo).not.toHaveBeenCalled();
    // A temperature typed by hand opens it.
    state.card?.onChange("36,8");
    renderScreen();
    expect(state.bar?.skip?.locked).toBe(false);
  });

  // R81.
  it("a temperature that is not one holds the fever step and shows the error, whichever way out is pressed", () => {
    renderScreen();
    state.card?.onChange("abc");
    renderScreen();
    expect(state.card?.error).toBe(false);
    const ways = [
      () => state.bar?.onMain(),
      () => state.tiles?.onOpen("skin"),
      () => state.bar?.onSkip(),
    ];
    for (const leave of ways) {
      leave();
      const html = renderScreen();
      expect(html).toContain(">Sốt</h2>");
      expect(state.card?.error).toBe(true);
      expect(html).toContain(
        `<p role="alert" class="text-[15px] text-danger">${ERROR}</p>`,
      );
      expect(state.result).toBeNull();
    }
    // The page went to the top once, to show the error.
    expect(scrollTo).toHaveBeenCalledExactlyOnceWith({ top: 0 });
    state.card?.onChange("37,2");
    renderScreen();
    state.bar?.onMain();
    const html = renderScreen();
    expect(html).toContain(">Hô hấp</h2>");
    expect(html).not.toContain(ERROR);
    // Back on the fever step the error is gone.
    state.tiles?.onOpen("fever");
    renderScreen();
    expect(state.card).toMatchObject({ value: "37,2", error: false });
  });

  // R59.
  it("the result is what evaluateTriage makes of the ticked signs and the temperature; chips change nothing", () => {
    const yellow = sign("yellow", "fever");
    renderScreen();
    state.card?.onChange("40");
    renderScreen();
    state.questions?.onToggle(yellow.code);
    renderScreen();
    state.bar?.onSkip();
    const html = renderScreen();
    expect(state.result?.result).toEqual(
      evaluateTriage({
        questions: TRIAGE.questions,
        checked: new Set([yellow.code]),
        celsius: 40,
        ageDays: AGE,
      }),
    );
    expect(state.result?.result.level).toBe("red");
    expect(html).toContain(">Sốt từ 40°C trở lên</li>");
    expect(html).toContain(`>${yellow.shown}</li>`);
    // The steps are gone, and so is their bar.
    expect(state.tiles).toBeNull();
    expect(state.bar).toBeNull();
    expect(html).not.toContain("Nhóm ");
    // The family's contacts reach the call list.
    expect(state.result?.contacts).toEqual(CONTACTS);
    expect(html).toContain('href="tel:0900000000"');

    // The temperature alone reaches the first aid and the suggestions too.
    keptState.reset();
    renderScreen();
    state.card?.onChange("40");
    renderScreen();
    state.bar?.onSkip();
    renderScreen();
    expect(state.result?.result).toEqual({
      level: "red",
      findings: [{ level: "red", text: "Sốt từ 40°C trở lên" }],
    });
    expect(state.result?.firstAid?.map((block) => block.code)).toEqual([
      "fever",
    ]);
    expect(
      state.result?.suggestions?.map((item) => item.article.code),
    ).toContain("sot");

    // The result keeps the temperature it was asked with: a reading that
    // reaches the diary while it shows changes nothing.
    keptState.reset();
    renderScreen([loggedTemperature(38.5)]);
    state.bar?.onMain();
    renderScreen([loggedTemperature(38.5)]);
    state.bar?.onSkip();
    renderScreen([loggedTemperature(38.5)]);
    const asked = state.result;
    expect(asked?.result.level).toBe("yellow");
    renderScreen([loggedTemperature(37)]);
    expect(state.result?.result).toEqual(asked?.result);
    expect(state.result?.firstAid).toEqual(asked?.firstAid);
    expect(state.result?.suggestions).toEqual(asked?.suggestions);

    // Chips alone: green, with what they suggest.
    keptState.reset();
    renderScreen();
    state.tiles?.onOpen("breathing");
    renderScreen();
    state.chips?.onToggle("cough");
    renderScreen();
    state.bar?.onSkip();
    renderScreen();
    expect(state.result?.result).toEqual({ level: "green", findings: [] });
    expect(state.result?.suggestions?.length).toBeGreaterThan(0);
  });

  // R60.
  it("asked for early, the result names the groups not asked; Trả lời nốt opens the first of them with every answer kept", () => {
    const red = sign("red", "breathing");
    renderScreen();
    state.bar?.onMain();
    renderScreen();
    state.questions?.onToggle(red.code);
    renderScreen();
    state.bar?.onSkip();
    const html = renderScreen();
    const line = "Chưa hỏi: Tiêu hóa, Da, Hành vi, Khác.";
    expect(state.result?.unasked).toBe(line);
    // The ticked sign reaches the first aid.
    expect(state.result?.firstAid?.map((block) => block.code)).toEqual([
      "breathing",
    ]);
    order(html, [
      `>${RESULT_TITLE.red}</p>`,
      `>${line}</p>`,
      ">Trả lời nốt</button>",
      `>${red.shown}</li>`,
    ]);
    scrollTo.mockClear();
    state.result?.onAnswerRest?.();
    const back = renderScreen();
    expect(state.result).toBeNull();
    expect(back).toContain(">Tiêu hóa</h2>");
    expect(back).toContain(">Nhóm 3 trên 6</span>");
    expect(tileStates()).toEqual([
      "none",
      "some",
      "current",
      "unasked",
      "unasked",
      "unasked",
    ]);
    expect(scrollTo).toHaveBeenCalledExactlyOnceWith({ top: 0 });
    // The sign is still ticked.
    state.tiles?.onOpen("breathing");
    renderScreen();
    expect(state.questions?.checked.has(red.code)).toBe(true);
  });

  // R82.
  it("every group passed with nothing: Theo dõi tại nhà, and no group left to ask", () => {
    renderScreen();
    for (let i = 0; i < 6; i += 1) {
      state.bar?.onMain();
      renderScreen();
    }
    const html = renderScreen();
    expect(state.result?.result).toEqual({ level: "green", findings: [] });
    expect(state.result?.unasked).toBeNull();
    expect(html).toContain(`>${RESULT_TITLE.green}</p>`);
    expect(html).not.toContain("Chưa hỏi");
    expect(html).not.toContain("Trả lời nốt");
    expect(scrollTo).toHaveBeenCalledTimes(6);
  });

  // R52.
  it("the result repeats that the fever has no reading", () => {
    renderScreen();
    state.chips?.onToggle("fever");
    renderScreen();
    state.bar?.onSkip();
    const html = renderScreen();
    expect(state.result?.feverUnmeasured).toBe(true);
    expect(html.split(FEVER_UNMEASURED)).toHaveLength(2);
    // A reading that reaches the diary afterwards does not take it away.
    expect(renderScreen([loggedTemperature(37)])).toContain(FEVER_UNMEASURED);
    expect(state.result?.feverUnmeasured).toBe(true);
    // With a reading there is nothing to repeat.
    keptState.reset();
    renderScreen();
    state.chips?.onToggle("fever");
    renderScreen();
    state.card?.onChange("37,8");
    renderScreen();
    state.bar?.onSkip();
    expect(renderScreen()).not.toContain(FEVER_UNMEASURED);
    expect(state.result?.feverUnmeasured).toBe(false);
  });

  // R61, R64.
  it("red: 115 inside the card and on a red bar, none under the header, no tab bar", () => {
    const red = sign("red", "fever");
    renderScreen();
    state.questions?.onToggle(red.code);
    renderScreen();
    state.bar?.onSkip();
    const html = renderScreen();
    expect(html).toContain(`>${RESULT_TITLE.red}</p>`);
    expect(state.hideChrome).toBe(true);
    // The card's button, the call list's, the bar's.
    expect(html.split(TEL)).toHaveLength(4);
    const card = alertCard(html);
    order(card, [`>${red.shown}</li>`, TEL, ">Gọi cấp cứu 115</span>"]);
    expect(html.slice(0, html.indexOf('role="alert"'))).not.toContain(TEL);
    expect(html.split(FIXED_BAR)).toHaveLength(2);
    expect(html.lastIndexOf(">Gọi cấp cứu 115</span>")).toBeGreaterThan(
      html.indexOf(">Làm lại<"),
    );
    const main = (/<main class="([^"]*)"/.exec(html)?.[1] ?? "").split(" ");
    expect(main).toContain("pb-4");
  });

  // R61.
  it("yellow and green: no bar of the page's own, the tab bar is back", () => {
    for (const level of ["yellow", "green"] as const) {
      keptState.reset();
      renderScreen();
      if (level === "yellow") {
        state.questions?.onToggle(sign("yellow", "fever").code);
        renderScreen();
      } else state.card?.onChange("36,8");
      renderScreen();
      state.bar?.onSkip();
      const html = renderScreen();
      expect(html).toContain(`>${RESULT_TITLE[level]}</p>`);
      expect(state.hideChrome).toBe(false);
      expect(html).not.toContain(FIXED_BAR);
      expect(html).not.toContain(">Gọi cấp cứu 115</span>");
      // The call list's own 115 pill is all there is.
      expect(html.split(TEL)).toHaveLength(2);
    }
  });

  // R62, R63.
  it("on the result the back button is Sửa câu trả lời: back to the step it was asked from, with every answer", () => {
    const yellow = sign("yellow", "breathing");
    renderScreen();
    state.tiles?.onOpen("breathing");
    renderScreen();
    state.questions?.onToggle(yellow.code);
    renderScreen();
    state.chips?.onToggle("cough");
    renderScreen();
    state.bar?.onSkip();
    const html = renderScreen();
    expect(state.header?.back).toMatchObject({ label: "Sửa câu trả lời" });
    expect(html).toMatch(
      /<header[^>]*><div[^>]*><button type="button"[^>]*>.*?Sửa câu trả lời<\/button>/,
    );
    expect(html).not.toContain('href="/tien-ich"');
    expect(html).toContain(">Kiểm tra triệu chứng</h1>");
    // The disclaimer under the header and at the end, as before.
    expect(html.split(DISCLAIMER)).toHaveLength(3);
    scrollTo.mockClear();
    const back = state.header?.back;
    if (!back || !("onClick" in back)) throw new Error("no onClick");
    back.onClick();
    const step = renderScreen();
    expect(state.result).toBeNull();
    expect(step).toContain(">Hô hấp</h2>");
    expect(state.questions?.checked.has(yellow.code)).toBe(true);
    expect(state.chips?.selected.has("cough")).toBe(true);
    expect(step).toMatch(/<a[^>]*href="\/tien-ich"[^>]*>.*Chăm sóc<\/a>/);
    expect(scrollTo).toHaveBeenCalledExactlyOnceWith({ top: 0 });
  });

  // R62.
  it("Làm lại forgets every answer and starts at the first group", () => {
    renderScreen([loggedTemperature(37)]);
    state.card?.onChange("39,5");
    renderScreen([loggedTemperature(37)]);
    state.bar?.onMain();
    renderScreen([loggedTemperature(37)]);
    state.questions?.onToggle(sign("red", "breathing").code);
    renderScreen([loggedTemperature(37)]);
    state.bar?.onSkip();
    renderScreen([loggedTemperature(37)]);
    expect(state.result?.result.level).toBe("red");
    scrollTo.mockClear();
    state.result?.onRestart();
    const html = renderScreen([loggedTemperature(37)]);
    expect(state.result).toBeNull();
    expect(html).toContain(">Sốt</h2>");
    expect(tileStates()).toEqual([
      "current",
      "unasked",
      "unasked",
      "unasked",
      "unasked",
      "unasked",
    ]);
    // The field shows the diary's reading again.
    expect(state.card).toMatchObject({ value: "37", fromDiary: true });
    expect(state.questions?.checked.size).toBe(0);
    expect(state.bar?.skip).toEqual({
      label: "Xem kết quả luôn",
      locked: true,
    });
    expect(scrollTo).toHaveBeenCalledExactlyOnceWith({ top: 0 });
  });
});
