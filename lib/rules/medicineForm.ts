import type { LogRow } from "@/lib/supabase/rows";
import { isAntipyreticName } from "./medicineNames";
import { medicinePrefill, type QuickValues } from "./quickEntry";

// Spec 2026-12-24 (lần 2) R2–R4, R80: the medicine fields of a form. `auto`:
// the name turned "Thuốc hạ sốt" on, and the line that says so is showing.
// A switch that was already on gets no line: the name did not turn it on.
export type MedicineForm = { values: QuickValues; auto: boolean };

const known = (values: QuickValues) =>
  isAntipyreticName(String(values.name ?? ""));

// The user edited a field. Only a name that becomes known turns the switch on,
// so a switch turned off by hand stays off while the name stays known. A name
// that stops being known takes back a switch the name had turned on (R80); a
// switch set by hand stays as it is.
export function changeMedicineForm(
  form: MedicineForm,
  next: QuickValues,
): MedicineForm {
  if (next.name !== form.values.name) {
    if (!known(next))
      return {
        values: form.auto ? { ...next, antipyretic: false } : next,
        auto: false,
      };
    if (!known(form.values))
      return {
        values: { ...next, antipyretic: true },
        auto: next.antipyretic !== true,
      };
    return { values: next, auto: form.auto };
  }
  const byHand = next.antipyretic !== form.values.antipyretic;
  return { values: next, auto: byHand ? false : form.auto };
}

// The user tapped a "Chọn nhanh" or "Gần đây" chip.
export function pickMedicine(
  form: MedicineForm,
  name: string,
  logs: LogRow[],
): MedicineForm {
  const values = { ...form.values, ...medicinePrefill(name, logs) };
  return isAntipyreticName(name)
    ? {
        values: { ...values, antipyretic: true },
        // No line when the dose's own log or the user's hand had it on already;
        // a switch the name had turned on is still the name's.
        auto:
          values.antipyretic !== true &&
          (form.auto || form.values.antipyretic !== true),
      }
    : { values, auto: false };
}
