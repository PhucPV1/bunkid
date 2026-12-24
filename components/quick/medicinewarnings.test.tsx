import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { MedicineWarnings } from "./MedicineWarnings";

// Spec 2026-12-24 (lần 2) R5 (T3).
describe("MedicineWarnings", () => {
  it("one amber status line per warning, in order", () => {
    const line = (text: string) =>
      `<p role="status" class="rounded-[16px] bg-warn-soft p-3 text-[15px] text-warn-ink">${text}</p>`;
    const early = "Chưa đủ 4 giờ từ liều hạ sốt trước (09:00).";
    const full = "Đã đủ 4 liều hạ sốt trong 24 giờ.";
    expect(
      renderToStaticMarkup(<MedicineWarnings warnings={[early, full]} />),
    ).toBe(line(early) + line(full));
  });

  it("nothing at all without a warning", () => {
    expect(renderToStaticMarkup(<MedicineWarnings warnings={[]} />)).toBe("");
  });
});
