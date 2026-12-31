"use client";

import { useMemo, useState } from "react";
import { useQuickActions } from "@/components/actions/QuickActions";
import { ErrorCard } from "@/components/ui/ErrorCard";
import { ListGroup, ListRow } from "@/components/ui/ListGroup";
import { NeedsNetwork, waitingForNetwork } from "@/components/ui/NeedsNetwork";
import { PageHeader } from "@/components/ui/PageHeader";
import { Skeleton } from "@/components/ui/Skeleton";
import { WEANING } from "@/lib/content/weaning";
import { toVietnameseError } from "@/lib/data/errors";
import { useOwnFoods } from "@/lib/data/ownFoods";
import { useWeaningLogs } from "@/lib/data/weaning";
import { backFor } from "@/lib/nav";
import { foodKey } from "@/lib/rules/logDetails";
import {
  allergenRows,
  bookChoice,
  bookRows,
  foodFacts,
} from "@/lib/rules/triedFoods";
import { triedCount } from "@/lib/rules/weaningHistory";
import type { Baby, OwnFoodRow } from "@/lib/supabase/rows";
import { FoodPopup } from "./FoodPopup";
import { OwnFoodEditSheet } from "./OwnFoodEditSheet";
import { AllergenList, BookRows } from "./TriedFoods";

const H2 = "mx-1 text-xl leading-[26px] font-bold text-ink";

// Spec 2026-12-30 R50–R54: the page Bé đã thử where the phase is open, which
// TriedPage has asked: how the nine groups of common allergens went, the way
// to the baby's allergy profile, and every food by food group.
// R115, R123: the whole-life list of Ăn dặm is all the page waits for. Without
// the family's own foods it is drawn all the same, with those its meals name.
// R54: a tap on a food opens its popup. From there its reaction can be written
// down, once the baby has had it, and a food still in the family's list can be
// changed.
export function TriedScreen({ baby }: { baby: Baby }) {
  const { openReaction } = useQuickActions();
  const logs = useWeaningLogs(baby.id, true);
  const own = useOwnFoods(baby.id, true);
  const meals = logs.data;
  const ownFoods = own.data;
  // Worked out once for each list: the first may hold a few thousand logs.
  const book = useMemo(
    () =>
      meals && {
        count: triedCount(meals).text,
        allergens: allergenRows(meals, ownFoods ?? []),
        rows: bookRows(meals, ownFoods ?? []),
      },
    [meals, ownFoods],
  );

  // The key of the food whose popup is open, not what it says: a reaction
  // written down from there is in the list at once, and the popup reads it.
  const [picked, setPicked] = useState<string | null>(null);
  const food = book?.rows
    .flatMap((row) => row.foods)
    .find((one) => one.key === picked);
  const facts = food && meals && foodFacts(food.key, meals, baby.name);
  const listed = ownFoods?.find((row) => foodKey({ own: row.id }) === picked);
  // R41: the food being changed, as it was when its sheet opened: the sheet
  // stays with what is typed in it, whatever becomes of the list meanwhile.
  const [edited, setEdited] = useState<OwnFoodRow | null>(null);

  return (
    <main className="mx-auto flex max-w-md flex-col gap-[22px] px-4 pt-2">
      <PageHeader
        title="Bé đã thử"
        subtitle={book?.count}
        back={backFor("/an-dam/da-thu")}
      />
      {book ? (
        <>
          <section className="flex flex-col gap-2.5">
            <h2 className={H2}>Nhóm dễ dị ứng</h2>
            <AllergenList rows={book.allergens} />
            <p className="px-1 text-[13px] leading-[18px] text-muted">
              {WEANING.allergenNote}
            </p>
            <ListGroup>
              <ListRow
                label="Hồ sơ dị ứng"
                detail={baby.allergies?.trim() || "Chưa ghi"}
                // R52: from there the back button leads here again.
                href="/khan-cap?tu=da-thu"
              />
            </ListGroup>
          </section>
          <section className="flex flex-col gap-3.5">
            <h2 className={H2}>Theo nhóm chất</h2>
            <BookRows rows={book.rows} onPick={setPicked} />
          </section>
          {food && facts && (
            <FoodPopup
              name={food.name}
              facts={facts}
              // The popup goes in the same tap that opens a sheet: both are
              // modal dialogs, and the popup would stay on top.
              onReaction={
                facts.tried
                  ? () => {
                      setPicked(null);
                      openReaction({ food: bookChoice(food) });
                    }
                  : null
              }
              onEdit={
                listed
                  ? () => {
                      setPicked(null);
                      setEdited(listed);
                    }
                  : null
              }
              onClose={() => setPicked(null)}
            />
          )}
        </>
      ) : waitingForNetwork(logs) ? (
        <NeedsNetwork what="các món bé đã thử" />
      ) : logs.isError ? (
        <ErrorCard
          message={toVietnameseError(logs.error)}
          onRetry={() => void logs.refetch()}
        />
      ) : (
        <div className="flex flex-col gap-2.5">
          <Skeleton className="h-[468px] rounded-[22px]" />
          <Skeleton className="h-[52px] rounded-[22px]" />
        </div>
      )}
      {edited && (
        <OwnFoodEditSheet
          babyId={baby.id}
          food={edited}
          taken={(ownFoods ?? [])
            .filter((row) => row.id !== edited.id)
            .map((row) => row.name)}
          onDone={() => setEdited(null)}
        />
      )}
    </main>
  );
}
