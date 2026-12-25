import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { TabBarView } from "@/components/nav/TabBar";
import { Icon } from "@/components/ui/Icon";
import { findElements, hostElements } from "@/components/ui/testTree";
import { TRIAGE } from "@/lib/content/triage";
import { FEVER_UNMEASURED, type StepTile } from "@/lib/rules/triageSteps";
import { ICON_PATHS } from "@/lib/ui/icons";
import { RedCallBar, StepBar } from "./StepBar";
import { StepChips } from "./StepChips";
import { StepQuestions } from "./StepQuestions";
import { StepTiles } from "./StepTiles";
import { TemperatureCard } from "./TemperatureCard";

const classes = (html: string | undefined, pattern: RegExp) =>
  (pattern.exec(html ?? "")?.[1] ?? "").split(" ");
// Every <button …>…</button> of the markup, whole.
const buttons = (html: string) => html.match(/<button.*?<\/button>/g) ?? [];
const CHECK = `d="${ICON_PATHS.check}"`;

// Spec 2026-12-24 (lần 2) R48, R49 (T15).
describe("StepTiles", () => {
  const TILES: StepTile[] = [
    { code: "fever", name: "Sốt", label: "Sốt", state: "none", count: 0 },
    {
      code: "breathing",
      name: "Hô hấp",
      label: "Hô hấp",
      state: "current",
      count: 3,
    },
    {
      code: "behaviour",
      name: "Hành vi, ăn bú",
      label: "Hành vi",
      state: "some",
      count: 2,
    },
    { code: "other", name: "Khác", label: "Khác", state: "unasked", count: 0 },
  ];
  const html = renderToStaticMarkup(
    <StepTiles tiles={TILES} onOpen={() => {}} />,
  );
  const [none, current, some, unasked] = buttons(html);

  it("a grid of three columns, 8 px apart, of buttons 44 px high on one line", () => {
    expect(html).toMatch(/^<div class="grid grid-cols-3 gap-2">/);
    expect(buttons(html)).toHaveLength(4);
    for (const tile of buttons(html)) {
      const names = classes(tile, /class="([^"]*)"/);
      for (const name of ["h-11", "rounded-full", "whitespace-nowrap"])
        expect(names).toContain(name);
      expect(names).toEqual(
        expect.arrayContaining(["text-sm", "font-semibold"]),
      );
    }
  });

  it("the open step: the accent colour, aria-current, its short name alone", () => {
    expect(current).toContain('aria-current="step"');
    expect(current).toContain("bg-accent text-on-accent");
    expect(current).toMatch(/>Hô hấp<\/button>$/);
    expect(current).not.toContain("aria-label");
    expect(html.match(/aria-current=/g)).toHaveLength(1);
  });

  it("answered with nothing: green, a check, and said in words", () => {
    expect(none).toContain('aria-label="Sốt: không có dấu hiệu"');
    expect(none).toContain("bg-good-soft text-good-ink");
    expect(none).toContain(CHECK);
    expect(none).toMatch(/<\/svg>Sốt<\/button>$/);
    expect(html.match(new RegExp(CHECK, "g"))).toHaveLength(1);
  });

  it("with signs: the accent tint over an opaque surface, the short name and the number", () => {
    expect(some).toContain('aria-label="Hành vi, ăn bú: 2 dấu hiệu"');
    for (const name of [
      "bg-glass-solid",
      "bg-linear-to-b",
      "from-accent-tint",
      "to-accent-tint",
      "text-accent-text",
    ])
      expect(classes(some, /class="([^"]*)"/)).toContain(name);
    expect(some).toMatch(/>Hành vi · 2<\/button>$/);
  });

  it("not asked yet: glass and ink, its short name alone", () => {
    expect(unasked).toContain("glass text-ink");
    expect(unasked).toMatch(/>Khác<\/button>$/);
    expect(unasked).not.toContain("aria-label");
    expect(unasked).not.toContain("aria-current");
  });

  it("a press on a tile asks to open its step", () => {
    const onOpen = vi.fn();
    const tiles = hostElements(StepTiles({ tiles: TILES, onOpen }), "button");
    expect(tiles).toHaveLength(4);
    for (const tile of tiles) expect(tile.props.type).toBe("button");
    (tiles[2].props.onClick as () => void)();
    expect(onOpen).toHaveBeenCalledExactlyOnceWith("behaviour");
  });
});

// Spec 2026-12-24 (lần 2) R51 (T15).
describe("StepChips", () => {
  const pick = (...codes: string[]) =>
    TRIAGE.symptoms.filter((symptom) => codes.includes(symptom.code));
  const chips = ({
    codes = ["runny_nose", "cough"],
    selected = [] as string[],
    feverLocked = false,
  }) =>
    renderToStaticMarkup(
      <StepChips
        name="Hô hấp"
        chips={pick(...codes)}
        selected={new Set(selected)}
        feverLocked={feverLocked}
        onToggle={() => {}}
      />,
    );

  it("a step without chips draws no row", () => {
    expect(chips({ codes: [] })).toBe("");
  });

  it("one wrapping row of 44 px chips, named after the group", () => {
    const html = chips({});
    expect(html).toContain(
      '<div role="group" aria-label="Hô hấp" class="flex flex-wrap gap-2">',
    );
    expect(buttons(html)).toHaveLength(2);
    for (const chip of buttons(html)) expect(chip).toContain("min-h-11");
    expect(html).not.toContain("aria-expanded");
  });

  it("a picked chip is filled and says so; the others are glass", () => {
    const [nose, cough] = buttons(chips({ selected: ["cough"] }));
    expect(cough).toMatch(/aria-pressed="true"[^>]*>✓ Ho<\/button>/);
    expect(cough).toContain("bg-ink text-bg font-semibold");
    expect(nose).toMatch(
      /aria-pressed="false"[^>]*>Sổ mũi, nghẹt mũi, hắt hơi<\/button>/,
    );
    expect(nose).toContain("glass font-medium text-ink");
  });

  it("from 38°C the fever chip is on, locked, and says why", () => {
    const html = chips({ codes: ["fever"], feverLocked: true });
    expect(html).toMatch(
      /aria-pressed="true" aria-disabled="true"[^>]*>✓ Sốt hoặc sờ thấy nóng<\/button>/,
    );
    expect(html).toContain(">Bật theo nhiệt độ đã nhập.</p>");
    // The lock is the fever chip's alone.
    const other = chips({ feverLocked: true });
    expect(other).not.toContain("aria-disabled");
    expect(other).not.toContain("Bật theo nhiệt độ đã nhập.");
    expect(chips({ codes: ["fever"] })).not.toContain(
      "Bật theo nhiệt độ đã nhập.",
    );
  });

  it("a press toggles a chip, but not the locked fever chip", () => {
    const onToggle = vi.fn();
    const [fever, cough] = findElements(
      StepChips({
        name: "x",
        chips: pick("fever", "cough"),
        selected: new Set(),
        feverLocked: true,
        onToggle,
      }),
      (el) => el.type === "button",
    );
    (fever.props.onClick as () => void)();
    expect(onToggle).not.toHaveBeenCalled();
    (cough.props.onClick as () => void)();
    expect(onToggle).toHaveBeenCalledExactlyOnceWith("cough");
  });
});

// Spec 2026-12-24 (lần 2) R50, R52 (T15).
describe("TemperatureCard", () => {
  const card = (props: Partial<Parameters<typeof TemperatureCard>[0]> = {}) =>
    renderToStaticMarkup(
      <TemperatureCard
        value=""
        onChange={() => {}}
        fromDiary={false}
        error={false}
        unmeasured={false}
        {...props}
      />,
    );

  it("a glass card: the label and the field on one row, and nothing else", () => {
    const html = card();
    expect(html).toMatch(/^<section class="glass rounded-\[28px\] [^"]*">/);
    expect(html).toMatch(
      /<label class="flex items-center justify-between gap-3"><span [^>]*>Nhiệt độ vừa đo \(°C\)<\/span><input [^>]*\/><\/label><\/section>$/,
    );
    expect(html).toContain('placeholder="Chưa đo"');
    expect(html).toContain('inputMode="decimal"');
    expect(html).toContain('value=""');
    // The placeholder is read at the contrast of other small text.
    expect(classes(html, /<input [^>]*class="([^"]*)"/)).toEqual(
      expect.arrayContaining([
        "min-h-11",
        "text-base",
        "placeholder:text-muted",
      ]),
    );
    expect(html).not.toContain("<p");
    expect(html).not.toContain("Tuổi của bé");
  });

  it("shows what it is given, and hands on what is typed", () => {
    expect(card({ value: "38,5" })).toContain('value="38,5"');
    const onChange = vi.fn();
    const [input] = hostElements(
      TemperatureCard({
        value: "",
        onChange,
        fromDiary: false,
        error: false,
        unmeasured: false,
      }).props.children,
      "input",
    );
    (input.props.onChange as (event: unknown) => void)({
      target: { value: "37,2" },
    });
    expect(onChange).toHaveBeenCalledExactlyOnceWith("37,2");
  });

  it("the diary line, the error, the chips, then the reminder to measure", () => {
    const html = card({
      fromDiary: true,
      error: true,
      unmeasured: true,
      children: <b>chips</b>,
    });
    const order = [
      "</label>",
      ">Lấy từ nhật ký trong 6 giờ qua.</p>",
      '<p role="alert" class="text-[15px] text-danger">Nhiệt độ từ 30 đến 43°C, ví dụ 38,5.</p>',
      "<b>chips</b>",
      `>${FEVER_UNMEASURED}</p>`,
    ].map((part) => html.indexOf(part));
    expect(order).not.toContain(-1);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(
      classes(html, /<p class="([^"]*)">Bé đang sốt mà chưa có số đo\./),
    ).toEqual(expect.arrayContaining(["bg-warn-soft", "text-warn-ink"]));
  });

  it("each of the three lines only when asked for", () => {
    expect(card({ fromDiary: true }).match(/<p/g)).toHaveLength(1);
    expect(card({ error: true }).match(/<p/g)).toHaveLength(1);
    expect(card({ unmeasured: true }).match(/<p/g)).toHaveLength(1);
    expect(card({ fromDiary: true })).not.toContain('role="alert"');
  });
});

// Spec 2026-12-24 (lần 2) R53 (T15).
describe("StepQuestions", () => {
  const pick = (...codes: string[]) =>
    TRIAGE.questions.filter((question) => codes.includes(question.code));
  const QUESTIONS = pick(
    "fast_breathing",
    "grunting_pauses",
    "few_wet_diapers",
  );
  const list = (props: Partial<Parameters<typeof StepQuestions>[0]> = {}) =>
    renderToStaticMarkup(
      <StepQuestions
        questions={QUESTIONS}
        checked={new Set()}
        ageDays={100}
        onToggle={() => {}}
        {...props}
      />,
    );

  it("a step without signs draws no list", () => {
    expect(list({ questions: [] })).toBe("");
  });

  it("one glass list; each sign is a button as wide as the list, at least 56 px high", () => {
    const html = list();
    expect(html).toMatch(
      /^<ul class="glass overflow-hidden rounded-\[28px\]">/,
    );
    expect(html.match(/<li /g)).toHaveLength(3);
    expect(buttons(html)).toHaveLength(3);
    for (const row of buttons(html)) {
      expect(row).toMatch(/^<button type="button" aria-pressed="false"/);
      const names = classes(row, /class="([^"]*)"/);
      for (const name of ["min-h-14", "w-full", "text-left"])
        expect(names).toContain(name);
    }
    expect(html).not.toContain('role="switch"');
    // The age fills in the breathing rate.
    expect(html).toContain("Bé thở từ 50 lần/phút trở lên");
    expect(list({ ageDays: 30 })).toContain("Bé thở từ 60 lần/phút trở lên");
  });

  it("a picked sign: aria-pressed, the tinted row and a check in the 26 px mark", () => {
    const [fast, grunting] = buttons(
      list({ checked: new Set(["grunting_pauses"]) }),
    );
    expect(grunting).toContain('aria-pressed="true"');
    expect(classes(grunting, /class="([^"]*)"/)).toContain("bg-accent-tint");
    expect(grunting).toMatch(
      /<span class="[^"]*\bsize-\[26px\][^"]*\brounded-full\b[^"]*\bborder-accent bg-accent text-on-accent">/,
    );
    expect(grunting).toContain(CHECK);
    expect(fast).toContain('aria-pressed="false"');
    expect(classes(fast, /class="([^"]*)"/)).not.toContain("bg-accent-tint");
    expect(fast).toMatch(
      /<span class="[^"]*\bsize-\[26px\][^"]*\bborder-muted">/,
    );
    expect(fast).not.toContain(CHECK);
  });

  it("a note is a second line under its sign; in ink once the row is tinted", () => {
    const notes = { few_wet_diapers: "Nhật ký ghi 3 tã ướt trong 24 giờ qua." };
    const off = list({ notes });
    expect(off).toContain(
      '<span class="text-[13px] text-muted">Nhật ký ghi 3 tã ướt trong 24 giờ qua.</span>',
    );
    expect(off.match(/Nhật ký ghi/g)).toHaveLength(1);
    expect(buttons(off)[2]).toContain("Nhật ký ghi 3 tã ướt");
    const on = list({ notes, checked: new Set(["few_wet_diapers"]) });
    expect(on).toContain(
      '<span class="text-[13px] text-ink">Nhật ký ghi 3 tã ướt trong 24 giờ qua.</span>',
    );
    expect(list()).not.toContain("Nhật ký");
  });

  it("a press toggles the sign", () => {
    const onToggle = vi.fn();
    const rows = hostElements(
      StepQuestions({
        questions: QUESTIONS,
        checked: new Set(),
        ageDays: 100,
        onToggle,
      }),
      "button",
    );
    (rows[1].props.onClick as () => void)();
    expect(onToggle).toHaveBeenCalledExactlyOnceWith("grunting_pauses");
  });
});

// Spec 2026-12-24 (lần 2) R56, R57 (T15).
describe("StepBar", () => {
  const SKIP = { label: "Xem kết quả luôn · đã chọn 2", locked: false };
  const bar = (props: Partial<Parameters<typeof StepBar>[0]> = {}) =>
    renderToStaticMarkup(
      <StepBar
        main="Tiếp: Hô hấp"
        skip={SKIP}
        onMain={() => {}}
        onSkip={() => {}}
        {...props}
      />,
    );
  const outer = (html: string) => classes(html, /^<div class="([^"]*)"/);

  it("sits where the tab bar sits, a glass-strong bar", () => {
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
    for (const html of [bar(), bar({ skip: null })])
      for (const name of [...place, "glass-strong", "p-2", "gap-2.5"])
        expect(outer(html)).toContain(name);
  });

  it("a round 50 px 115 link, then the main button with an arrow", () => {
    const html = bar();
    expect(html).toMatch(
      /<a href="tel:115" aria-label="Gọi cấp cứu 115" class="[^"]*\bsize-\[50px\][^"]*\brounded-full\b[^"]*\bbg-danger-solid text-on-danger\b[^"]*">/,
    );
    expect(html.match(/href="tel:115"/g)).toHaveLength(1);
    expect(html).toContain(`d="${ICON_PATHS.phone}"`);
    expect(html.indexOf('href="tel:115"')).toBeLessThan(
      html.indexOf("<button"),
    );
    const [main] = buttons(html);
    for (const name of ["h-[50px]", "flex-1", "bg-accent", "text-on-accent"])
      expect(classes(main, /class="([^"]*)"/)).toContain(name);
    expect(main).toMatch(
      new RegExp(`>Tiếp: Hô hấp<svg[^>]*><path d="${ICON_PATHS.chevronRight}"`),
    );
  });

  it("two rows with the text button, 44 px high, across the bar", () => {
    const html = bar();
    expect(outer(html)).toEqual(
      expect.arrayContaining(["flex-wrap", "rounded-[28px]"]),
    );
    const [, skip, ...rest] = buttons(html);
    expect(rest).toEqual([]);
    expect(skip).toMatch(/>Xem kết quả luôn · đã chọn 2<\/button>$/);
    for (const name of [
      "basis-full",
      "min-h-11",
      "text-[15px]",
      "font-semibold",
      "text-accent-text",
    ])
      expect(classes(skip, /class="([^"]*)"/)).toContain(name);
    expect(html).not.toContain("aria-disabled");
    expect(html).not.toContain("opacity-50");
  });

  it("the last step: one round row, the main button alone and no arrow", () => {
    const html = bar({ main: "Không có, xem kết quả", skip: null });
    expect(outer(html)).toContain("rounded-full");
    expect(outer(html)).not.toContain("flex-wrap");
    expect(buttons(html)).toHaveLength(1);
    expect(html).toContain(">Không có, xem kết quả</button>");
    expect(html).not.toContain(ICON_PATHS.chevronRight);
  });

  it("the presses reach the two handlers", () => {
    const onMain = vi.fn();
    const onSkip = vi.fn();
    const [main, skip] = hostElements(
      StepBar({ main: "Tiếp: Da", skip: SKIP, onMain, onSkip }),
      "button",
    );
    (main.props.onClick as () => void)();
    expect(onMain).toHaveBeenCalledOnce();
    expect(onSkip).not.toHaveBeenCalled();
    (skip.props.onClick as () => void)();
    expect(onSkip).toHaveBeenCalledOnce();
    expect(onMain).toHaveBeenCalledOnce();
  });

  it("locked, the text button says so, is half faded and answers no press", () => {
    const onSkip = vi.fn();
    const locked = { label: "Xem kết quả luôn", locked: true };
    const [main, skip] = hostElements(
      StepBar({ main: "x", skip: locked, onMain: () => {}, onSkip }),
      "button",
    );
    expect(skip.props["aria-disabled"]).toBe("true");
    expect(skip.props.onClick).toBeUndefined();
    expect(String(skip.props.className).split(" ")).toContain("opacity-50");
    expect(skip.props.children).toBe("Xem kết quả luôn");
    // The main button is never locked.
    expect(main.props["aria-disabled"]).toBeUndefined();
    expect(String(main.props.className).split(" ")).not.toContain("opacity-50");
    expect(onSkip).not.toHaveBeenCalled();
  });
});

// Spec 2026-12-24 (lần 2) R61 (T16).
describe("RedCallBar", () => {
  it("the bar in the tab bar's place, with one red 115 link across it", () => {
    const html = renderToStaticMarkup(<RedCallBar />);
    const step = renderToStaticMarkup(
      <StepBar main="x" skip={null} onMain={() => {}} onSkip={() => {}} />,
    );
    const place = (markup: string) =>
      classes(markup, /^<div class="([^"]*)"/).filter((name) =>
        /^(glass-strong|fixed|inset-|bottom-|z-|mx-auto|max-w-|rounded-|print:)/.test(
          name,
        ),
      );
    expect(place(html)).toEqual(place(step));
    expect(place(html)).toContain("rounded-full");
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
