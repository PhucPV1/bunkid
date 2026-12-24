import { describe, expect, it } from "vitest";
import type { LogRow } from "@/lib/supabase/rows";
import {
  changeMedicineForm,
  pickMedicine,
  type MedicineForm,
} from "./medicineForm";
import { defaultQuickValues, type QuickValues } from "./quickEntry";

const form = (values: QuickValues = {}, auto = false): MedicineForm => ({
  values: { ...defaultQuickValues("medicine"), ...values },
  auto,
});
// What the two sheets do with one edited field.
const edit = (from: MedicineForm, change: QuickValues) =>
  changeMedicineForm(from, { ...from.values, ...change });

const dose = (name: string, antipyretic: boolean, at: string) =>
  ({
    id: `${name}-${at}`,
    type: "medicine",
    started_at: at,
    ended_at: at,
    details: { name, amount: 2.5, unit: "ml", antipyretic },
  }) as unknown as LogRow;

// Spec 2026-12-24 (lần 2) R2, R3, R4, R80 (T2).
describe("changeMedicineForm", () => {
  it("turns the switch on when the name becomes a fever medicine", () => {
    const half = edit(form(), { name: "Hapa" });
    expect(half).toEqual(form({ name: "Hapa" }));
    const whole = edit(half, { name: "Hapacol" });
    expect(whole).toEqual(form({ name: "Hapacol", antipyretic: true }, true));
  });

  it("keeps the line while the name stays known and other fields change", () => {
    const on = form({ name: "Hapacol", antipyretic: true }, true);
    expect(edit(on, { name: "Hapacol 150" })).toEqual(
      form({ name: "Hapacol 150", antipyretic: true }, true),
    );
    expect(edit(on, { amount: "2,5" })).toEqual(
      form({ name: "Hapacol", antipyretic: true, amount: "2,5" }, true),
    );
    expect(edit(on, { unit: "gói" }).auto).toBe(true);
  });

  it("a switch turned off by hand stays off until a name is known anew", () => {
    const on = form({ name: "Hapacol", antipyretic: true }, true);
    const off = edit(on, { antipyretic: false });
    expect(off).toEqual(form({ name: "Hapacol", antipyretic: false }));
    const longer = edit(off, { name: "Hapacol 150" });
    expect(longer).toEqual(form({ name: "Hapacol 150", antipyretic: false }));
    const other = edit(longer, { name: "Men" });
    expect(other).toEqual(form({ name: "Men", antipyretic: false }));
    expect(edit(other, { name: "Panadol" })).toEqual(
      form({ name: "Panadol", antipyretic: true }, true),
    );
  });

  it("a name no longer known: a switch the name turned on goes off, one set by hand stays", () => {
    const byName = form({ name: "Hapacol", antipyretic: true }, true);
    expect(edit(byName, { name: "Men tiêu hoá" })).toEqual(
      form({ name: "Men tiêu hoá", antipyretic: false }),
    );
    const byHand = form({ name: "Hapacol", antipyretic: true });
    expect(edit(byHand, { name: "Hapaco" })).toEqual(
      form({ name: "Hapaco", antipyretic: true }),
    );
    const off = form({ name: "Hapacol", antipyretic: false });
    expect(edit(off, { name: "" })).toEqual(form({ antipyretic: false }));
  });

  it("a switch turned on by hand shows no line", () => {
    const men = form({ name: "Men" });
    expect(edit(men, { antipyretic: true })).toEqual(
      form({ name: "Men", antipyretic: true }),
    );
  });

  it("a switch already on by hand gets no line when the name becomes known", () => {
    const byHand = form({ name: "Hapa", antipyretic: true });
    expect(edit(byHand, { name: "Hapacol" })).toEqual(
      form({ name: "Hapacol", antipyretic: true }),
    );
  });

  it("a saved fever medicine with the switch off is left alone", () => {
    const saved = form({ name: "Paracetamol", antipyretic: false });
    expect(edit(saved, { amount: "3" })).toEqual(
      form({ name: "Paracetamol", antipyretic: false, amount: "3" }),
    );
  });
});

describe("pickMedicine", () => {
  const logs = [
    dose("Paracetamol", false, "2026-12-24T03:00:00.000Z"),
    dose("Paracetamol", true, "2026-12-23T03:00:00.000Z"),
    dose("Siro ho", true, "2026-12-24T02:00:00.000Z"),
  ];

  it("a fever medicine turns the switch on, whatever its newest log says", () => {
    expect(pickMedicine(form({ unit: "gói" }), "Paracetamol", logs)).toEqual(
      form(
        { name: "Paracetamol", amount: "2,5", unit: "ml", antipyretic: true },
        true,
      ),
    );
    expect(pickMedicine(form(), "Efferalgan80", [])).toEqual(
      form({ name: "Efferalgan80", antipyretic: true }, true),
    );
  });

  it("a fever medicine whose newest log already has the switch on gets no line", () => {
    const newestOn = [dose("Panadol", true, "2026-12-24T05:00:00.000Z")];
    expect(pickMedicine(form(), "Panadol", newestOn)).toEqual(
      form({ name: "Panadol", amount: "2,5", antipyretic: true }),
    );
  });

  it("a switch already on by hand gets no line from a chip either", () => {
    const byHand = form({ name: "Men", antipyretic: true });
    expect(pickMedicine(byHand, "Efferalgan80", [])).toEqual(
      form({ name: "Efferalgan80", antipyretic: true }),
    );
  });

  it("a switch the name turned on stays the name's after a chip, and goes off with the name", () => {
    const byName = form({ name: "Hapacol", antipyretic: true }, true);
    const picked = pickMedicine(byName, "Paracetamol", logs);
    expect(picked).toEqual(
      form({ name: "Paracetamol", amount: "2,5", antipyretic: true }, true),
    );
    expect(edit(picked, { name: "Men tiêu hoá" })).toEqual(
      form({ name: "Men tiêu hoá", amount: "2,5", antipyretic: false }),
    );
  });

  it("any other medicine is filled in as before, without the line", () => {
    const on = form({ name: "Hapacol", antipyretic: true }, true);
    expect(pickMedicine(on, "Vitamin D", logs)).toEqual(
      form({ name: "Vitamin D", amount: "1", unit: "giọt" }),
    );
    expect(pickMedicine(on, "Siro ho", logs)).toEqual(
      form({ name: "Siro ho", amount: "2,5", antipyretic: true }),
    );
  });
});
