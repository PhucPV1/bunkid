import { Icon } from "@/components/ui/Icon";
import { cx } from "@/lib/ui/cx";

const TONE = { check: "text-good", alert: "text-warn" } as const;

// Spec 2026-12-30 R76, R77: lines of advice, one a row, each after its icon.
// The icon has no name of its own: the title above the list says what the
// lines are. No hook.
export function PointList({
  items,
  icon,
}: {
  items: readonly string[];
  icon: keyof typeof TONE;
}) {
  return (
    <ul className="glass overflow-hidden rounded-[22px]">
      {items.map((item) => (
        <li
          key={item}
          className="flex items-start gap-3 border-b border-line px-4 py-3 last:border-b-0"
        >
          <Icon
            name={icon}
            size={18}
            strokeWidth={2.4}
            className={cx("mt-px shrink-0", TONE[icon])}
          />
          <span className="text-[15px] leading-5 text-ink">{item}</span>
        </li>
      ))}
    </ul>
  );
}
