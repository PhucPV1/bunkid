import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { artMark, hostElements } from "@/components/ui/testTree";
import type { ScheduleItem } from "@/lib/rules/vaccines";
import { ICON_PATHS } from "@/lib/ui/icons";
import { VaccineSummaryCard } from "./VaccineSummaryCard";

const TODAY = "2026-11-20";
const item = (state: string, due: string, program = "dich_vu") =>
  ({
    dose: {
      code: "pcv",
      doseNo: 1,
      name: "Phế cầu mũi 1",
      protects: ["Phế cầu"],
      program,
    },
    due,
    state,
    record: null,
    unchosen: false,
    pastMaxAge: false,
  }) as unknown as ScheduleItem;

const render = (
  next: ScheduleItem | null,
  done = 3,
  total = 12,
  complete = false,
) =>
  renderToStaticMarkup(
    <VaccineSummaryCard
      next={next}
      today={TODAY}
      progress={{ done, total }}
      complete={complete}
      onOpen={() => {}}
    />,
  );
const CARD = "flex flex-col gap-3.5 rounded-[28px] border p-4 text-ink";
const TINT = "bg-bg bg-linear-to-b from-cat-temp/10 to-cat-temp/10";
const LABEL =
  "text-[13px] leading-[18px] font-semibold tracking-[0.04em] uppercase";

// Spec 2026-12-24 R90, R91.
describe("VaccineSummaryCard", () => {
  it("a dose coming up: a tinted card with an edge; the art icon, label, name, due line and an arrow in one button", () => {
    const html = render(item("upcoming", "2026-12-10", "tcmr"));
    expect(html).toMatch(
      new RegExp(
        `^<div class="${CARD.replace(/[.[\]]/g, "\\$&")} border-edge ${TINT.replace(/[/]/g, "\\/")}"><button type="button" class="flex w-full items-center gap-3 text-left">`,
      ),
    );
    expect(html).not.toMatch(/[" ]glass[" ]/);
    expect(html).toContain(
      '<svg viewBox="0 0 64 64" width="48" height="48" aria-hidden="true" class="shrink-0">',
    );
    expect(html).toContain(artMark("vaccine"));
    // The label is in ink (the card's colour), not in the category colour.
    expect(html).toContain(
      `<span class="${LABEL}">Sắp tới · còn 20 ngày</span>`,
    );
    expect(html).not.toContain("text-cat-");
    expect(html).toContain(
      '<span class="text-xl leading-[26px] font-bold">Phế cầu mũi 1</span>',
    );
    expect(html).toContain(
      '<span class="text-[13px] leading-[18px] text-muted">Hẹn Thứ Năm, 10/12/2026 · Tiêm chủng mở rộng</span>',
    );
    expect(html).toMatch(
      new RegExp(
        `<svg[^>]*width="18" height="18"[^>]*class="shrink-0 text-muted"[^>]*><path d="${ICON_PATHS.chevronRight}"[^>]*></path></svg></button>`,
      ),
    );
    expect(html.match(/<button/g)).toHaveLength(1);
    expect(html).not.toContain("text-warn");
    expect(html).not.toContain("border-warn");
  });

  it("an overdue dose: the label and the edge of the card are in the warn colour", () => {
    const html = render(item("overdue", "2026-11-14"));
    expect(html).toContain(`class="${CARD} border-warn ${TINT}"`);
    expect(html).not.toContain("border-edge");
    expect(html).toContain(
      `<span class="${LABEL} text-warn">Quá hạn 6 ngày</span>`,
    );
    expect(html).toContain(">Hẹn Thứ Bảy, 14/11/2026 · Dịch vụ</span>");
  });

  it("due today, and further away", () => {
    expect(render(item("upcoming", TODAY))).toContain(">Sắp tới · hôm nay<");
    expect(render(item("later", "2027-06-14"))).toContain(">Mũi tiếp theo<");
  });

  it("the progress: the doses given in large digits, the total, and a bar with a name", () => {
    const html = render(item("later", "2027-06-14"), 3, 12);
    expect(html).toContain(
      '<p class="text-[13px] text-muted"><span class="text-[28px] leading-8 font-bold text-ink tabular-nums">3</span> / 12 mũi đã tiêm</p>',
    );
    expect(html).toContain(
      '<div role="img" aria-label="Đã tiêm 3 trên 12 mũi" class="h-2.5 overflow-hidden rounded-full bg-glass-solid/60"><div class="h-full rounded-full bg-cat-temp" style="width:25%"></div></div>',
    );
    expect(html.indexOf("</button>")).toBeLessThan(html.indexOf("mũi đã tiêm"));
  });

  it("the schedule is complete: says so, with a full bar and no button", () => {
    const html = render(null, 12, 12, true);
    expect(html).toContain(
      '<p class="text-base font-semibold">Đã tiêm đủ các mũi trong lịch</p>',
    );
    expect(html).toContain('aria-label="Đã tiêm 12 trên 12 mũi"');
    expect(html).toContain('style="width:100%"');
    expect(html).not.toContain("<button");
    expect(html).toContain(`class="${CARD} border-edge ${TINT}"`);
  });

  it("no dose to do first yet (setup): only the progress", () => {
    const html = render(null, 2, 9);
    expect(html).not.toContain("<button");
    expect(html).not.toContain("Đã tiêm đủ");
    expect(html).toContain('aria-label="Đã tiêm 2 trên 9 mũi"');
  });

  // Every counted dose is given, but the schedule is not complete (a group
  // has no series chosen, or setup is showing): the card must not say so.
  it("a full bar alone does not say every dose is given", () => {
    const html = render(null, 3, 3, false);
    expect(html).toContain('aria-label="Đã tiêm 3 trên 3 mũi"');
    expect(html).not.toContain("Đã tiêm đủ");
  });

  it("a dose to do first wins over the complete line", () => {
    const html = render(item("later", "2027-06-14"), 3, 3, true);
    expect(html).toContain("<button");
    expect(html).not.toContain("Đã tiêm đủ");
  });

  it("nothing counted: no card at all", () => {
    expect(render(null, 0, 0)).toBe("");
    expect(render(item("later", "2027-06-14"), 0, 0)).toBe("");
  });

  it("opens its dose when tapped", () => {
    const onOpen = vi.fn();
    const dose = item("overdue", "2026-11-14");
    const tree = VaccineSummaryCard({
      next: dose,
      today: TODAY,
      progress: { done: 1, total: 4 },
      complete: false,
      onOpen,
    });
    const [button] = hostElements(tree, "button");
    (button.props.onClick as () => void)();
    expect(onOpen).toHaveBeenCalledExactlyOnceWith(dose);
  });
});
