import { renderToStaticMarkup } from "react-dom/server";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { Baby, VaccineDoseRow } from "@/lib/supabase/rows";
import type { DoseGrid } from "./DoseGrid";
import { VaccineScreen } from "./VaccineScreen";

type GridProps = Parameters<typeof DoseGrid>[0];

const state = vi.hoisted(() => ({
  doses: {} as Record<string, unknown>,
  grid: null as GridProps | null,
}));
// Four doses: one at birth, two at two months (one of them in a group), one late.
const content = vi.hoisted(() => {
  const base = {
    protects: ["X"],
    source: "https://example.org",
    reviewedAt: "2026-11-14",
  };
  return {
    title: "Lịch tiêm",
    disclaimer: "Lịch tham khảo.",
    reviewedAt: "2026-11-14",
    groups: [
      {
        code: "dtp_combo",
        name: "Bạch hầu, ho gà, uốn ván",
        series: [
          { code: "6in1", name: "6 trong 1", program: "dich_vu" },
          { code: "tcmr_5in1", name: "5 trong 1", program: "tcmr" },
        ],
      },
    ],
    doses: [
      {
        ...base,
        code: "bcg",
        doseNo: 1,
        name: "Lao (BCG)",
        program: "tcmr",
        recommendedAgeDays: 0,
        minAgeDays: 0,
      },
      {
        ...base,
        code: "hexa",
        doseNo: 1,
        name: "6 trong 1 mũi 1",
        program: "dich_vu",
        group: "dtp_combo",
        series: "6in1",
        recommendedAgeDays: 60,
        minAgeDays: 42,
      },
      {
        ...base,
        code: "pcv",
        doseNo: 1,
        name: "Phế cầu mũi 1",
        program: "dich_vu",
        recommendedAgeDays: 60,
        minAgeDays: 42,
      },
      {
        ...base,
        code: "mmr",
        doseNo: 1,
        name: "Sởi mũi 1",
        program: "tcmr",
        recommendedAgeDays: 270,
        minAgeDays: 270,
      },
    ],
  };
});

vi.mock("@/lib/content/vaccines", () => ({ VACCINES: content }));
vi.mock("@/lib/data/vaccines", () => {
  const idle = {
    isPending: false,
    isError: false,
    error: null,
    mutate: () => {},
  };
  return {
    useVaccineDoses: () => state.doses,
    useUpdateChoices: () => idle,
    useVaccineSetup: () => idle,
    useDoseActions: () => ({ save: idle, clear: idle }),
  };
});
vi.mock("@/lib/hooks/useOutboxEntries", () => ({ useOutboxEntries: () => [] }));
// The real table, with its props kept for the tests below.
vi.mock("./DoseGrid", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./DoseGrid")>();
  return {
    DoseGrid: (props: GridProps) => {
      state.grid = props;
      return actual.DoseGrid(props);
    },
  };
});

const CHOSEN = { dtp_combo: "6in1" };
// Spec 2026-12-24 R90: the summary card that took the place of NextDoseCard.
const CARD =
  /<div class="flex flex-col gap-3\.5 rounded-\[28px\] border p-4 text-ink /;
// The card alone: from its opening tag to the end of its progress bar.
function cardOf(html: string) {
  const start = html.search(CARD);
  const bar = html.indexOf('role="img"', start);
  return html.slice(start, html.indexOf("</div></div></div>", bar));
}

const done = (code: string): VaccineDoseRow =>
  ({
    id: `row-${code}`,
    baby_id: "b1",
    vaccine_code: code,
    dose_no: 1,
    status: "done",
    given_on: "2026-11-15",
    due_on_override: null,
    place: null,
    note: null,
    created_by: "u1",
    created_at: "2026-11-15T00:00:00.000Z",
    updated_at: "2026-11-15T00:00:00.000Z",
  }) as VaccineDoseRow;

function render(
  rows: VaccineDoseRow[] | undefined,
  choices: Record<string, string> = CHOSEN,
  isOwner = true,
) {
  state.doses = {
    data: rows,
    isPending: rows === undefined,
    isError: false,
    error: null,
    fetchStatus: rows === undefined ? "fetching" : "idle",
    refetch: () => {},
  };
  const baby = {
    id: "b1",
    family_id: "f1",
    name: "Bun",
    dob: "2026-09-14",
    vaccine_choices: choices,
  } as Baby;
  return renderToStaticMarkup(
    <VaccineScreen baby={baby} userId="u1" isOwner={isOwner} />,
  );
}

beforeAll(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-11-20T05:00:00Z")); // 12:00 giờ VN
});
afterAll(() => vi.useRealTimers());

// Spec 2026-11-19 §7 and 2026-12-24 R90, R91.
describe("VaccineScreen: the summary card", () => {
  it("sits right under the page header, above the source row, for the first open dose", () => {
    const html = render([]);
    expect(html).toMatch(CARD);
    expect(cardOf(html)).toContain("text-ink border-warn bg-bg");
    expect(html).toContain(">Quá hạn 67 ngày</span>");
    expect(cardOf(html)).toContain('aria-label="Đã tiêm 0 trên 4 mũi"');
    expect(html).toContain(
      ">Hẹn Thứ Hai, 14/09/2026 · Tiêm chủng mở rộng</span>",
    );
    const header = html.indexOf("</header>");
    const card = html.search(CARD);
    expect(card).toBeGreaterThan(header);
    expect(html.slice(header, card)).toBe("</header>");
    expect(html.indexOf("Nguồn lịch tiêm")).toBeGreaterThan(card);
    expect(html.slice(card, html.indexOf("Nguồn lịch tiêm"))).toContain(
      ">Lao (BCG)</span>",
    );
  });

  it("moves on once a dose is marked: the next one by due date and code", () => {
    const html = cardOf(render([done("bcg")]));
    expect(html).toContain(">Quá hạn 6 ngày</span>");
    expect(html).toContain(">6 trong 1 mũi 1</span>");
    expect(html).toContain(">Hẹn Thứ Bảy, 14/11/2026 · Dịch vụ</span>");
    expect(html).toContain('aria-label="Đã tiêm 1 trên 4 mũi"');
  });

  it("passes over the doses of a group with no series chosen", () => {
    const html = cardOf(render([done("bcg")], {}, false));
    expect(html).toContain(">Phế cầu mũi 1</span>");
    // Spec R109: the group's dose is not counted either.
    expect(html).toContain('aria-label="Đã tiêm 1 trên 3 mũi"');
  });

  it("a dose that is not overdue: no warn border", () => {
    const html = cardOf(render([done("bcg"), done("hexa"), done("pcv")]));
    expect(html).toContain(">Mũi tiếp theo</span>");
    expect(html).toContain(">Sởi mũi 1</span>");
    expect(html).toContain("text-ink border-edge bg-bg");
    expect(html).not.toContain("border-warn");
    expect(html).toContain('aria-label="Đã tiêm 3 trên 4 mũi"');
  });

  it("during setup it has no dose to do first, only the progress", () => {
    const html = render([], {});
    expect(html).toContain(">Thiết lập lịch tiêm</h2>");
    expect(html).toMatch(CARD);
    expect(cardOf(html)).not.toContain("<button");
    expect(cardOf(html)).toContain('aria-label="Đã tiêm 0 trên 3 mũi"');
    expect(html).not.toContain("Quá hạn 67 ngày");
    expect(html).not.toContain("Đã tiêm đủ");
  });

  it("when no dose is left to do it says every dose is given", () => {
    const html = render(["bcg", "hexa", "pcv", "mmr"].map(done));
    expect(
      html.match(/aria-label="[^"]*: Đã tiêm 15\/11\/2026"/g),
    ).toHaveLength(4);
    expect(cardOf(html)).not.toContain("<button");
    expect(cardOf(html)).toContain(">Đã tiêm đủ các mũi trong lịch</p>");
    expect(cardOf(html)).toContain('aria-label="Đã tiêm 4 trên 4 mũi"');
  });

  // The group's dose is not counted (R109), so a full bar is reached while
  // a series is still to be chosen: the card must not call that complete.
  it("every counted dose given but a group has no series chosen: no complete line", () => {
    const html = render(["bcg", "pcv", "mmr"].map(done), {}, false);
    expect(html).toContain("Còn 1 nhóm chưa chọn loại vaccine");
    expect(cardOf(html)).toContain('aria-label="Đã tiêm 3 trên 3 mũi"');
    expect(cardOf(html)).not.toContain("Đã tiêm đủ");
    expect(cardOf(html)).not.toContain("<button");
  });

  it("the same during setup: only the progress", () => {
    const html = render(["bcg", "pcv", "mmr"].map(done), {});
    expect(html).toContain(">Thiết lập lịch tiêm</h2>");
    expect(cardOf(html)).toContain('aria-label="Đã tiêm 3 trên 3 mũi"');
    expect(html).not.toContain("Đã tiêm đủ");
  });

  it("is hidden while the doses load", () => {
    const html = render(undefined);
    expect(html).toContain("kb-pulse");
    expect(html).not.toMatch(CARD);
  });
});

// Spec 2026-11-19 §7.2 and §7.3.
describe("VaccineScreen: the table", () => {
  it("comes after the card, the source row and the choices, with its legend", () => {
    const html = render([]);
    const at = [
      html.indexOf("</header>"),
      html.search(CARD),
      html.indexOf("Nguồn lịch tiêm"),
      html.indexOf(">Chọn loại vaccine</button>"),
      html.indexOf("<table"),
      html.indexOf("</table>"),
      html.indexOf(">Chưa tiêm</li>"),
    ];
    expect(at.every((n) => n > -1)).toBe(true);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
    expect(html.slice(html.indexOf("</table>"))).not.toContain("<button");
  });

  it("one row per vaccine, no list by state", () => {
    const html = render([done("bcg")]);
    const labels = [
      ...html.matchAll(/line-clamp-3[^"]*">([^<]+)<\/span>/g),
    ].map((m) => m[1]);
    expect(labels).toEqual(["Lao (BCG)", "6 trong 1", "Phế cầu", "Sởi"]);
    expect(html).toContain('aria-label="Lao (BCG): Đã tiêm 15/11/2026"');
    expect(html).toContain('aria-label="6 trong 1 mũi 1: Trễ hẹn 14/11/2026"');
    expect(html).not.toContain("Quá hạn (");
    expect(html).not.toContain("Sau này (");
  });

  it("not the owner: the unchosen group is plain text, and the new sentence", () => {
    const html = render([], {}, false);
    expect(state.grid?.onChoose).toBeUndefined();
    expect(html).toContain(">Bạch hầu, ho gà, uốn ván</span></th>");
    expect(html).toMatch(
      /text-muted"><span[^>]*>Chưa chọn loại<\/span><\/span><\/td>/,
    );
    expect(html).toContain(
      "Còn 1 nhóm chưa chọn loại vaccine. Mỗi nhóm này hiện một hàng &quot;Chưa chọn loại&quot; trong bảng và không có nhắc lịch.",
    );
    expect(html).not.toContain("hiện nhãn");
  });

  it("the owner: a dashed button that scrolls back to the top", () => {
    // A stored choice for a group that no longer exists: past setup, one unchosen.
    const html = render([], { legacy: "x" });
    expect(html).not.toContain(">Thiết lập lịch tiêm</h2>");
    expect(html).toMatch(
      /border-dashed border-muted[^"]*"><span[^>]*>Chưa chọn loại<svg/,
    );
    expect(html).toContain("Còn 1 nhóm chưa chọn loại vaccine.");
    const scrollTo = vi.fn();
    vi.stubGlobal("window", { scrollTo });
    try {
      state.grid?.onChoose?.();
    } finally {
      vi.unstubAllGlobals();
    }
    expect(scrollTo).toHaveBeenCalledExactlyOnceWith({ top: 0 });
  });

  it("the owner during setup: the button still scrolls to the setup step", () => {
    const html = render([], {});
    expect(html).toContain(">Thiết lập lịch tiêm</h2>");
    expect(html).toMatch(/border-dashed border-muted/);
    expect(state.grid?.onChoose).toBeTypeOf("function");
  });
});
