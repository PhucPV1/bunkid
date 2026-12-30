"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseMutationResult,
  type UseQueryResult,
} from "@tanstack/react-query";
import type { OwnFoodInput } from "@/lib/rules/ownFood";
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

// R17, R40: adds one food on the server. Online only, not through the outbox,
// like the medicine schedules: the screen keeps its button off without the
// network. The server's error is thrown as it is, so a name another phone has
// just taken can be told (R111).
// The new row is in the kept list before the caller's own onSuccess runs: who
// is told of the food finds it among the family's foods already. The list is
// then read again, and nobody waits for that.
export function useAddOwnFood(
  babyId: string,
): UseMutationResult<OwnFoodRow, unknown, OwnFoodInput> {
  const queryClient = useQueryClient();
  return useMutation<OwnFoodRow, unknown, OwnFoodInput>({
    mutationFn: async (input) => {
      const { data, error } = await supabase()
        .from("own_foods")
        .insert({ baby_id: babyId, ...input })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: (row) => {
      // A read that came back first may have the row already.
      queryClient.setQueryData<OwnFoodRow[]>(ownFoodsKey(babyId), (rows) => [
        ...(rows ?? []).filter((other) => other.id !== row.id),
        row,
      ]);
      void queryClient.invalidateQueries({ queryKey: ownFoodsKey(babyId) });
    },
  });
}
