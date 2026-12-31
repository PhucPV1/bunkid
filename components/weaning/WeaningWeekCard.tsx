import { Fragment } from "react";
import { Icon } from "@/components/ui/Icon";
import { StatusChip } from "@/components/ui/StatusChip";
import { foodGroupName } from "@/lib/content/foods";
import { weekdayShort } from "@/lib/rules/days";
import { FOOD_GROUPS, type FoodGroup } from "@/lib/rules/weaning";
import {
  type WeaningChip,
  type WeaningWeek,
  weekChips,
} from "@/lib/rules/weaningDays";
import { FOOD_GROUP_DOT } from "@/lib/ui/categories";
import { cx } from "@/lib/ui/cx";

const ROW_NAME = "text-[13px] leading-[18px] font-semibold text-ink";
const CELL = "flex justify-center";

// R73: a dot in the colour of the group on a day that had it, a ring on a day
// that did not: neither reads by colour alone.
function GroupMark({ group, has }: { group: FoodGroup; has: boolean }) {
  return (
    <span
      role="img"
      aria-label={has ? "có" : "không có"}
      className={
        has
          ? cx("size-[18px] rounded-full", FOOD_GROUP_DOT[group])
          : "size-[18px] rounded-full border-2 border-muted"
      }
    />
  );
}

function Total({
  title,
  detail,
  chip,
}: {
  title: string;
  detail: string;
  chip: WeaningChip;
}) {
  return (
    <div className="flex items-center gap-2">
      <div className="flex min-w-0 flex-1 flex-col">
        <p className="text-[15px] leading-5 font-semibold text-ink">{title}</p>
        <p className="text-[13px] leading-[18px] text-muted">{detail}</p>
      </div>
      <StatusChip tone={chip.tone}>{chip.text}</StatusChip>
    </div>
  );
}

// Spec 2026-12-30 R73, R74: the title "7 ngày qua" and the card under it: the
// seven full days before today by the four food groups, then how many of the
// days that count had all four, and how many had meat, fish or egg. A day
// that does not count (no meal with foods, or a learning day) is left blank.
export function WeaningWeekCard({ week }: { week: WeaningWeek }) {
  const { days, counted, full, animal } = week;
  const chips = weekChips(week);
  return (
    <section className="flex flex-col gap-2.5">
      <h2 className="mx-1 text-xl leading-[26px] font-bold text-ink">
        7 ngày qua
      </h2>
      <div className="glass flex flex-col gap-3.5 rounded-[26px] p-4">
        <div className="grid grid-cols-[78px_repeat(7,minmax(0,1fr))] items-center gap-y-2.5">
          <span />
          {days.map(({ day }) => (
            <span
              key={day}
              className="text-center text-xs leading-4 font-semibold text-muted"
            >
              {weekdayShort(day)}
            </span>
          ))}
          {FOOD_GROUPS.map((group) => (
            <Fragment key={group}>
              <span className={ROW_NAME}>{foodGroupName(group)}</span>
              {days.map((day) => (
                <div key={day.day} className={CELL}>
                  {day.counted && (
                    <GroupMark group={group} has={day.groups.includes(group)} />
                  )}
                </div>
              ))}
            </Fragment>
          ))}
          <span className={ROW_NAME}>Đủ 4 nhóm</span>
          {days.map((day) => (
            <div key={day.day} className={CELL}>
              {day.counted &&
                (day.groups.length === FOOD_GROUPS.length ? (
                  <Icon
                    name="check"
                    size={16}
                    strokeWidth={3}
                    className="text-good"
                  />
                ) : (
                  <span className="text-[13px] leading-4 text-muted">–</span>
                ))}
            </div>
          ))}
        </div>
        <div className="h-px bg-line" />
        {chips ? (
          <>
            <Total
              title="Đủ 4 nhóm"
              detail={`${full} trên ${counted} ngày có ghi`}
              chip={chips.full}
            />
            <Total
              title="Thịt, cá, trứng"
              detail={`${animal} trên ${counted} ngày có ghi · nên mỗi ngày`}
              chip={chips.animal}
            />
          </>
        ) : (
          <p className="text-[13px] leading-[18px] text-muted">
            Chưa đủ dữ liệu 7 ngày.
          </p>
        )}
      </div>
    </section>
  );
}
