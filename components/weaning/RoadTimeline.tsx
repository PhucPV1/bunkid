import { TimelineNode } from "@/components/milestones/MilestoneTimeline";
import { Icon } from "@/components/ui/Icon";
import type { RoadStep } from "@/lib/rules/weaningRoad";
import { cx } from "@/lib/ui/cx";
import { PointList } from "./PointList";

const HEAD = "flex min-h-11 w-full items-center gap-2 text-left";

// Spec 2026-12-30 R77, R118: the stages of weaning as a vertical timeline, in
// the frame of MilestoneTimeline. A stage with no items has nothing to open:
// its head is no button and has no arrow. The node is hidden from screen
// readers, so aria-current says which stage is the baby's. No hook, so tests
// can walk the tree.
export function RoadTimeline({
  steps,
  openId,
  onToggle,
}: {
  steps: RoadStep[];
  openId: string | null;
  onToggle: (id: string) => void;
}) {
  return (
    <ol className="flex flex-col">
      {steps.map(({ stage, kind }) => {
        const open = stage.id === openId;
        const listId = `road-${stage.id}`;
        const name = (
          <span className="flex min-w-0 flex-1 flex-col">
            <span
              className={cx(
                "text-base font-bold",
                kind === "later" ? "text-muted" : "text-ink",
              )}
            >
              {stage.title}
            </span>
            <span className="text-[13px] text-muted">{stage.summary}</span>
          </span>
        );
        return (
          <li
            key={stage.id}
            aria-current={kind === "current" ? "step" : undefined}
            className="flex gap-3"
          >
            <div className="flex w-7 shrink-0 flex-col items-center">
              <TimelineNode kind={kind} label={stage.mark} />
              <span aria-hidden="true" className="w-0.5 flex-1 bg-ink/15" />
            </div>
            <div className="flex min-w-0 flex-1 flex-col gap-2 pb-3.5">
              {stage.items.length === 0 ? (
                <div className={HEAD}>{name}</div>
              ) : (
                <button
                  type="button"
                  aria-expanded={open}
                  aria-controls={listId}
                  onClick={() => onToggle(stage.id)}
                  className={HEAD}
                >
                  {name}
                  <Icon
                    name={open ? "chevronUp" : "chevronDown"}
                    size={18}
                    className="shrink-0 text-muted"
                  />
                </button>
              )}
              {open && (
                <div id={listId}>
                  <PointList items={stage.items} icon="check" />
                </div>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
