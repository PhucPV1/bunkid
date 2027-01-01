import { Icon } from "@/components/ui/Icon";
import { cx } from "@/lib/ui/cx";

// The place, width and shadow of the tab bar; `shape` is its corners, its
// padding and whether it has one row or two.
const bar = (shape: string) =>
  `glass-strong fixed inset-x-4 bottom-[max(calc(env(safe-area-inset-bottom)+10px),26px)] z-10 mx-auto flex max-w-md items-center ${shape} shadow-[0_10px_30px_rgb(0_0_0/0.15)] in-data-[theme=dark]:shadow-[0_10px_30px_rgb(0_0_0/0.25)] in-data-[theme=night]:shadow-none print:hidden`;

const PRESS =
  "transition-transform duration-[120ms] active:transform-[scale(0.97)]";

// Spec 2026-12-24 (lần 2) R56: the bar of a step, in the tab bar's place. The
// round 115 button and the main button; under them, on every step but the
// last, the text button that goes straight to the result.
export function StepBar({
  main,
  skip,
  onMain,
  onSkip,
}: {
  main: string;
  // Null on the last step, where the main button gives the result. R57:
  // locked, the text button does nothing.
  skip: { label: string; locked: boolean } | null;
  onMain: () => void;
  onSkip: () => void;
}) {
  return (
    <div
      className={bar(
        skip
          ? "flex-wrap gap-2.5 rounded-[28px] p-2"
          : "gap-2.5 rounded-full p-2",
      )}
    >
      <a
        href="tel:115"
        aria-label="Gọi cấp cứu 115"
        className={`flex size-[50px] shrink-0 items-center justify-center rounded-full bg-danger-solid text-on-danger ${PRESS}`}
      >
        <Icon name="phone" size={22} />
      </a>
      <button
        type="button"
        onClick={onMain}
        className={`flex h-[50px] min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full bg-accent px-4 text-base font-semibold whitespace-nowrap text-on-accent ${PRESS}`}
      >
        {main}
        {skip && <Icon name="chevronRight" size={18} strokeWidth={2.4} />}
      </button>
      {skip && (
        <button
          type="button"
          aria-disabled={skip.locked ? "true" : undefined}
          onClick={skip.locked ? undefined : onSkip}
          className={cx(
            "min-h-11 basis-full text-[15px] font-semibold text-accent-text",
            skip.locked && "opacity-50",
          )}
        >
          {skip.label}
        </button>
      )}
    </div>
  );
}

// Spec 2026-12-24 (lần 2) R61: the bar under a red result.
export function RedCallBar() {
  return (
    <div className={bar("gap-2 rounded-full p-1.5")}>
      <a
        href="tel:115"
        className={`flex h-14 min-w-0 flex-1 items-center justify-center gap-2 rounded-full bg-danger-solid px-5 text-base font-semibold whitespace-nowrap text-on-danger ${PRESS}`}
      >
        <Icon name="phone" size={22} />
        <span>Gọi cấp cứu 115</span>
      </a>
    </div>
  );
}
