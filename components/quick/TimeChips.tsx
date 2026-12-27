import { Segmented } from "@/components/ui/Segmented";
import { TIME_CHIPS, type TimeChip } from "@/lib/rules/timeChips";
import {
  momentDay,
  pickDay,
  timeOf,
  typeTime,
  type TypedMoment,
} from "@/lib/rules/typedTime";
import { ClockInput } from "./ClockInput";
import { DayLine } from "./DayLine";
import { FIELD_LABEL } from "./styles";

// Spec 2026-11-19 §5.1: "Lúc nào?" as four equal segments, nothing to scroll.
// Spec 2026-12-27 R20: "Giờ khác" is a time of day; its day follows.
export function TimeChips({
  chip,
  custom,
  onChip,
  onCustom,
}: {
  chip: TimeChip;
  custom: TypedMoment;
  onChip: (next: TimeChip) => void;
  onCustom: (next: TypedMoment) => void;
}) {
  return (
    <div className="flex flex-col gap-2">
      <span className={FIELD_LABEL}>Lúc nào?</span>
      <Segmented
        label="Lúc nào?"
        options={TIME_CHIPS}
        value={chip}
        onChange={onChip}
      />
      {chip === "custom" && (
        <>
          <ClockInput
            aria-label="Chọn giờ"
            value={timeOf(custom.text)}
            onChange={(time) => onCustom(typeTime(custom, time, new Date()))}
          />
          <DayLine
            day={momentDay(custom)}
            now={new Date()}
            onPick={(day) => onCustom(pickDay(custom, day))}
          />
        </>
      )}
    </div>
  );
}
