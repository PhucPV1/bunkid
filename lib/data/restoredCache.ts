import type { PersistedClient } from "@tanstack/react-query-persist-client";
import { STATS_WINDOWS, statsFetchSince } from "@/lib/rules/dailyStats";
import { vnDayRange } from "@/lib/rules/days";

type SavedQuery = PersistedClient["clientState"]["queries"][number];

const RANGE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

function firstPageOnly(query: SavedQuery): SavedQuery {
  const data = query.state.data;
  if (
    typeof data !== "object" ||
    data === null ||
    !("pages" in data && Array.isArray(data.pages)) ||
    !("pageParams" in data && Array.isArray(data.pageParams)) ||
    data.pages.length < 2
  )
    return query;
  const first = {
    pages: data.pages.slice(0, 1),
    pageParams: data.pageParams.slice(0, 1),
  };
  return { ...query, state: { ...query.state, data: first } };
}

// Spec 2026-12-26 (tăng tốc) R10–R12, R14: what the phone kept, less the log
// lists nobody will ask for again. React Query cannot do this itself: it counts
// gcTime from each start of the app, so a list with a day in its key stayed for
// good, and every tap on a log button rewrote all of them.
export function tidyRestored(
  client: PersistedClient,
  now: number,
): PersistedClient {
  const queries = client.clientState?.queries;
  if (!Array.isArray(queries)) return client;
  const statsSince = new Set<unknown>(
    STATS_WINDOWS.map((days) =>
      statsFetchSince(vnDayRange(new Date(now), days)),
    ),
  );
  const kept = queries.flatMap((query) => {
    const [table, , list, since] = query.queryKey;
    if (table !== "logs") return [query];
    if (list === "stats") return statsSince.has(since) ? [query] : [];
    if (list === "range")
      return now - query.state.dataUpdatedAt <= RANGE_MAX_AGE_MS ? [query] : [];
    if (list === "history") return [firstPageOnly(query)];
    return [query];
  });
  return { ...client, clientState: { ...client.clientState, queries: kept } };
}
