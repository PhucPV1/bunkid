import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { Baby, PhotoRow } from "@/lib/supabase/rows";
import { MemoryCard } from "./MemoryCard";

const baby = {
  id: "b1",
  family_id: "f1",
  name: "Bun",
  dob: "2026-09-10",
} as Baby;
const photo = (id: string, extra: Partial<PhotoRow> = {}) =>
  ({
    id,
    baby_id: "b1",
    storage_path: `f1/b1/${id}.jpg`,
    taken_on: "2026-11-01",
    title: null,
    caption: null,
    created_by: "u1",
    ...extra,
  }) as PhotoRow;
const html = (node: ReactNode) => renderToStaticMarkup(node);
const CARD =
  '<button type="button" aria-label="LABEL" class="glass flex flex-col overflow-hidden rounded-[28px] text-left text-ink">';
const LINE =
  '<span class="text-[13px] leading-[18px] text-muted tabular-nums">';

// Spec 2026-12-24 R65.
describe("MemoryCard", () => {
  const card = (row: PhotoRow, url?: string) =>
    html(<MemoryCard photo={row} url={url} dob={baby.dob} onOpen={() => {}} />);

  it("with a name and a note: the photo, the name, the day and age, the note", () => {
    const out = card(
      photo("p1", { title: "Biết lẫy", caption: "Ở nhà bà" }),
      "https://example.test/p1.jpg",
    );
    expect(out).toBe(
      `${CARD.replace("LABEL", "Biết lẫy")}<img src="https://example.test/p1.jpg" alt="" loading="lazy" class="aspect-[5/3] w-full object-cover"/>` +
        '<span class="flex w-full flex-col gap-1 px-4 pt-3.5 pb-4">' +
        '<span class="text-[17px] leading-[22px] font-bold">Biết lẫy</span>' +
        `${LINE}01/11/2026 · 1 tháng 22 ngày</span>` +
        '<span class="line-clamp-3 text-[15px] leading-[21px]">Ở nhà bà</span>' +
        "</span></button>",
    );
  });

  it("without a name: no title line; the note names it for a screen reader", () => {
    const out = card(photo("p1", { caption: "Ở nhà bà" }));
    expect(out).toContain('aria-label="Ở nhà bà"');
    expect(out).not.toContain("text-[17px]");
    expect(out).toContain(">Ở nhà bà</span>");
  });

  it("with neither: only the day and age; the day names it", () => {
    const out = card(photo("p1"));
    expect(out).toContain('aria-label="Ảnh ngày 2026-11-01"');
    expect(out).not.toContain("text-[17px]");
    expect(out).not.toContain("line-clamp-3");
    expect(out).toContain(`${LINE}01/11/2026 · 1 tháng 22 ngày</span></span>`);
  });

  it("is a button that opens the memory", () => {
    let opened = 0;
    const element = MemoryCard({
      photo: photo("p1"),
      url: undefined,
      dob: baby.dob,
      onOpen: () => {
        opened += 1;
      },
    });
    (element.props.onClick as () => void)();
    expect(opened).toBe(1);
  });
});
