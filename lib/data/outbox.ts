"use client";

import { notifyManager, type QueryClient } from "@tanstack/react-query";
import type {
  EpisodeRow,
  GrowthRow,
  LogRow,
  MilestoneRow,
  VaccineDoseRow,
} from "@/lib/supabase/rows";
import { localDb } from "./localDb";
import {
  applyDoseChange,
  applyEpisodeChange,
  applyGrowthChange,
  applyMilestoneChange,
  applyToCache,
  isHeld,
  logPlaces,
  overlayPending,
  overlayPendingDoses,
  overlayPendingEpisodes,
  overlayPendingGrowth,
  overlayPendingMilestones,
  putLogBack,
  type LogPlace,
  type OutboxEntry,
} from "./outboxCore";
import { flushRequests } from "./outboxEvents";

export type LogChange = Pick<
  OutboxEntry,
  "op" | "rowId" | "babyId" | "userId" | "row"
>;

let lastCreatedAt = 0;

// Strictly increasing, so a stop and a start queued in the same millisecond keep
// their order; seeded from the outbox so a clock that moved back after a reload
// cannot sort a new entry before older ones.
async function nextCreatedAt(): Promise<number> {
  const newest = await localDb().outbox.orderBy("createdAt").last();
  lastCreatedAt = Math.max(
    Date.now(),
    lastCreatedAt + 1,
    (newest?.createdAt ?? 0) + 1,
  );
  return lastCreatedAt;
}

// Saves the entry on the device, shows its change at once in every cached
// list and asks for a flush. Resolves to where the row sat before the change.
async function queueLogEntry(
  queryClient: QueryClient,
  entry: OutboxEntry,
): Promise<LogPlace[]> {
  await localDb().outbox.add(entry);
  const queryKey = ["logs", entry.babyId];
  // A refetch already in flight would overwrite the optimistic change below.
  await queryClient.cancelQueries({ queryKey });
  const places = logPlaces(
    queryClient.getQueriesData({ queryKey }),
    entry.rowId,
  );
  const nowIso = new Date().toISOString();
  // Spec 2026-12-26 (tăng tốc) R13: a change made here is not a load, so each
  // list keeps the time the server last answered for it.
  notifyManager.batch(() => {
    for (const query of queryClient.getQueryCache().findAll({ queryKey }))
      queryClient.setQueryData(
        query.queryKey,
        (data: unknown) => applyToCache(data, entry, nowIso),
        { updatedAt: query.state.dataUpdatedAt },
      );
  });
  flushRequests.emit();
  return places;
}

export async function enqueueLogChange(
  queryClient: QueryClient,
  change: LogChange,
): Promise<void> {
  await queueLogEntry(queryClient, {
    ...change,
    id: crypto.randomUUID(),
    table: "logs",
    createdAt: await nextCreatedAt(),
    attempts: 0,
  });
}

// Spec 2026-12-24 (lần 2) R75: how long a deleted log can be taken back.
export const DELETE_HOLD_MS = 5000;

// What "Hoàn tác" needs to take a held delete back (R76).
export type HeldDelete = {
  entryId: string;
  babyId: string;
  // Epoch ms: the flush leaves the entry alone until then.
  holdUntil: number;
  places: LogPlace[];
};

// R74, R75: a delete that waits DELETE_HOLD_MS in the outbox before it may be
// sent. The row leaves every cached list at once, like any queued delete, and
// stays hidden over fresh loads (withPending) for as long as the entry waits;
// the app being closed meanwhile changes nothing (R84).
export async function enqueueHeldDelete(
  queryClient: QueryClient,
  change: Pick<OutboxEntry, "rowId" | "babyId" | "userId">,
): Promise<HeldDelete> {
  const holdUntil = Date.now() + DELETE_HOLD_MS;
  const entry: OutboxEntry = {
    ...change,
    id: crypto.randomUUID(),
    table: "logs",
    op: "delete",
    row: null,
    createdAt: await nextCreatedAt(),
    attempts: 0,
    holdUntil,
  };
  const places = await queueLogEntry(queryClient, entry);
  return { entryId: entry.id, babyId: change.babyId, holdUntil, places };
}

// R76: takes a held delete back. True when the entry was still held: it is
// gone from the outbox, nothing was or will be sent, and the row is back, as
// it was, in every list it was in, network or not. False when its time had
// come (it may have been sent already): nothing is changed.
export async function cancelHeldDelete(
  queryClient: QueryClient,
  held: HeldDelete,
): Promise<boolean> {
  const db = localDb();
  // One transaction, and the clock read inside it: a flush that reads the
  // queue after this either finds the entry gone, or read its own clock
  // earlier than this one (see flushOutbox), so it never sends an entry
  // that was taken back.
  const taken = await db.transaction("rw", db.outbox, async () => {
    const entry = await db.outbox.get(held.entryId);
    if (!entry || !isHeld(entry, Date.now())) return false;
    await db.outbox.delete(held.entryId);
    return true;
  });
  if (!taken) return false;
  const queryKey = ["logs", held.babyId];
  // A load that started while the delete was queued comes back without the row.
  await queryClient.cancelQueries({ queryKey });
  for (const place of held.places)
    queryClient.setQueryData(place.key, (data: unknown) =>
      putLogBack(data, place),
    );
  // A list first loaded during the hold never had the row: load anew.
  void queryClient.invalidateQueries({ queryKey });
  return true;
}

// R75: the toast of a held delete was replaced before its time, so there is
// no "Hoàn tác" to press any more: the hold ends now and a flush is asked for.
export async function releaseHold(entryId: string): Promise<void> {
  const now = Date.now();
  await localDb()
    .outbox.where("id")
    .equals(entryId)
    .modify((entry) => {
      if (isHeld(entry, now)) entry.holdUntil = now;
    });
  flushRequests.emit();
}

export async function withPending(
  babyId: string,
  rows: LogRow[],
  inRange: (row: LogRow) => boolean,
): Promise<LogRow[]> {
  try {
    const entries = await localDb()
      .outbox.where("babyId")
      .equals(babyId)
      .toArray();
    return overlayPending(rows, entries, inRange, new Date().toISOString());
  } catch {
    return rows;
  }
}

export type DoseChange = Pick<OutboxEntry, "babyId" | "userId"> & {
  op: "upsert" | "insert" | "delete";
  code: string;
  doseNo: number;
  marks?: Record<string, unknown>;
};

export const vaccineDosesKey = (babyId: string) =>
  ["vaccine-doses", babyId] as const;

export async function enqueueDoseChange(
  queryClient: QueryClient,
  change: DoseChange,
): Promise<void> {
  const entry: OutboxEntry = {
    id: crypto.randomUUID(),
    table: "vaccine_doses",
    op: change.op,
    rowId: `${change.code}#${change.doseNo}`,
    babyId: change.babyId,
    userId: change.userId,
    row: { vaccine_code: change.code, dose_no: change.doseNo, ...change.marks },
    createdAt: await nextCreatedAt(),
    attempts: 0,
  };
  await localDb().outbox.add(entry);
  const key = vaccineDosesKey(change.babyId);
  await queryClient.cancelQueries({ queryKey: key });
  const nowIso = new Date().toISOString();
  queryClient.setQueryData<VaccineDoseRow[]>(key, (rows) =>
    rows ? applyDoseChange(rows, entry, nowIso) : rows,
  );
  flushRequests.emit();
}

export async function withPendingDoses(
  babyId: string,
  rows: VaccineDoseRow[],
): Promise<VaccineDoseRow[]> {
  try {
    const entries = await localDb()
      .outbox.where("babyId")
      .equals(babyId)
      .toArray();
    return overlayPendingDoses(rows, entries, new Date().toISOString());
  } catch {
    return rows;
  }
}

export type GrowthChange = Pick<
  OutboxEntry,
  "rowId" | "babyId" | "userId" | "row"
> & { op: "insert" | "update" | "delete" };

export const growthKey = (babyId: string) => ["growth", babyId] as const;

export async function enqueueGrowthChange(
  queryClient: QueryClient,
  change: GrowthChange,
): Promise<void> {
  const entry: OutboxEntry = {
    ...change,
    id: crypto.randomUUID(),
    table: "growth",
    createdAt: await nextCreatedAt(),
    attempts: 0,
  };
  await localDb().outbox.add(entry);
  const key = growthKey(change.babyId);
  await queryClient.cancelQueries({ queryKey: key });
  const nowIso = new Date().toISOString();
  queryClient.setQueryData<GrowthRow[]>(key, (rows) =>
    rows ? applyGrowthChange(rows, entry, nowIso) : rows,
  );
  flushRequests.emit();
}

export async function withPendingGrowth(
  babyId: string,
  rows: GrowthRow[],
): Promise<GrowthRow[]> {
  try {
    const entries = await localDb()
      .outbox.where("babyId")
      .equals(babyId)
      .toArray();
    return overlayPendingGrowth(rows, entries, new Date().toISOString());
  } catch {
    return rows;
  }
}

export type MilestoneChange = Pick<OutboxEntry, "babyId" | "userId"> & {
  op: "upsert" | "delete";
  code: string;
  marks?: { achieved_on: string; note: string | null; photo_id: string | null };
};

export const milestonesKey = (babyId: string) =>
  ["milestones", babyId] as const;

export async function enqueueMilestoneChange(
  queryClient: QueryClient,
  change: MilestoneChange,
): Promise<void> {
  const entry: OutboxEntry = {
    id: crypto.randomUUID(),
    table: "milestones_achieved",
    op: change.op,
    rowId: change.code,
    babyId: change.babyId,
    userId: change.userId,
    row: { milestone_code: change.code, ...change.marks },
    createdAt: await nextCreatedAt(),
    attempts: 0,
  };
  await localDb().outbox.add(entry);
  const key = milestonesKey(change.babyId);
  await queryClient.cancelQueries({ queryKey: key });
  const nowIso = new Date().toISOString();
  queryClient.setQueryData<MilestoneRow[]>(key, (rows) =>
    rows ? applyMilestoneChange(rows, entry, nowIso) : rows,
  );
  flushRequests.emit();
}

export async function withPendingMilestones(
  babyId: string,
  rows: MilestoneRow[],
): Promise<MilestoneRow[]> {
  try {
    const entries = await localDb()
      .outbox.where("babyId")
      .equals(babyId)
      .toArray();
    return overlayPendingMilestones(rows, entries, new Date().toISOString());
  } catch {
    return rows;
  }
}

// The caches refreshed after a flush that sent or dropped something: fresh
// server rows take the place of the optimistic ones. This is also what rolls
// back a change the server refused (spec §9) and drops temporary rows.
export const REFRESH_AFTER_FLUSH = [
  ["logs"],
  ["first-log"],
  // Spec 2026-12-30 R28: when the baby's first meal started.
  ["first-solids"],
  ["vaccine-doses"],
  ["growth"],
  ["milestones"],
  ["illness-episodes"],
] as const;

// Spec 2026-11-26 §4.2: illness episodes, by row id like growth.
export type EpisodeChange = Pick<
  OutboxEntry,
  "rowId" | "babyId" | "userId" | "row"
> & { op: "insert" | "update" | "delete" };

export const episodesKey = (babyId: string) =>
  ["illness-episodes", babyId] as const;

export async function enqueueEpisodeChange(
  queryClient: QueryClient,
  change: EpisodeChange,
): Promise<void> {
  const entry: OutboxEntry = {
    ...change,
    id: crypto.randomUUID(),
    table: "illness_episodes",
    createdAt: await nextCreatedAt(),
    attempts: 0,
  };
  await localDb().outbox.add(entry);
  const key = episodesKey(change.babyId);
  await queryClient.cancelQueries({ queryKey: key });
  const nowIso = new Date().toISOString();
  queryClient.setQueryData<EpisodeRow[]>(key, (rows) =>
    rows ? applyEpisodeChange(rows, entry, nowIso) : rows,
  );
  flushRequests.emit();
}

export async function withPendingEpisodes(
  babyId: string,
  rows: EpisodeRow[],
): Promise<EpisodeRow[]> {
  try {
    const entries = await localDb()
      .outbox.where("babyId")
      .equals(babyId)
      .toArray();
    return overlayPendingEpisodes(rows, entries, new Date().toISOString());
  } catch {
    return rows;
  }
}
