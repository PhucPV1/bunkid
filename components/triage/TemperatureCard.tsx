import type { ReactNode } from "react";
import { Glass } from "@/components/ui/Glass";
import { FEVER_UNMEASURED } from "@/lib/rules/triageSteps";

// Spec 2026-12-24 (lần 2) R50: the card that opens the fever step. The
// step's chips are its children (R51).
export function TemperatureCard({
  value,
  onChange,
  fromDiary,
  error,
  unmeasured,
  children,
}: {
  // What the field shows: typed, or filled in from the diary.
  value: string;
  onChange: (text: string) => void;
  // The value is a reading of the last 6 hours the user has not touched.
  fromDiary: boolean;
  // R81.
  error: boolean;
  // R52: the fever chip is on and the field is empty.
  unmeasured: boolean;
  children?: ReactNode;
}) {
  return (
    <Glass as="section" className="flex flex-col gap-2.5 p-4">
      <label className="flex items-center justify-between gap-3">
        <span className="text-[15px] leading-[22px] font-semibold text-ink">
          Nhiệt độ vừa đo (°C)
        </span>
        <input
          inputMode="decimal"
          placeholder="Chưa đo"
          className="glass min-h-11 w-[124px] shrink-0 rounded-[16px] px-3 text-base text-ink tabular-nums placeholder:text-muted"
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
      </label>
      {fromDiary && (
        <p className="text-[13px] text-muted">
          Lấy từ nhật ký trong 6 giờ qua.
        </p>
      )}
      {error && (
        <p role="alert" className="text-[15px] text-danger">
          Nhiệt độ từ 30 đến 43°C, ví dụ 38,5.
        </p>
      )}
      {children}
      {unmeasured && (
        <p className="rounded-[14px] bg-warn-soft px-3 py-2 text-[13px] leading-[18px] font-semibold text-warn-ink">
          {FEVER_UNMEASURED}
        </p>
      )}
    </Glass>
  );
}
