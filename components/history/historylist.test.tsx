import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { artMark, findElements } from "@/components/ui/testTree";
import type { OpenPeriodDay } from "@/lib/rules/dayPeriods";
import type { LogRow } from "@/lib/supabase/rows";
import { ICON_PATHS } from "@/lib/ui/icons";
import { HistoryList } from "./HistoryList";

const NOW = new Date("2026-11-14T05:00:00.000Z"); // 12:00 VN
const log = (
  id: string,
  type: string,
  start: string,
  end: string | null,
  details: unknown,
  note: string | null = null,
) =>
  ({
    id,
    baby_id: "b1",
    type,
    started_at: start,
    ended_at: end,
    details,
    note,
    created_by: "u1",
    created_at: start,
    updated_at: start,
  }) as LogRow;

const bottle = log(
  "b1",
  "bottle",
  "2026-11-14T04:00:00.000Z",
  "2026-11-14T04:00:00.000Z",
  { ml: 90, milk: "formula" },
  "uống hết",
);
const sleep = log(
  "s1",
  "sleep",
  "2026-11-14T02:00:00.000Z",
  "2026-11-14T03:00:00.000Z",
  {},
);
const diaper = log(
  "d1",
  "diaper",
  "2026-11-13T22:30:00.000Z",
  "2026-11-13T22:30:00.000Z",
  { wet: true, dirty: false },
);
const symptom = log(
  "y1",
  "symptom",
  "2026-11-14T05:00:00.000Z",
  "2026-11-14T05:00:00.000Z",
  { codes: ["cough"] },
);

const groups: OpenPeriodDay<LogRow>[] = [
  {
    day: "2026-11-14",
    summary: "1 cữ · 1 tã · ngủ 1g",
    symptoms: [symptom],
    periods: [
      {
        key: "afternoon",
        label: "Chiều · 12–18 giờ",
        summary: "",
        logs: [],
        kind: "empty",
        open: false,
      },
      {
        key: "morning",
        label: "Sáng · 6–12 giờ",
        summary: "1 cữ · ngủ 1g",
        logs: [bottle, sleep],
        kind: "logs",
        open: true,
      },
      {
        key: "night",
        label: "Đêm · 0–6 giờ",
        summary: "1 tã · ngủ 4g",
        logs: [diaper],
        kind: "logs",
        open: false,
      },
    ],
  },
  {
    day: "2026-11-13",
    summary: "0 cữ · 0 tã · ngủ 2g",
    symptoms: [],
    periods: [
      {
        key: "evening",
        label: "Tối · 18–24 giờ",
        summary: "ngủ 2g",
        logs: [],
        kind: "sleepOnly",
        open: false,
      },
    ],
  },
];

const render = (pending = new Set<string>()) =>
  renderToStaticMarkup(
    <HistoryList
      groups={groups}
      now={NOW}
      nameOf={() => "Ba"}
      pending={pending}
      onOpen={() => {}}
      onToggle={() => {}}
    />,
  );

describe("HistoryList", () => {
  it("groups by day with a 20/700 title and the day summary", () => {
    const html = render();
    expect(html).toContain(">Hôm nay</h2>");
    expect(html).toContain("text-xl");
    expect(html).toContain(">1 cữ · 1 tã · ngủ 1g</span>");
    expect(html).toContain("glass");
  });

  it("rows of an open period keep chip, text, note, time, who and the pending mark", () => {
    const html = render(new Set(["b1"]));
    expect(html).toContain("size-[34px]");
    expect(html).toContain("bg-cat-bottle/15 text-cat-bottle");
    // Spec 2026-12-24 R13: the art icon, 22 px in the 34 px chip.
    expect(html).toContain(artMark("sleep"));
    expect(html).toContain(artMark("bottle"));
    expect(html).toContain('width="22" height="22"');
    expect(html).not.toContain(`d="${ICON_PATHS.moon}"`);
    expect(html).toContain("Bình 90 ml sữa công thức");
    expect(html).toContain(">uống hết</span>");
    expect(html).toContain(">11:00</span>");
    expect(html).toContain(">09:00</span>");
    expect(html.match(/aria-label="Chờ đồng bộ"/g)).toHaveLength(1);
  });

  // Spec 2026-12-30 R26.
  it("A1 C10: the row of an old-style Ăn dặm meal wears the orange of Ăn dặm", () => {
    const meal = log(
      "m1",
      "solids",
      "2026-11-14T03:30:00.000Z",
      "2026-11-14T03:30:00.000Z",
      { food: "Cháo bí đỏ", amount: "some", isNew: false },
    );
    const html = renderToStaticMarkup(
      <HistoryList
        groups={[
          {
            day: "2026-11-14",
            summary: "1 cữ",
            symptoms: [],
            periods: [
              {
                key: "morning",
                label: "Sáng · 6–12 giờ",
                summary: "1 cữ",
                logs: [bottle, meal],
                kind: "logs",
                open: true,
              },
            ],
          },
        ]}
        now={NOW}
        nameOf={() => "Ba"}
        pending={new Set()}
        onOpen={() => {}}
        onToggle={() => {}}
      />,
    );
    const rows = html
      .split("<button")
      .filter((part) => part.includes("Ăn dặm · Cháo bí đỏ · vừa"));
    expect(rows).toHaveLength(1);
    expect(rows[0]).toContain("bg-cat-solids/15 text-cat-solids");
    expect(rows[0]).not.toContain("bg-cat-bottle/15");
  });

  // Spec 2026-11-27 (Nhật ký theo buổi) §4.1.
  it("symptom rows come first, read Cả ngày, and sit outside every period", () => {
    const html = render();
    expect(html).toContain(">Cả ngày</span>");
    expect(html.indexOf(">Cả ngày</span>")).toBeLessThan(
      html.indexOf(">Chiều · 12–18 giờ</span>"),
    );
  });

  // §4.1, §4.2.
  it("an open period is a header button over a nested list it controls", () => {
    const html = render();
    expect(html).toMatch(
      /<li class="[^"]*border-b border-line[^"]*"><button type="button" aria-expanded="true" aria-controls="p-2026-11-14-morning" class="[^"]*min-h-\[52px\][^"]*bg-line[^"]*"><span class="[^"]*shrink-0 whitespace-nowrap text-base font-bold text-ink[^"]*">Sáng · 6–12 giờ<\/span><span class="[^"]*text-\[13px\] text-muted tabular-nums[^"]*">1 cữ · ngủ 1g<\/span>/,
    );
    expect(html).toContain(`d="${ICON_PATHS.chevronUp}"`);
    // Night: a lighter header keeps the muted summary at 4.5:1 (§5.3).
    expect(html).toContain("in-data-[theme=night]:bg-line/70");
    expect(html).toMatch(
      /<ul id="p-2026-11-14-morning"><li class="border-t border-line">/,
    );
    expect(html.match(/<ul id=/g)).toHaveLength(1);
  });

  it("a closed period shows its summary and no rows", () => {
    const html = render();
    expect(html).toMatch(
      /<button type="button" aria-expanded="false" class="[^"]*">.*?>Đêm · 0–6 giờ<\/span><span[^>]*>1 tã · ngủ 4g<\/span>/,
    );
    expect(html).toContain(`d="${ICON_PATHS.chevronDown}"`);
    expect(html).not.toContain("Tã ướt");
    expect(html).not.toContain("p-2026-11-14-night");
  });

  // §4.3.
  it("an empty period is a faded row and a sleep-only period a plain row, neither a button", () => {
    const html = render();
    expect(html).toMatch(
      /<li class="[^"]*min-h-\[52px\][^"]*"><span class="[^"]*font-bold text-muted[^"]*">Chiều · 12–18 giờ<\/span><span class="[^"]*text-muted[^"]*">Không có bản ghi<\/span><\/li>/,
    );
    expect(html).toMatch(
      /<li class="[^"]*min-h-\[52px\][^"]*"><span class="[^"]*font-bold text-ink[^"]*">Tối · 18–24 giờ<\/span><span class="[^"]*text-muted[^"]*">ngủ 2g<\/span><\/li>/,
    );
    // The art icons carry opacity attributes; no class fades a row.
    expect(html).not.toMatch(/class="[^"]*opacity/);
  });

  // §4.2.
  it("a closed period with a pending row shows the mark on its header; an open one does not", () => {
    const closed = render(new Set(["d1"]));
    expect(closed).toMatch(
      />1 tã · ngủ 4g<\/span><span role="img" aria-label="Chờ đồng bộ"/,
    );
    const open = render(new Set(["s1"]));
    expect(open).not.toMatch(/ngủ 1g<\/span><span role="img"/);
    expect(open.match(/aria-label="Chờ đồng bộ"/g)).toHaveLength(1);
  });

  it("a header hands its period on to be flipped; a row opens its log", () => {
    const onOpen = vi.fn();
    const onToggle = vi.fn();
    const buttons = findElements(
      HistoryList({
        groups,
        now: NOW,
        nameOf: () => "Ba",
        pending: new Set(),
        onOpen,
        onToggle,
      }),
      (el) => el.type === "button",
    );
    // Cả ngày, Sáng header, two rows of Sáng, Đêm header.
    expect(buttons).toHaveLength(5);
    (buttons[1].props.onClick as () => void)();
    expect(onToggle).toHaveBeenCalledWith("2026-11-14", "morning", false);
    (buttons[4].props.onClick as () => void)();
    expect(onToggle).toHaveBeenLastCalledWith("2026-11-14", "night", true);
    (buttons[3].props.onClick as () => void)();
    expect(onOpen).toHaveBeenCalledWith(sleep);
    (buttons[0].props.onClick as () => void)();
    expect(onOpen).toHaveBeenLastCalledWith(symptom);
  });
});

// Spec 2026-12-30 R42 (T15, T25): where the phase of Ăn dặm is open, a meal
// with foods has one more line between its text and its note.
describe("HistoryList and the second line of a meal with foods", () => {
  const LATER = new Date("2026-12-30T05:00:00.000Z");
  // A log at 09:00 in Vietnam on that day of December 2026.
  const on = (
    id: string,
    day: number,
    type: string,
    details: unknown,
    note: string | null = null,
  ) => {
    const at = `2026-12-${day}T02:00:00.000Z`;
    return log(id, type, at, at, details, note);
  };
  const meal = (
    id: string,
    day: number,
    items: unknown[],
    note: string | null = null,
  ) => on(id, day, "solids", { items, amount: "some" }, note);
  const ids = (...list: string[]) => list.map((id) => ({ id }));
  const dayOf = (day: number, logs: LogRow[]): OpenPeriodDay<LogRow> => ({
    day: `2026-12-${day}`,
    summary: "",
    symptoms: [],
    periods: [
      {
        key: "morning",
        label: "Sáng · 6–12 giờ",
        summary: "",
        logs,
        kind: "logs",
        open: true,
      },
    ],
  });
  const draw = (
    days: OpenPeriodDay<LogRow>[],
    phase: { weaningOpen?: boolean; learningFrom?: string | null },
  ) =>
    renderToStaticMarkup(
      <HistoryList
        groups={days}
        now={LATER}
        nameOf={() => "Ba"}
        pending={new Set()}
        onOpen={() => {}}
        onToggle={() => {}}
        {...phase}
      />,
    );
  // The buttons of the rows whose text has `text`.
  const rowsWith = (html: string, text: string) =>
    html.split("<button").filter((part) => part.includes(text));
  // Each mark is found after the one before it.
  const expectOrder = (html: string, marks: string[]) => {
    let from = 0;
    for (const mark of marks) {
      const at = html.indexOf(mark, from);
      expect(at, mark).toBeGreaterThan(-1);
      from = at + mark.length;
    }
  };
  const SECOND = '<span class="text-[13px] leading-[18px]">';
  const FULL_NEW = meal(
    "m1",
    29,
    [
      { id: "chao" },
      { id: "thit_lon" },
      { id: "bi_do", fresh: true },
      { id: "dau_an" },
    ],
    "ăn ngon",
  );
  const HALF_NEW = meal("m2", 29, [{ id: "chao" }, { id: "ngo", fresh: true }]);

  it("B4a G4: where the phase is not open a meal with foods has its text and its note, and no line between", () => {
    const html = draw([dayOf(29, [FULL_NEW])], {});
    const [row] = rowsWith(
      html,
      "Ăn dặm · cháo, thịt lợn, bí đỏ, dầu ăn · vừa",
    );
    expect(row).toContain(">ăn ngon</span>");
    expect(html).not.toContain("Đủ 4 nhóm");
    expect(html).not.toContain("là món mới");
  });

  it("B4a C18: a full bowl reads Đủ 4 nhóm in green with a tick, then the new food in grey, above the note", () => {
    const html = draw([dayOf(29, [FULL_NEW])], {
      weaningOpen: true,
      learningFrom: "2026-12-01",
    });
    const [row] = rowsWith(
      html,
      "Ăn dặm · cháo, thịt lợn, bí đỏ, dầu ăn · vừa",
    );
    expectOrder(row, [
      "Ăn dặm · cháo, thịt lợn, bí đỏ, dầu ăn · vừa",
      SECOND,
      'text-good"><svg width="14" height="14"',
      'stroke-width="3"',
      `<path d="${ICON_PATHS.check}">`,
      "</svg>Đủ 4 nhóm</span>",
      'text-muted"> · bí đỏ là món mới</span></span>',
      ">ăn ngon</span>",
    ]);
    expect(row).toMatch(/class="[^"]*\bfont-medium\b[^"]*\btext-good\b[^"]*">/);
    // The row is a button: the new line holds inline elements only.
    expect(row).not.toMatch(/<(div|p|ul|li)\b/);
    expect(html.split(SECOND)).toHaveLength(2);
  });

  it("B4a C19: a bowl that lacks groups names them in amber, with no tick", () => {
    const html = draw([dayOf(29, [HALF_NEW])], {
      weaningOpen: true,
      learningFrom: "2026-12-01",
    });
    const [row] = rowsWith(html, "Ăn dặm · cháo, ngô · vừa");
    expectOrder(row, [
      "Ăn dặm · cháo, ngô · vừa",
      SECOND,
      'text-warn">Thiếu đạm, rau quả và chất béo</span>',
      'text-muted"> · ngô là món mới</span></span>',
    ]);
    expect(row).toMatch(/class="[^"]*\bfont-medium\b[^"]*\btext-warn\b[^"]*">/);
    expect(row).not.toContain(ICON_PATHS.check);
    expect(row).not.toContain("text-good");
  });

  it("B4a C20: on a learning day, and while the first day is not known, only the new food is left, with a capital", () => {
    for (const learningFrom of ["2026-12-20", null]) {
      const html = draw([dayOf(29, [HALF_NEW])], {
        weaningOpen: true,
        learningFrom,
      });
      const [row] = rowsWith(html, "Ăn dặm · cháo, ngô · vừa");
      expect(row, String(learningFrom)).toContain(
        `${SECOND}<span class="text-muted">Ngô là món mới</span></span>`,
      );
      expect(html, String(learningFrom)).not.toContain("Thiếu");
    }
  });

  it("B4a C21: a meal with nothing to say, a meal typed by hand, a meal that cannot be read and another type have no such line", () => {
    const html = draw(
      [
        dayOf(29, [
          meal("m1", 29, ids("chao", "thit_lon", "bi_do", "dau_an")),
          meal("m3", 29, ids("chao")),
          on("m4", 29, "solids", {
            food: "Cháo bí đỏ",
            amount: "some",
            isNew: false,
          }),
          on("m5", 29, "solids", {
            items: [{ id: "chao", grams: 20 }],
            amount: "some",
          }),
          on("f1", 29, "bottle", { ml: 90, milk: "formula" }),
        ]),
      ],
      { weaningOpen: true, learningFrom: "2026-12-20" },
    );
    // The five rows are there, and the control row alone has the line.
    for (const text of [
      "Ăn dặm · cháo, thịt lợn, bí đỏ, dầu ăn · vừa",
      "Ăn dặm · cháo · vừa",
      "Ăn dặm · Cháo bí đỏ · vừa",
      "Bản ghi không hợp lệ",
      "Bình 90 ml sữa công thức",
    ])
      expect(rowsWith(html, text), text).toHaveLength(1);
    expect(html.match(/Đủ 4 nhóm/g)).toHaveLength(1);
    expect(
      rowsWith(html, "Ăn dặm · cháo, thịt lợn, bí đỏ, dầu ăn · vừa")[0],
    ).toContain("Đủ 4 nhóm");
    expect(html.split(SECOND)).toHaveLength(2);
    expect(html).not.toContain("Thiếu");
    expect(html).not.toContain("là món mới");
  });

  it("B4a C22: a food marked new in two meals is named in both", () => {
    const html = draw(
      [
        dayOf(29, [meal("m7", 29, [{ id: "ngo", fresh: true }])]),
        dayOf(28, [meal("m6", 28, [{ id: "ngo", fresh: true }])]),
      ],
      { weaningOpen: true, learningFrom: "2026-12-01" },
    );
    expect(html.match(/ngô là món mới/g)).toHaveLength(2);
    for (const row of rowsWith(html, "Ăn dặm · ngô · vừa"))
      expect(row).toContain("ngô là món mới");
  });

  it("B4a C27: each meal is judged by its own day: the 14th day is a learning day, the 15th is not", () => {
    const html = draw(
      [
        dayOf(30, [meal("m9", 30, ids("chao"))]),
        dayOf(29, [meal("m8", 29, ids("chao"))]),
      ],
      { weaningOpen: true, learningFrom: "2026-12-16" },
    );
    const [day30, day29] = html.split("<section").slice(1);
    expect(day30).toContain("Ăn dặm · cháo · vừa");
    expect(day30).toContain(
      `${SECOND}<span class="font-medium text-warn">Thiếu đạm, rau quả và chất béo</span></span>`,
    );
    expect(day29).toContain("Ăn dặm · cháo · vừa");
    expect(day29).not.toContain(SECOND);
    expect(day29).not.toContain("Thiếu");
  });

  // The markup of the line, word for word: the page Ăn dặm draws the same one.
  it("C1/G1: the second line of a full bowl with a new food is drawn exactly like this", () => {
    const html = draw([dayOf(29, [FULL_NEW])], {
      weaningOpen: true,
      learningFrom: "2026-12-01",
    });
    const [row] = rowsWith(
      html,
      "Ăn dặm · cháo, thịt lợn, bí đỏ, dầu ăn · vừa",
    );
    expect(row).toContain(
      '<span class="text-[13px] leading-[18px]"><span class="font-medium text-good"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="mr-1 inline-block"><path d="M20 6 9 17l-5-5"></path></svg>Đủ 4 nhóm</span><span class="text-muted"> · bí đỏ là món mới</span></span>',
    );
  });
});
