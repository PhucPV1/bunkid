import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TabBarView } from "@/components/nav/TabBar";
import { Icon } from "@/components/ui/Icon";
import type { Glass } from "@/components/ui/Glass";
import type { Switch } from "@/components/ui/Switch";
import { keptState } from "@/components/ui/testState";
import { findElements, hostElements } from "@/components/ui/testTree";
import { CONDITIONS } from "@/lib/content/conditions";
import { TRIAGE } from "@/lib/content/triage";
import { logsKey } from "@/lib/data/logs";
import {
  questionText,
  RESULT_TITLE,
  visibleQuestions,
  type TriageResult as Result,
} from "@/lib/rules/triage";
import { visibleSymptoms } from "@/lib/rules/symptoms";
import { ageDays } from "@/lib/rules/time";
import type { Baby, LogRow } from "@/lib/supabase/rows";
import { SymptomChips } from "./SymptomChips";
import { TriageResult } from "./TriageResult";
import { TriageScreen } from "./TriageScreen";

// Spec 2026-11-19 §6: what TriageScreen asks of the chrome and gives the bar.
const state = vi.hoisted(() => ({
  hideChrome: undefined as boolean | undefined,
  bar: null as {
    count: number;
    locked: boolean;
    onSubmit: () => void;
    onNone: () => void;
  } | null,
  chips: null as { onToggle: (code: string) => void } | null,
  // The question switches, and the cards (the first holds the temperature).
  switches: [] as ComponentProps<typeof Switch>[],
  cards: [] as ComponentProps<typeof Glass>[],
  // Makes the temperature field read as invalid.
  badTemperature: false,
  // How many times a result was worked out.
  evaluated: 0,
}));
vi.mock("react", async (importOriginal) => {
  const { withKeptState } = await import("@/components/ui/testState");
  return withKeptState(await importOriginal<typeof import("react")>());
});
vi.mock("@/components/ui/Glass", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/components/ui/Glass")>();
  return {
    Glass: (props: ComponentProps<typeof Glass>) => {
      state.cards.push(props);
      return actual.Glass(props);
    },
  };
});
vi.mock("@/components/ui/Switch", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/components/ui/Switch")>();
  return {
    Switch: (props: ComponentProps<typeof Switch>) => {
      state.switches.push(props);
      return actual.Switch(props);
    },
  };
});
vi.mock("./SymptomChips", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./SymptomChips")>();
  return {
    SymptomChips: (props: Parameters<typeof actual.SymptomChips>[0]) => {
      state.chips = props;
      return actual.SymptomChips(props);
    },
  };
});
vi.mock("@/components/actions/ChromeVisibility", () => ({
  useHideChrome: (hide: boolean) => {
    state.hideChrome = hide;
  },
}));
vi.mock("./ResultBar", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./ResultBar")>();
  type Props = Parameters<typeof actual.ResultBar>[0];
  return {
    ...actual,
    ResultBar: (props: Props) => {
      state.bar = props;
      return actual.ResultBar(props);
    },
  };
});
vi.mock("@/lib/rules/triage", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/rules/triage")>();
  return {
    ...actual,
    parseCelsius: (raw: string) =>
      state.badTemperature ? "bad" : actual.parseCelsius(raw),
    evaluateTriage: (...args: Parameters<typeof actual.evaluateTriage>) => {
      state.evaluated += 1;
      return actual.evaluateTriage(...args);
    },
  };
});

beforeEach(() => {
  keptState.reset();
  state.hideChrome = undefined;
  state.bar = null;
  state.chips = null;
  state.badTemperature = false;
  state.evaluated = 0;
});
afterEach(() => {
  vi.unstubAllGlobals();
});

const baby = {
  id: "b1",
  family_id: "f1",
  name: "Bun",
  dob: "2026-09-10",
} as Baby;

function renderScreen(logs: LogRow[] = []) {
  keptState.rewind();
  state.bar = null;
  state.switches = [];
  state.cards = [];
  const client = new QueryClient();
  client.setQueryData(logsKey("b1"), logs);
  return renderToStaticMarkup(
    <QueryClientProvider client={client}>
      <TriageScreen baby={baby} />
    </QueryClientProvider>,
  );
}

// A temperature logged an hour ago.
function loggedTemperature(celsius: number): LogRow {
  const at = new Date(Date.now() - 3_600_000).toISOString();
  return {
    id: "c1",
    baby_id: "b1",
    type: "temperature",
    started_at: at,
    ended_at: at,
    details: { celsius, method: "nach" },
    note: null,
    created_by: "u1",
    created_at: at,
    updated_at: at,
  } as LogRow;
}

describe("TriageScreen", () => {
  // Spec 2026-12-24 (lần 2) R39.
  it("draws the back button it is given", () => {
    keptState.rewind();
    const html = renderToStaticMarkup(
      <QueryClientProvider client={new QueryClient()}>
        <TriageScreen
          baby={baby}
          back={{ href: "/dot-om/chi-tiet?id=e1", label: "Đợt ốm" }}
        />
      </QueryClientProvider>,
    );
    expect(html).toMatch(
      /<a[^>]*href="\/dot-om\/chi-tiet\?id=e1"[^>]*>.*Đợt ốm<\/a>/,
    );
    expect(html).not.toContain('href="/tien-ich"');
  });

  it("a glass temperature card, one switch per visible question and the 115 pill", () => {
    const html = renderScreen();
    const visible = visibleQuestions(
      TRIAGE.questions,
      ageDays(baby.dob, new Date()),
    );
    // Spec 2026-12-24 (lần 2) R38.
    expect(html).toMatch(/<a[^>]*href="\/tien-ich"[^>]*>.*Chăm sóc<\/a>/);
    expect(html).not.toContain('href="/suc-khoe"');
    expect(html.match(/role="switch"/g)).toHaveLength(visible.length);
    expect(html).not.toContain('type="checkbox"');
    expect(html).toContain('inputMode="decimal"');
    expect(html).toContain("bg-danger-solid");
    expect(html).not.toContain("bg-alarm");
    const age = ageDays(baby.dob, new Date());
    const chips = visibleSymptoms(TRIAGE.symptoms, age);
    // Spec 2026-11-19 §6: every chip group starts closed.
    const groups = new Set(chips.map((chip) => chip.group));
    expect(html.match(/aria-expanded="false"/g)).toHaveLength(groups.size);
    expect(html).not.toContain('aria-expanded="true"');
    expect(html).not.toContain("aria-pressed=");
    expect(html).toContain(">Mở nhóm rồi chạm để chọn, chọn được nhiều.</p>");
    expect(html).not.toContain("Chạm để chọn, chọn được nhiều.");
    expect(html).toContain(">Bé đang có gì?</h2>");
    expect(html).toContain(">Có dấu hiệu nào dưới đây?</h2>");
    expect(html.indexOf("Bé đang có gì?")).toBeLessThan(
      html.indexOf("Có dấu hiệu nào dưới đây?"),
    );
    expect(html).not.toContain("Đánh dấu những gì bé đang có:");
  });

  // Spec 2026-11-19 §6.
  it("the result bar replaces the buttons at the end of the form", () => {
    const html = renderScreen();
    expect(state.bar?.count).toBe(0);
    expect(html).not.toContain("min-h-[50px]");
    expect(html.match(/>Xem kết quả<\/button>/g)).toHaveLength(1);
    // The 115 pill at the top and the round 115 button of the bar.
    expect(html.match(/href="tel:115"/g)).toHaveLength(2);
    expect(html.match(/>Gọi cấp cứu 115<\/span>/g)).toHaveLength(1);
    expect(html.indexOf(">Gọi cấp cứu 115</span>")).toBeLessThan(
      html.indexOf(">Có dấu hiệu nào dưới đây?</h2>"),
    );
    expect(html.match(/aria-label="Gọi cấp cứu 115"/g)).toHaveLength(1);
  });

  it("hides the tab bar and + while there is no result", () => {
    renderScreen();
    expect(state.hideChrome).toBe(true);
  });

  it("the bar counts the fever chip locked by a logged temperature", () => {
    const html = renderScreen([loggedTemperature(38.5)]);
    expect(state.bar?.count).toBe(1);
    // Spec 2026-12-24 (lần 2) R7: a reading from the diary keeps the bar
    // locked, and a locked bar shows no count (the lock tests are below).
    expect(html).toContain(">Xem kết quả</button>");
  });

  it("Xem kết quả with a bad temperature scrolls to the top and works out nothing", () => {
    const scrollTo = vi.fn();
    vi.stubGlobal("window", { scrollTo });
    state.badTemperature = true;
    renderScreen();
    state.bar?.onSubmit();
    expect(scrollTo).toHaveBeenCalledExactlyOnceWith({ top: 0 });
    expect(state.evaluated).toBe(0);
  });

  it("Xem kết quả with a valid temperature works out the result", () => {
    const scrollTo = vi.fn();
    vi.stubGlobal("window", { scrollTo });
    renderScreen();
    state.bar?.onSubmit();
    expect(state.evaluated).toBe(1);
    expect(scrollTo).toHaveBeenCalledExactlyOnceWith({ top: 0 });
  });
});

// Spec 2026-11-19 §6.
describe("ResultBar", () => {
  const bar = async (count: number) => {
    const { ResultBar } =
      await vi.importActual<typeof import("./ResultBar")>("./ResultBar");
    return renderToStaticMarkup(
      <ResultBar
        count={count}
        locked={false}
        onSubmit={() => {}}
        onNone={() => {}}
      />,
    );
  };

  it("sits where the tab bar sits, a fully round glass-strong bar", async () => {
    const html = await bar(0);
    const outer = html.slice(0, html.indexOf(">")).split(/[" ]/);
    // The classes that place the tab bar, read from its own markup.
    const nav = renderToStaticMarkup(<TabBarView current={null} />);
    const place = (/<nav[^>]* class="([^"]*)"/.exec(nav)?.[1] ?? "")
      .split(" ")
      .filter((name) =>
        /^(fixed|inset-|bottom-|z-|mx-auto|max-w-|print:)/.test(name),
      );
    expect(place).toEqual([
      "fixed",
      "inset-x-4",
      "bottom-[max(calc(env(safe-area-inset-bottom)+10px),26px)]",
      "z-10",
      "mx-auto",
      "max-w-md",
      "print:hidden",
    ]);
    for (const name of [
      ...place,
      "glass-strong",
      "rounded-full",
      "p-1.5",
      "gap-2",
    ])
      expect(outer).toContain(name);
  });

  it("a round 56 px 115 link, then the primary button", async () => {
    const html = await bar(0);
    expect(html).toMatch(
      /<a href="tel:115" aria-label="Gọi cấp cứu 115" class="[^"]*\bsize-14\b[^"]*\brounded-full\b[^"]*\bbg-danger-solid text-on-danger\b[^"]*">/,
    );
    expect(html).toContain('d="M22 16.9v3');
    expect(html.indexOf('href="tel:115"')).toBeLessThan(
      html.indexOf("<button"),
    );
    expect(html).toMatch(
      /<button type="button" class="[^"]*\bh-14\b[^"]*\bflex-1\b[^"]*\bbg-accent text-on-accent\b[^"]*">Xem kết quả<\/button>/,
    );
  });

  it("says how many answers are picked once there are some", async () => {
    expect(await bar(3)).toContain(">Xem kết quả · đã chọn 3</button>");
  });

  // Spec 2026-12-24 (lần 2) R7 (T4): with an answer the bar is what it was.
  it("not locked: the markup of 2026-11-19, character for character", async () => {
    expect(await bar(2)).toBe(
      [
        '<div class="glass-strong fixed inset-x-4 bottom-[max(calc(env(safe-area-inset-bottom)+10px),26px)] z-10 mx-auto flex max-w-md items-center gap-2 rounded-full p-1.5 shadow-[0_10px_30px_rgb(0_0_0/0.15)] in-data-[theme=dark]:shadow-[0_10px_30px_rgb(0_0_0/0.25)] in-data-[theme=night]:shadow-none print:hidden">',
        '<a href="tel:115" aria-label="Gọi cấp cứu 115" class="flex size-14 shrink-0 items-center justify-center rounded-full bg-danger-solid text-on-danger transition-transform duration-[120ms] active:scale-[0.97]">',
        renderToStaticMarkup(<Icon name="phone" size={24} />),
        "</a>",
        '<button type="button" class="flex h-14 min-w-0 flex-1 items-center justify-center rounded-full bg-accent text-on-accent px-5 text-base font-semibold whitespace-nowrap transition-transform duration-[120ms] active:scale-[0.97]">Xem kết quả · đã chọn 2</button>',
        "</div>",
      ].join(""),
    );
  });

  // Spec 2026-12-24 (lần 2) R7 (T4).
  it("locked: Xem kết quả does nothing, and the way on is a text button under it", async () => {
    const { ResultBar } =
      await vi.importActual<typeof import("./ResultBar")>("./ResultBar");
    const onSubmit = vi.fn();
    const onNone = vi.fn();
    const tree = ResultBar({ count: 0, locked: true, onSubmit, onNone });
    const [result, none, ...rest] = hostElements(tree, "button");
    expect(rest).toEqual([]);
    expect(result.props.children).toBe("Xem kết quả");
    // Locked with a fever chip the diary's temperature put on: no count shown.
    const [withChip] = hostElements(
      ResultBar({ count: 1, locked: true, onSubmit, onNone }),
      "button",
    );
    expect(withChip.props.children).toBe("Xem kết quả");
    expect(result.props["aria-disabled"]).toBe("true");
    expect(result.props.onClick).toBeUndefined();
    expect(String(result.props.className).split(" ")).toContain("opacity-50");
    // A locked button does not answer a press.
    expect(String(result.props.className).split(" ")).not.toContain(
      "active:scale-[0.97]",
    );
    expect(none.props.children).toBe("Bé không có dấu hiệu nào ở trên");
    expect(none.props.type).toBe("button");
    for (const name of [
      "basis-full",
      "min-h-11",
      "text-[15px]",
      "font-semibold",
      "text-accent-text",
    ])
      expect(String(none.props.className).split(" ")).toContain(name);
    (none.props.onClick as () => void)();
    expect(onNone).toHaveBeenCalledOnce();
    expect(onSubmit).not.toHaveBeenCalled();
    // The same bar in two rows: only the shape differs.
    const outer = (html: string) =>
      (/^<div class="([^"]*)"/.exec(html)?.[1] ?? "").split(" ");
    const html = renderToStaticMarkup(tree);
    const open = outer(await bar(0));
    expect(outer(html).filter((name) => !open.includes(name))).toEqual([
      "flex-wrap",
      "rounded-[28px]",
    ]);
    expect(open.filter((name) => !outer(html).includes(name))).toEqual([
      "rounded-full",
    ]);
    expect(html).toContain('<a href="tel:115" aria-label="Gọi cấp cứu 115"');
  });

  it("not locked: no text button and nothing disabled", async () => {
    const html = await bar(0);
    expect(html).not.toContain("Bé không có dấu hiệu nào ở trên");
    expect(html).not.toContain("aria-disabled");
    expect(html).not.toContain("opacity-50");
  });
});

// Spec 2026-12-24 (lần 2) R8 (T4).
describe("RedCallBar", () => {
  it("the same bar with one red 115 link across it", async () => {
    const { RedCallBar, ResultBar } =
      await vi.importActual<typeof import("./ResultBar")>("./ResultBar");
    const html = renderToStaticMarkup(<RedCallBar />);
    const open = renderToStaticMarkup(
      <ResultBar
        count={1}
        locked={false}
        onSubmit={() => {}}
        onNone={() => {}}
      />,
    );
    expect(html.slice(0, html.indexOf(">"))).toBe(
      open.slice(0, open.indexOf(">")),
    );
    const link = /<a href="tel:115" class="([^"]*)">(.*)<\/a><\/div>$/.exec(
      html,
    );
    for (const name of ["h-14", "flex-1", "bg-danger-solid", "text-on-danger"])
      expect(link?.[1].split(" ")).toContain(name);
    expect(link?.[2]).toBe(
      `${renderToStaticMarkup(<Icon name="phone" size={22} />)}<span>Gọi cấp cứu 115</span>`,
    );
    expect(html).not.toContain("<button");
  });
});

// Spec 2026-12-24 (lần 2) R7 (T4).
describe("TriageScreen: no result without an answer", () => {
  const NONE = ">Bé không có dấu hiệu nào ở trên</button>";
  const typeTemperature = (value: string) => {
    const [input] = state.cards.flatMap((card) =>
      hostElements(card.children, "input"),
    );
    (input.props.onChange as (e: unknown) => void)({ target: { value } });
  };
  const main = (html: string) => /<main class="([^"]*)"/.exec(html)?.[1] ?? "";

  it("locked with no answer and no temperature, with room for the taller bar", () => {
    const html = renderScreen();
    expect(state.bar?.locked).toBe(true);
    expect(html).toContain(NONE);
    expect(main(html).split(" ")).toContain("pb-10");
    expect(main(html).split(" ")).not.toContain("pb-4");
  });

  it("one chip opens it; taking the chip away locks it again", () => {
    renderScreen();
    const age = ageDays(baby.dob, new Date());
    const [chip] = visibleSymptoms(TRIAGE.symptoms, age);
    state.chips?.onToggle(chip.code);
    const html = renderScreen();
    expect(state.bar).toMatchObject({ locked: false, count: 1 });
    expect(html).not.toContain(NONE);
    expect(main(html).split(" ")).toContain("pb-4");
    expect(main(html).split(" ")).not.toContain("pb-10");
    state.chips?.onToggle(chip.code);
    renderScreen();
    expect(state.bar?.locked).toBe(true);
  });

  it("one switch opens it", () => {
    renderScreen();
    state.switches[0].onChange(true);
    renderScreen();
    expect(state.bar).toMatchObject({ locked: false, count: 1 });
  });

  it("a temperature filled in from the diary does not open it; a typed one does", () => {
    const html = renderScreen([loggedTemperature(37)]);
    expect(html).toContain(NONE);
    expect(state.bar).toMatchObject({ locked: true, count: 0 });
    // The logged value is cleared by hand, then only spaces are typed.
    typeTemperature("");
    renderScreen([loggedTemperature(37)]);
    expect(state.bar?.locked).toBe(true);
    typeTemperature("  ");
    renderScreen();
    expect(state.bar?.locked).toBe(true);
    typeTemperature("36,8");
    renderScreen();
    expect(state.bar?.locked).toBe(false);
  });

  it("a logged fever does not open it either: the chip it locks on is not an answer", () => {
    const html = renderScreen([loggedTemperature(38.5)]);
    expect(state.bar).toMatchObject({ locked: true, count: 1 });
    expect(html).toContain(NONE);
    // Typing the same reading by hand is an answer.
    typeTemperature("38,5");
    const typed = renderScreen([loggedTemperature(38.5)]);
    expect(state.bar).toMatchObject({ locked: false, count: 1 });
    expect(typed).toContain(">Xem kết quả · đã chọn 1</button>");
    expect(typed).not.toContain(NONE);
  });

  it("Bé không có dấu hiệu nào ở trên gives Theo dõi tại nhà", () => {
    vi.stubGlobal("window", { scrollTo: vi.fn() });
    renderScreen();
    state.bar?.onNone();
    const html = renderScreen();
    expect(state.evaluated).toBe(1);
    expect(html).toContain(">Theo dõi tại nhà</p>");
    expect(state.bar).toBeNull();
    expect(main(html).split(" ")).toContain("pb-4");
  });
});

// Spec 2026-12-24 (lần 2) R8 (T4).
describe("TriageScreen: 115 by the level of the result", () => {
  const PILL = ">Gọi cấp cứu 115</span>";
  function resultWith(level: "red" | "yellow" | null) {
    vi.stubGlobal("window", { scrollTo: vi.fn() });
    renderScreen();
    if (level) {
      const age = ageDays(baby.dob, new Date());
      const index = visibleQuestions(TRIAGE.questions, age).findIndex(
        (question) => question.level === level,
      );
      const label = questionText(
        visibleQuestions(TRIAGE.questions, age)[index],
        age,
      );
      state.switches.find((s) => s.label === label)?.onChange(true);
      renderScreen();
      state.bar?.onSubmit();
    } else state.bar?.onNone();
    return renderScreen();
  }

  // Spec 2026-12-24 (lần 2) R61: the pill is inside the card now.
  it("red: the pill is in the card, a red bar at the bottom, no tab bar", () => {
    const html = resultWith("red");
    expect(html).toContain(`>${RESULT_TITLE.red}</p>`);
    // The pill, then the bar.
    expect(html.split(PILL)).toHaveLength(3);
    expect(html.indexOf(PILL)).toBeGreaterThan(html.indexOf(RESULT_TITLE.red));
    expect(html.lastIndexOf(PILL)).toBeGreaterThan(html.indexOf(">Làm lại<"));
    expect(html.match(/fixed inset-x-4/g)).toHaveLength(1);
    expect(state.hideChrome).toBe(true);
    expect(state.bar).toBeNull();
  });

  it("yellow and green: no pill, no bar, the tab bar is back", () => {
    for (const level of ["yellow", null] as const) {
      keptState.reset();
      const html = resultWith(level);
      expect(html).toContain(`>${RESULT_TITLE[level ?? "green"]}</p>`);
      expect(html).not.toContain(PILL);
      expect(html).not.toContain("fixed inset-x-4");
      expect(state.hideChrome).toBe(false);
    }
  });
});

describe("TriageResult", () => {
  it("a soft danger card without emoji, the call list and a large Làm lại", () => {
    const result = {
      level: "red",
      findings: [{ text: "Bé khó thở" }],
    } as unknown as Result;
    const html = renderToStaticMarkup(
      <TriageResult
        result={result}
        ageDays={30}
        contacts={[]}
        onRestart={() => {}}
      />,
    );
    expect(html).toContain('role="alert"');
    expect(html).toContain("rounded-[28px] p-4 bg-danger-soft text-danger-ink");
    expect(html).not.toMatch(/🔴|🟡|🟢/);
    expect(html).toContain(">Bé khó thở</li>");
    expect(html).toContain('href="tel:115"');
    expect(html).toMatch(/min-h-\[50px\][^>]*>Làm lại<\/button>/);
  });

  it("red: first aid blocks, then the way there, then the possible conditions", () => {
    const result = {
      level: "red",
      findings: [{ level: "red", text: "Bé co giật" }],
    } as unknown as Result;
    const seizure = TRIAGE.firstAid.find((b) => b.code === "seizure");
    const sot = CONDITIONS.articles.find((a) => a.code === "sot");
    if (!seizure || !sot) throw new Error("content");
    const html = renderToStaticMarkup(
      <TriageResult
        result={result}
        ageDays={200}
        contacts={[]}
        onRestart={() => {}}
        firstAid={[seizure]}
        suggestions={[
          { article: sot, matched: ["Sốt hoặc sờ thấy nóng"], score: 1 },
        ]}
      />,
    );
    const aid = html.indexOf(`>${seizure.title}</h2>`);
    const way = html.indexOf(">Trên đường đi</h2>");
    const tabs = html.indexOf('role="tablist"');
    expect(aid).toBeGreaterThan(-1);
    expect(way).toBeGreaterThan(aid);
    expect(tabs).toBeGreaterThan(way);
    expect(html).toContain("border-2");
    expect(html).toContain("border-danger-solid");
    expect(html).toContain(`<li>${seizure.steps[0]}</li>`);
    expect(html).toContain(`<li>${TRIAGE.whileGoing[0]}</li>`);
    expect(html).not.toContain("Chăm bé tại nhà");
  });

  it("yellow without first aid: Trong lúc chờ đi khám uses the general home care", () => {
    const result = { level: "yellow", findings: [] } as unknown as Result;
    const html = renderToStaticMarkup(
      <TriageResult
        result={result}
        ageDays={200}
        contacts={[]}
        onRestart={() => {}}
      />,
    );
    expect(html).toContain(">Trong lúc chờ đi khám</h2>");
    expect(html).toContain(`<li>${TRIAGE.homeCare[0]}</li>`);
  });

  it("green: Làm ngay tại nhà with the fever block; Chăm bé tại nhà only without suggestions", () => {
    const result = { level: "green", findings: [] } as unknown as Result;
    const fever = TRIAGE.firstAid.find((b) => b.code === "fever");
    const sot = CONDITIONS.articles.find((a) => a.code === "sot");
    if (!fever || !sot) throw new Error("content");
    const withData = renderToStaticMarkup(
      <TriageResult
        result={result}
        ageDays={200}
        contacts={[]}
        onRestart={() => {}}
        firstAid={[fever]}
        suggestions={[
          { article: sot, matched: ["Sốt hoặc sờ thấy nóng"], score: 1 },
        ]}
      />,
    );
    expect(withData).toContain(">Làm ngay tại nhà</h2>");
    expect(withData).toContain(`>${fever.title}</h3>`);
    expect(withData).not.toContain("Chăm bé tại nhà");
    const bare = renderToStaticMarkup(
      <TriageResult
        result={result}
        ageDays={200}
        contacts={[]}
        onRestart={() => {}}
      />,
    );
    expect(bare).toContain(">Chăm bé tại nhà</h2>");
    expect(bare).not.toContain("Làm ngay tại nhà");
    expect(bare).not.toContain('role="tablist"');
  });
});

// Spec 2026-11-19 §6: one glass list of groups that open and close.
describe("SymptomChips", () => {
  const symptoms = TRIAGE.symptoms.filter((s) =>
    ["fever", "cough", "diaper_rash"].includes(s.code),
  );
  const chips = ({
    selected = [] as string[],
    open = [] as string[],
    feverLocked = false,
  }) =>
    renderToStaticMarkup(
      <SymptomChips
        groups={TRIAGE.groups}
        symptoms={symptoms}
        selected={new Set(selected)}
        feverLocked={feverLocked}
        openGroups={new Set(open)}
        onToggle={() => {}}
        onToggleGroup={() => {}}
      />,
    );
  // The markup of one group's header button, found by its name.
  function header(html: string, name: string): string {
    const buttons = html.match(/<button[^>]*aria-expanded.*?<\/button>/g);
    return buttons?.find((button) => button.includes(`>${name}<`)) ?? "";
  }

  it("closed groups: one glass list, a 52 px header per group and no chips", () => {
    const html = chips({});
    expect(html).toMatch(
      /^<ul class="glass overflow-hidden rounded-\[22px\]">/,
    );
    expect(html.match(/aria-expanded="false"/g)).toHaveLength(3);
    expect(html).not.toContain('aria-expanded="true"');
    expect(html).not.toContain("aria-pressed");
    expect(html).not.toContain('role="group"');
    expect(html).not.toContain("đã chọn");
    const resp = header(html, "Hô hấp");
    expect(resp).toContain("min-h-[52px]");
    expect(resp).toMatch(/text-base[^>]*>Hô hấp</);
    expect(resp).toContain('d="m6 9 6 6 6-6"');
  });

  it("a closed group with picked chips shows how many in the badge", () => {
    const html = chips({ selected: ["cough"] });
    const resp = header(html, "Hô hấp");
    expect(resp).toMatch(
      /class="[^"]*\bbg-accent-tint\b[^"]*\btext-accent-text\b[^"]*">1 đã chọn<\/span>/,
    );
    expect(resp).toMatch(/text-xs[^"]*font-bold[^>]*>1 đã chọn</);
    expect(header(html, "Da")).not.toContain("đã chọn");
    expect(html).not.toContain("aria-pressed");
  });

  it("an open group draws its chips with the classes they had", () => {
    const html = chips({ selected: ["cough"], open: ["breathing"] });
    const resp = header(html, "Hô hấp");
    expect(resp).toContain('aria-expanded="true"');
    expect(resp).toContain('d="m6 15 6-6 6 6"');
    expect(header(html, "Da")).toContain('aria-expanded="false"');
    expect(html.match(/role="group"/g)).toHaveLength(1);
    expect(html).toContain('aria-label="Hô hấp"');
    expect(html).toContain("flex flex-wrap gap-2");
    expect(html).toMatch(/aria-pressed="true"[^>]*>✓ Ho<\/button>/);
    expect(html).toMatch(/class="[^"]*\bbg-ink\b[^"]*\btext-bg\b[^"]*">✓ Ho</);
    expect(html).toContain("min-h-11");
    expect(html).not.toContain(">Sốt hoặc sờ thấy nóng</button>");
  });

  it("several groups can be open at once", () => {
    const html = chips({ open: ["fever", "breathing", "skin"] });
    expect(html.match(/aria-expanded="true"/g)).toHaveLength(3);
    expect(html.match(/role="group"/g)).toHaveLength(3);
    expect(html).toMatch(
      /aria-pressed="false"[^>]*glass[^>]*>Sốt hoặc sờ thấy nóng<\/button>/,
    );
    expect(html).not.toContain("Bật theo nhiệt độ đã nhập.");
  });

  it("a header sits in a heading and names the chips it opens", () => {
    const closed = chips({});
    expect(
      closed.match(/<h3><button type="button" aria-expanded="false"/g),
    ).toHaveLength(3);
    expect(closed).not.toContain("aria-controls");
    const open = chips({ open: ["breathing"] });
    expect(open).toContain(
      '<h3><button type="button" aria-expanded="true" aria-controls="symptom-group-breathing"',
    );
    expect(open).toContain('<div id="symptom-group-breathing"');
    expect(open.match(/aria-controls=/g)).toHaveLength(1);
  });

  it("tapping a header asks to toggle that group and nothing else", () => {
    const onToggle = vi.fn();
    const onToggleGroup = vi.fn();
    const headers = findElements(
      SymptomChips({
        groups: TRIAGE.groups,
        symptoms,
        selected: new Set(),
        feverLocked: false,
        openGroups: new Set(),
        onToggle,
        onToggleGroup,
      }),
      (el) => el.type === "button" && "aria-expanded" in el.props,
    );
    const shown = TRIAGE.groups.filter((group) =>
      symptoms.some((symptom) => symptom.group === group.code),
    );
    expect(headers).toHaveLength(shown.length);
    (headers[1].props.onClick as () => void)();
    expect(onToggleGroup).toHaveBeenCalledExactlyOnceWith(shown[1].code);
    expect(onToggle).not.toHaveBeenCalled();
  });

  it("the fever chip locked by the temperature counts, open or closed", () => {
    const closed = chips({ feverLocked: true });
    expect(header(closed, "Sốt")).toContain(">1 đã chọn</span>");
    expect(closed).not.toContain("Bật theo nhiệt độ đã nhập.");
    const open = chips({ feverLocked: true, open: ["fever"] });
    expect(open).toMatch(
      /aria-pressed="true" aria-disabled="true"[^>]*>✓ Sốt hoặc sờ thấy nóng<\/button>/,
    );
    expect(open).toContain(">Bật theo nhiệt độ đã nhập.</p>");
  });
});
