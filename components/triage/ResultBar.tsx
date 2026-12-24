import { Icon } from "@/components/ui/Icon";

// The place, width and shadow of the tab bar; `shape` is one round row or two.
const bar = (shape: string) =>
  `glass-strong fixed inset-x-4 bottom-[max(calc(env(safe-area-inset-bottom)+10px),26px)] z-10 mx-auto flex max-w-md items-center gap-2 ${shape} p-1.5 shadow-[0_10px_30px_rgb(0_0_0/0.15)] in-data-[theme=dark]:shadow-[0_10px_30px_rgb(0_0_0/0.25)] in-data-[theme=night]:shadow-none print:hidden`;

const RESULT_BUTTON =
  "flex h-14 min-w-0 flex-1 items-center justify-center rounded-full bg-accent text-on-accent px-5 text-base font-semibold whitespace-nowrap";
// A locked button does not answer a press.
const PRESS = "transition-transform duration-[120ms] active:scale-[0.97]";

// Spec 2026-11-19 §6: in place of the tab bar while there is no result, with
// the same position, width and shadow.
export function ResultBar({
  count,
  locked,
  onSubmit,
  onNone,
}: {
  // Picked chips (the locked fever chip included) plus switches that are on.
  count: number;
  // Spec 2026-12-24 (lần 2) R7: no answer and no temperature yet, so "Xem kết
  // quả" does nothing and "không có dấu hiệu nào" has to be said out loud.
  locked: boolean;
  onSubmit: () => void;
  onNone: () => void;
}) {
  return (
    <div className={bar(locked ? "flex-wrap rounded-[28px]" : "rounded-full")}>
      <a
        href="tel:115"
        aria-label="Gọi cấp cứu 115"
        className="flex size-14 shrink-0 items-center justify-center rounded-full bg-danger-solid text-on-danger transition-transform duration-[120ms] active:scale-[0.97]"
      >
        <Icon name="phone" size={24} />
      </a>
      <button
        type="button"
        aria-disabled={locked ? "true" : undefined}
        onClick={locked ? undefined : onSubmit}
        className={
          locked ? `${RESULT_BUTTON} opacity-50` : `${RESULT_BUTTON} ${PRESS}`
        }
      >
        {count > 0 && !locked
          ? `Xem kết quả · đã chọn ${count}`
          : "Xem kết quả"}
      </button>
      {locked && (
        <button
          type="button"
          onClick={onNone}
          className="min-h-11 basis-full text-[15px] font-semibold text-accent-text"
        >
          Bé không có dấu hiệu nào ở trên
        </button>
      )}
    </div>
  );
}

// Spec 2026-12-24 (lần 2) R8: the bar under a red result.
export function RedCallBar() {
  return (
    <div className={bar("rounded-full")}>
      <a
        href="tel:115"
        className="flex h-14 min-w-0 flex-1 items-center justify-center gap-2 rounded-full bg-danger-solid px-5 text-base font-semibold whitespace-nowrap text-on-danger transition-transform duration-[120ms] active:scale-[0.97]"
      >
        <Icon name="phone" size={22} />
        <span>Gọi cấp cứu 115</span>
      </a>
    </div>
  );
}
