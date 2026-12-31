import { ArtIcon } from "@/components/ui/ArtIcon";
import { Button } from "@/components/ui/Button";
import { CATEGORIES, CATEGORY_CHIP } from "@/lib/ui/categories";
import { cx } from "@/lib/ui/cx";

// Spec 2026-12-30 R60: the card on Hôm nay that asks, in the day after a meal
// with a new food, whether anything was odd. "Không có gì" puts it away on
// this device; "Ghi phản ứng" opens the sheet with the foods of that meal.
// It is often the first card of the page and then lies over the foot of the
// scene, like the status card: the thin glass would leave its small line under
// 4.5:1 in Tối and Ban đêm.
export function ReactionAskCard({
  title,
  sub,
  onNothing,
  onReaction,
}: {
  title: string;
  sub: string;
  onNothing: () => void;
  onReaction: () => void;
}) {
  const { art, token } = CATEGORIES.solids;
  return (
    <section className="glass-strong flex flex-col gap-3 rounded-[26px] p-4">
      <div className="flex items-start gap-3">
        <span
          className={cx(
            "flex size-10 shrink-0 items-center justify-center rounded-full",
            CATEGORY_CHIP[token],
          )}
        >
          <ArtIcon name={art} size={26} />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <h2 className="text-base leading-[22px] font-bold text-balance text-ink">
            {title}
          </h2>
          <p className="text-[13px] leading-[18px] text-muted">{sub}</p>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Button variant="secondary" size="md" onClick={() => onNothing()}>
          Không có gì
        </Button>
        <Button size="md" onClick={() => onReaction()}>
          Ghi phản ứng
        </Button>
      </div>
    </section>
  );
}
