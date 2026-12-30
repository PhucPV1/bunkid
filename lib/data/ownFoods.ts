"use client";

import { useQuery, type UseQueryResult } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase/client";
import type { OwnFoodRow } from "@/lib/supabase/rows";

// Spec 2026-12-30 R16, R17: the foods of the family's own (a bought cereal, a
// home dish), one list for each baby. Every query that holds data is copied to
// the device, so the list is there to read while offline.
export const ownFoodsKey = (babyId: string) => ["own-foods", babyId] as const;

// Not read page by page: a baby has a few dozen of them at most. In the order
// they were added; whoever shows them sorts them by name.
export async function fetchOwnFoods(babyId: string): Promise<OwnFoodRow[]> {
  const { data, error } = await supabase()
    .from("own_foods")
    .select("*")
    .eq("baby_id", babyId)
    .order("created_at");
  if (error) throw error;
  return data;
}

// Fresh for a minute, like the medicine schedules, and not listened to: a food
// added on another phone is seen at the next read.
export function useOwnFoods(
  babyId: string,
  enabled: boolean,
): UseQueryResult<OwnFoodRow[]> {
  return useQuery({
    queryKey: ownFoodsKey(babyId),
    queryFn: () => fetchOwnFoods(babyId),
    staleTime: 60_000,
    enabled,
  });
}
