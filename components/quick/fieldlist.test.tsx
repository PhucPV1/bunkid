import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { findElements, hostElements } from "@/components/ui/testTree";
import { LOG_FIELDS } from "@/lib/rules/logForm";
import { FieldList } from "./FieldList";

const html = (props: Parameters<typeof FieldList>[0]) =>
  renderToStaticMarkup(<FieldList {...props} />);

describe("FieldList", () => {
  it("checkboxes become switches; a long select stays native and follows showIf", () => {
    const fields = LOG_FIELDS.diaper;
    const wetOnly = html({
      fields,
      values: { wet: true, dirty: false, stoolColor: "" },
      onChange: () => {},
    });
    expect(wetOnly.match(/role="switch"/g)).toHaveLength(2);
    expect(wetOnly).toContain('aria-label="Ướt"');
    expect(wetOnly).not.toContain("<select");
    const dirty = html({
      fields,
      values: { wet: false, dirty: true, stoolColor: "green" },
      onChange: () => {},
    });
    expect(dirty).toContain(">Màu phân</span>");
    expect(dirty).toContain("<select");
    expect(dirty).toContain("accent-accent");
    expect(dirty.match(/<option/g)).toHaveLength(7);
    expect(dirty).not.toContain('type="checkbox"');
  });

  it("selects with 2 to 4 options become a segmented control", () => {
    const side = html({
      fields: LOG_FIELDS.breast,
      values: { side: "left" },
      onChange: () => {},
    });
    expect(side).toContain('aria-label="Bên"');
    expect(side).toMatch(/aria-pressed="true"[^>]*>Trái<\/button>/);
    const method = html({
      fields: LOG_FIELDS.temperature,
      values: { celsius: "37,5", method: "tai" },
      onChange: () => {},
    });
    expect(method).toMatch(/aria-pressed="true"[^>]*>Tai<\/button>/);
    expect(method).not.toContain("<select");
  });

  it("numbers use the decimal keyboard, text fields the normal one", () => {
    const med = html({
      fields: LOG_FIELDS.medicine,
      values: {
        name: "Paracetamol",
        amount: "2,5",
        unit: "ml",
        antipyretic: false,
      },
      onChange: () => {},
    });
    expect(med).toContain('value="Paracetamol"');
    expect(med).toContain('inputMode="decimal"');
    expect(med).toContain('value="2,5"');
    expect(med).toContain(">Tên thuốc</span>");
  });

  it("the 6 medicine units are a segmented control, not a native select", () => {
    const med = html({
      fields: LOG_FIELDS.medicine,
      values: { name: "Men", amount: "1", unit: "gói", antipyretic: false },
      onChange: () => {},
    });
    expect(med).toContain('aria-label="Đơn vị"');
    expect(med).toMatch(/aria-pressed="true"[^>]*>gói<\/button>/);
    expect(med).toContain(">ống</button>");
    expect(med).not.toContain("<select");
  });

  it("spec 2026-11-26 §3.5: a symptoms field is the chip picker, filtered by the baby's age", () => {
    const symptom = html({
      fields: LOG_FIELDS.symptom,
      values: { codes: "runny_nose,cough", note: "Ho về đêm" },
      onChange: () => {},
      ageDays: 76,
    });
    expect(symptom).toContain(">Hay gặp</span>");
    expect(symptom).toMatch(/aria-pressed="true"[^>]*>✓ Sổ mũi<\/button>/);
    expect(symptom).toMatch(/aria-pressed="false"[^>]*>Sốt<\/button>/);
    expect(symptom).toContain(">Xem tất cả 22 triệu chứng</button>");
    expect(symptom).toContain(">Ghi chú (không bắt buộc)</span>");
    expect(symptom).toMatch(/<textarea[^>]*maxLength="200"/);
    expect(symptom).not.toContain("<input");
    expect(symptom).not.toContain("Bấm những gì bé đang có.");
    const anyAge = html({
      fields: LOG_FIELDS.symptom,
      values: { codes: "", note: "" },
      onChange: () => {},
    });
    expect(anyAge).toContain(">Xem tất cả 23 triệu chứng</button>");
  });

  it("a textarea field is three lines tall and capped; text fields carry maxLength", () => {
    const note = html({
      fields: LOG_FIELDS.note,
      values: { text: "Bé cười nhiều" },
      onChange: () => {},
    });
    expect(note).toContain(">Nội dung</span>");
    expect(note).toMatch(/<textarea[^>]*rows="3"/);
    expect(note).toMatch(/<textarea[^>]*maxLength="500"/);
    expect(note).toContain(">Bé cười nhiều</textarea>");
    expect(note).not.toContain("<input");
    const solids = html({
      fields: LOG_FIELDS.solids,
      values: { food: "Cháo", amount: "some", isNew: false, reaction: "" },
      onChange: () => {},
    });
    expect(solids).toMatch(/<input[^>]*maxLength="80"[^>]*value="Cháo"/);
    expect(solids).toMatch(/<input[^>]*maxLength="200"/);
    expect(solids).toMatch(/aria-pressed="true"[^>]*>Vừa<\/button>/);
    const onChange = vi.fn();
    const [area] = hostElements(
      FieldList({ fields: LOG_FIELDS.note, values: { text: "" }, onChange }),
      "textarea",
    );
    (area.props.onChange as (e: unknown) => void)({
      target: { value: "Mọc răng" },
    });
    expect(onChange).toHaveBeenLastCalledWith({ text: "Mọc răng" });
  });

  it("reports changes with the field's key", () => {
    const onChange = vi.fn();
    const values = { wet: true, dirty: false, stoolColor: "" };
    const tree = FieldList({ fields: LOG_FIELDS.diaper, values, onChange });
    const [dirtySwitch] = findElements(tree, (el) => el.props.label === "Bẩn");
    (dirtySwitch.props.onChange as (v: boolean) => void)(true);
    expect(onChange).toHaveBeenLastCalledWith({ ...values, dirty: true });
    const sideTree = FieldList({
      fields: LOG_FIELDS.breast,
      values: { side: "left" },
      onChange,
    });
    const [segmented] = findElements(
      sideTree,
      (el) => el.props.options !== undefined,
    );
    (segmented.props.onChange as (v: string) => void)("right");
    expect(onChange).toHaveBeenLastCalledWith({ side: "right" });
  });

  // Spec 2026-12-24 (lần 2) R3 (T2).
  it("a hint sits right under the field it is for", () => {
    const props = {
      fields: LOG_FIELDS.medicine,
      values: { name: "Hapacol", amount: "", unit: "ml", antipyretic: true },
      onChange: () => {},
    };
    const line = (text: string) =>
      `<p class="px-1 text-[13px] text-muted">${text}</p>`;
    const plain = html(props);
    expect(plain).not.toContain("<p");
    const last = html({ ...props, hints: { antipyretic: "Dưới công tắc." } });
    expect(last).toBe(plain + line("Dưới công tắc."));
    const first = html({ ...props, hints: { name: "Dưới tên." } });
    expect(first.replace(line("Dưới tên."), "")).toBe(plain);
    expect(first.indexOf('value="Hapacol"')).toBeLessThan(
      first.indexOf(line("Dưới tên.")),
    );
    expect(first.indexOf(line("Dưới tên."))).toBeLessThan(
      first.indexOf(">Lượng</span>"),
    );
    // A hint for a field that is not drawn is not drawn either.
    expect(
      html({
        fields: LOG_FIELDS.diaper,
        values: { wet: true, dirty: false, stoolColor: "" },
        onChange: () => {},
        hints: { stoolColor: "Không thấy." },
      }),
    ).not.toContain("Không thấy.");
  });
});
