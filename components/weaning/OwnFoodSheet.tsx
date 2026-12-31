"use client";

import { useAddOwnFood } from "@/lib/data/ownFoods";
import type { OwnFoodRow } from "@/lib/supabase/rows";
import { OwnFoodForm } from "./OwnFoodForm";

// Spec 2026-12-30 R39, R40: the screen "Món của nhà", where a food of the
// family's own (a bought cereal, a home dish) is declared once. A name another
// phone has just taken is said like one this device knows (R111). Once saved,
// the new row goes to whoever opened the screen, who takes it from there.
export function OwnFoodSheet({
  babyId,
  taken,
  onSaved,
  onClose,
}: {
  babyId: string;
  // The names of the own foods this device knows.
  taken: readonly string[];
  onSaved: (row: OwnFoodRow) => void;
  onClose: () => void;
}) {
  const add = useAddOwnFood(babyId);
  return (
    <OwnFoodForm
      taken={taken}
      saving={add.isPending}
      onSave={(food, onError) =>
        add.mutate(food, { onSuccess: (row) => onSaved(row), onError })
      }
      onClose={onClose}
    />
  );
}
