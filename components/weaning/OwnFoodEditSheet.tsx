"use client";

import { useDeleteOwnFood, useUpdateOwnFood } from "@/lib/data/ownFoods";
import { ownFoodInput } from "@/lib/rules/ownFood";
import type { OwnFoodRow } from "@/lib/supabase/rows";
import { OwnFoodForm } from "./OwnFoodForm";

// Spec 2026-12-30 R41: "Món của nhà" for a food that is there already: filled
// in, with "Xóa món" under "Lưu món". No meal is touched by either: each keeps
// the copy it was logged with.
// A sheet of its own next to OwnFoodSheet: the meal sheets draw that one, and
// have no use for these two writes.
export function OwnFoodEditSheet({
  babyId,
  food,
  taken,
  onDone,
}: {
  babyId: string;
  food: OwnFoodRow;
  // The names of the other own foods this device knows.
  taken: readonly string[];
  // Saved, deleted, or closed.
  onDone: () => void;
}) {
  const update = useUpdateOwnFood(babyId);
  const remove = useDeleteOwnFood(babyId);
  return (
    <OwnFoodForm
      initial={ownFoodInput(food)}
      taken={taken}
      saving={update.isPending}
      deleting={remove.isPending}
      onSave={(input, onError) =>
        update.mutate(
          { id: food.id, input },
          { onSuccess: () => onDone(), onError },
        )
      }
      onDelete={(onError) =>
        remove.mutate(food.id, { onSuccess: () => onDone(), onError })
      }
      onClose={onDone}
    />
  );
}
