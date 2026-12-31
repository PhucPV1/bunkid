import { Icon } from "@/components/ui/Icon";
import type { MealLine } from "@/lib/rules/meal";
import { cx } from "@/lib/ui/cx";

const capitalised = (text: string) =>
  text.charAt(0).toLocaleUpperCase("vi") + text.slice(1);

// Spec 2026-12-30 R42, R72: the second line of a meal with foods, in Nhật ký
// and on the page Ăn dặm: what the bowl had or lacked, then the new foods. It
// sits inside a row that is a button: inline elements only. The line may wrap.
export function MealLineText({ line }: { line: MealLine }) {
  return (
    <span className="text-[13px] leading-[18px]">
      {line.verdict && (
        <span
          className={cx(
            "font-medium",
            line.verdict.tone === "good" ? "text-good" : "text-warn",
          )}
        >
          {line.verdict.tone === "good" && (
            <Icon
              name="check"
              size={14}
              strokeWidth={3}
              className="mr-1 inline-block"
            />
          )}
          {line.verdict.text}
        </span>
      )}
      {line.fresh && (
        <span className="text-muted">
          {line.verdict ? ` · ${line.fresh}` : capitalised(line.fresh)}
        </span>
      )}
    </span>
  );
}
