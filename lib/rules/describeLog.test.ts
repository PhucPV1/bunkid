import { describe, expect, it } from "vitest";
import { describeLog } from "@/lib/rules/describeLog";

const now = new Date("2026-11-13T03:00:00Z");
const at = (iso: string) => iso;

describe("describeLog", () => {
  it("describes a running breast timer with elapsed time", () => {
    expect(
      describeLog(
        {
          type: "breast",
          started_at: at("2026-11-13T02:48:00Z"),
          ended_at: null,
          details: { side: "left" },
        },
        now,
      ),
    ).toBe("Bú trái · 12 phút (đang chạy)");
  });
  it("names a tummy timer Nằm sấp", () => {
    expect(
      describeLog(
        {
          type: "tummy",
          started_at: at("2026-11-13T02:50:00Z"),
          ended_at: at("2026-11-13T02:54:00Z"),
          details: {},
        },
        now,
      ),
    ).toBe("Nằm sấp · 4 phút");
  });
  it("describes a finished sleep", () => {
    expect(
      describeLog(
        {
          type: "sleep",
          started_at: at("2026-11-13T00:00:00Z"),
          ended_at: at("2026-11-13T01:05:00Z"),
          details: {},
        },
        now,
      ),
    ).toBe("Ngủ · 1 giờ 05 phút");
  });
  it("describes instant entries", () => {
    const t = at("2026-11-13T02:00:00Z");
    expect(
      describeLog(
        {
          type: "bottle",
          started_at: t,
          ended_at: t,
          details: { ml: 90, milk: "breast_milk" },
        },
        now,
      ),
    ).toBe("Bình 90 ml sữa mẹ");
    expect(
      describeLog(
        {
          type: "diaper",
          started_at: t,
          ended_at: t,
          details: { wet: true, dirty: true, stoolColor: "yellow" },
        },
        now,
      ),
    ).toBe("Tã ướt + bẩn (phân vàng)");
    expect(
      describeLog(
        {
          type: "medicine",
          started_at: t,
          ended_at: t,
          details: {
            name: "Paracetamol",
            amount: 2.5,
            unit: "ml",
            antipyretic: true,
          },
        },
        now,
      ),
    ).toBe("Thuốc Paracetamol 2.5 ml · hạ sốt");
    expect(
      describeLog(
        {
          type: "temperature",
          started_at: t,
          ended_at: t,
          details: { celsius: 37.8, method: "nach" },
        },
        now,
      ),
    ).toBe("Nhiệt độ 37.8°C (nách)");
  });
  const instant = (type: string, details: unknown) =>
    describeLog(
      {
        type,
        started_at: "2026-11-13T02:00:00Z",
        ended_at: "2026-11-13T02:00:00Z",
        details,
      },
      now,
    );
  it("describes solids with its amount, new-food mark and reaction", () => {
    const solids = { food: "Cháo bí đỏ", amount: "some", isNew: false };
    expect(instant("solids", solids)).toBe("Ăn dặm · Cháo bí đỏ · vừa");
    expect(
      instant("solids", { ...solids, amount: "little", isNew: true }),
    ).toBe("Ăn dặm · Cháo bí đỏ · ít · món mới");
    expect(
      instant("solids", { ...solids, amount: "lots", reaction: "nổi mẩn" }),
    ).toBe("Ăn dặm · Cháo bí đỏ · nhiều · nổi mẩn");
    expect(
      instant("solids", { ...solids, isNew: true, reaction: "nổi mẩn" }),
    ).toBe("Ăn dặm · Cháo bí đỏ · vừa · món mới · nổi mẩn");
  });
  it("describes water, bath and note", () => {
    expect(instant("water", { ml: 30 })).toBe("Uống nước · 30 ml");
    expect(instant("bath", {})).toBe("Tắm");
    expect(instant("note", { text: "Bé cười nhiều" })).toBe(
      "Ghi chú · Bé cười nhiều",
    );
    expect(instant("water", { ml: 0 })).toBe("Bản ghi không hợp lệ");
    expect(instant("vaccine", {})).toBe("Bản ghi không hợp lệ");
  });
  it("describes a symptom log by its short names, in the content's order", () => {
    expect(instant("symptom", { codes: ["cough", "runny_nose"] })).toBe(
      "Triệu chứng: Sổ mũi, Ho",
    );
    expect(
      instant("symptom", { codes: ["fussy"], note: "Quấy từ chiều" }),
    ).toBe("Triệu chứng: Quấy · Quấy từ chiều");
    expect(instant("symptom", { codes: ["gone_code", "cough"] })).toBe(
      "Triệu chứng: Ho",
    );
    expect(instant("symptom", { codes: ["gone_code"] })).toBe("Triệu chứng");
    expect(instant("symptom", { codes: ["gone_code"], note: "ghi" })).toBe(
      "Triệu chứng · ghi",
    );
    expect(instant("symptom", { codes: [] })).toBe("Bản ghi không hợp lệ");
  });
  // Spec 2026-12-30 R112.
  it("A2 G5: a type it does not know, and details it cannot read, stay Bản ghi không hợp lệ", () => {
    expect(instant("vaccine", {})).toBe("Bản ghi không hợp lệ");
    expect(instant("solids", { foo: 1 })).toBe("Bản ghi không hợp lệ");
  });
  // Spec 2026-12-30 R13, R14: a meal as a list of foods.
  const U = "3f2b6c1e-8a4d-4e2a-9b7c-1d5e6f7a8b9c";
  const meal = (items: unknown[], amount = "some") =>
    describeLog(
      {
        type: "solids",
        started_at: "2026-12-30T02:00:00.000Z",
        ended_at: "2026-12-30T02:00:00.000Z",
        details: { items, amount },
      },
      new Date("2026-12-30T03:00:00.000Z"),
    );
  it("A2 C5: a meal reads its foods in lower case, in their order, then its amount", () => {
    expect(
      meal([
        { id: "chao" },
        { id: "thit_lon", fresh: true },
        { own: U, name: "Bột Gói Gạo Sữa", groups: ["starch"], allergens: [] },
      ]),
    ).toBe("Ăn dặm · cháo, thịt lợn, bột gói gạo sữa · vừa");
  });
  it("A2 C6: a meal reads ít and nhiều like an old-style one", () => {
    const items = [{ id: "chao" }, { id: "thit_lon", fresh: true }];
    expect(meal(items, "little")).toBe("Ăn dặm · cháo, thịt lợn · ít");
    expect(meal(items, "lots")).toBe("Ăn dặm · cháo, thịt lợn · nhiều");
  });
  it("A2 C7: a food the catalogue no longer has is left out", () => {
    expect(meal([{ id: "mon_da_bo" }, { id: "chao" }])).toBe(
      "Ăn dặm · cháo · vừa",
    );
  });
  it("A2 C8: a meal with no food left to read keeps its amount alone", () => {
    expect(meal([{ id: "mon_da_bo" }], "lots")).toBe("Ăn dặm · nhiều");
  });
  // Spec 2026-12-30 R13, R14: a reaction after eating.
  const reaction = (details: unknown) =>
    describeLog(
      {
        type: "reaction",
        started_at: "2026-12-30T02:00:00.000Z",
        ended_at: "2026-12-30T02:00:00.000Z",
        details,
      },
      new Date("2026-12-30T03:00:00.000Z"),
    );
  const foods = [{ id: "trung" }, { own: U, name: "Bột Gói Gạo Sữa" }];
  // Spec 2026-12-30 R14, D49: the names of the signs are joined by "; ", the
  // names of the foods by ", ".
  it("A2 C13: a reaction reads its foods, its signs, then its note as written, B1 C4", () => {
    expect(
      reaction({ foods, signs: ["rash", "vomit"], note: "Sau 20 phút" }),
    ).toBe(
      "Phản ứng sau ăn · trứng, bột gói gạo sữa · mẩn đỏ; nôn · Sau 20 phút",
    );
  });
  it("A2 C14: a reaction without a note ends with its signs, B1 C4", () => {
    expect(reaction({ foods, signs: ["rash", "vomit"] })).toBe(
      "Phản ứng sau ăn · trứng, bột gói gạo sữa · mẩn đỏ; nôn",
    );
  });
  it("B1 C5: signs whose names have commas of their own stay apart", () => {
    expect(
      reaction({
        foods: [{ id: "trung" }],
        signs: ["swelling", "breathing", "floppy"],
      }),
    ).toBe(
      "Phản ứng sau ăn · trứng · sưng mặt, môi, lưỡi hoặc họng; khó thở; tím tái, lừ đừ hoặc mềm oặt",
    );
  });
  // Spec 2026-12-30 R14, R124.
  it("B1 G3: the foods of a meal are still joined by a comma, and a meal this build cannot read is Bản ghi không hợp lệ", () => {
    expect(meal([{ id: "chao" }, { id: "thit_lon", fresh: true }])).toBe(
      "Ăn dặm · cháo, thịt lợn · vừa",
    );
    expect(meal([{ id: "chao", grams: 20 }])).toBe("Bản ghi không hợp lệ");
  });
  it("A2 C15: a part with nothing left to read goes, and its dot with it", () => {
    expect(reaction({ foods: [{ id: "mon_da_bo" }], signs: ["rash"] })).toBe(
      "Phản ứng sau ăn · mẩn đỏ",
    );
    expect(
      reaction({
        foods: [{ id: "trung" }],
        signs: ["dau_hieu_da_bo"],
        note: "x",
      }),
    ).toBe("Phản ứng sau ăn · trứng · x");
    expect(
      reaction({ foods: [{ id: "mon_da_bo" }], signs: ["dau_hieu_da_bo"] }),
    ).toBe("Phản ứng sau ăn");
  });
  // Spec 2026-12-30 R126 (T33).
  it("F/G3: a reaction this build cannot read is Bản ghi không hợp lệ", () => {
    const good = { foods: [{ id: "trung" }], signs: ["rash"] };
    expect(reaction(good)).toBe("Phản ứng sau ăn · trứng · mẩn đỏ");
    for (const bad of [
      {},
      { ...good, foods: [] },
      { ...good, signs: [] },
      { ...good, severity: 2 },
    ])
      expect(reaction(bad)).toBe("Bản ghi không hợp lệ");
  });
  it("falls back for invalid details", () => {
    expect(
      describeLog(
        {
          type: "bottle",
          started_at: now.toISOString(),
          ended_at: null,
          details: { ml: "x" },
        },
        now,
      ),
    ).toBe("Bản ghi không hợp lệ");
  });
});
