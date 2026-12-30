import type { PersistedClient } from "@tanstack/react-query-persist-client";
import { describe, expect, it } from "vitest";
import { tidyRestored } from "./restoredCache";

// 10:00 on 26/12/2026 in Vietnam.
const NOW = Date.parse("2026-12-26T03:00:00.000Z");
const DAY = 86_400_000;

type Query = PersistedClient["clientState"]["queries"][number];
const query = (
  queryKey: readonly unknown[],
  data: unknown = [],
  dataUpdatedAt = NOW,
) =>
  ({
    queryKey,
    queryHash: JSON.stringify(queryKey),
    state: { data, dataUpdatedAt, status: "success" },
  }) as unknown as Query;
const saved = (...queries: Query[]): PersistedClient => ({
  timestamp: NOW,
  buster: "1",
  clientState: { queries, mutations: [] },
});
const keys = (client: PersistedClient) =>
  client.clientState.queries.map((item) => item.queryKey);

// Spec 2026-12-26 (tăng tốc) R10–R12, R14 (T6).
describe("tidyRestored", () => {
  it("R10: keeps only today's two windows of the stats lists", () => {
    const seven = ["logs", "b1", "stats", "2026-12-18T17:00:00.000Z"];
    const fourteen = ["logs", "b1", "stats", "2026-12-11T17:00:00.000Z"];
    const yesterday = [
      ["logs", "b1", "stats", "2026-12-17T17:00:00.000Z"],
      ["logs", "b1", "stats", "2026-12-10T17:00:00.000Z"],
    ];
    const client = saved(
      query(seven),
      ...yesterday.map((key) => query(key)),
      query(fourteen),
    );
    expect(keys(tidyRestored(client, NOW))).toEqual([seven, fourteen]);
  });

  it("R10: the day is Vietnam's, also between midnight there and midnight UTC", () => {
    // 00:30 on 27/12 in Vietnam.
    const now = Date.parse("2026-12-26T17:30:00.000Z");
    const today = ["logs", "b1", "stats", "2026-12-19T17:00:00.000Z"];
    const before = ["logs", "b1", "stats", "2026-12-18T17:00:00.000Z"];
    expect(keys(tidyRestored(saved(query(before), query(today)), now))).toEqual(
      [today],
    );
  });

  it("R11: drops a range last loaded more than 7 days ago", () => {
    const range = (from: string, age: number) =>
      query(["logs", "b1", "range", from, "open"], [], NOW - age);
    const client = saved(
      range("a", 0),
      range("b", 7 * DAY),
      range("c", 7 * DAY + 1),
    );
    expect(keys(tidyRestored(client, NOW)).map((key) => key[3])).toEqual([
      "a",
      "b",
    ]);
  });

  it("R12: Nhật ký starts again from its first page", () => {
    const history = query(["logs", "b1", "history"], {
      pages: [["new"], ["old"], ["older"]],
      pageParams: [0, 1, 2],
    });
    const [kept] = tidyRestored(saved(history), NOW).clientState.queries;
    expect(kept.state.data).toEqual({ pages: [["new"]], pageParams: [0] });
    expect(kept.state.dataUpdatedAt).toBe(NOW);
    expect(kept.queryHash).toBe(history.queryHash);
  });

  it("R14: leaves everything else as it was, however old", () => {
    const old = NOW - 30 * DAY;
    const others = [
      query(["family-context", "u1"], { baby: { id: "b1" } }, old),
      query(["logs", "b1"], [{ id: "a" }], old),
      query(["first-log", "b1"], "2026-08-01T00:00:00.000Z", old),
      query(["who", "wfa", "male"], { rows: [] }, old),
      query(["illness-episodes", "b1"], [], old),
    ];
    const client = saved(...others);
    const tidied = tidyRestored(client, NOW);
    expect(tidied.clientState.queries).toEqual(others);
    expect(tidied).toMatchObject({ timestamp: NOW, buster: "1" });
  });

  // Spec 2026-12-30 R18, A4: the whole-life list of Ăn dặm is there again at
  // the next start of the app, so the sheet has its tags before the server answers.
  it("B2a G1: the list of every solids and reaction log is kept as it was, however old", () => {
    const list = [
      { id: "m1", type: "solids" },
      { id: "r1", type: "reaction" },
    ];
    const kept = query(["logs", "b1", "weaning"], list, NOW - 30 * DAY);
    const tidied = tidyRestored(saved(kept), NOW);
    expect(tidied.clientState.queries).toEqual([kept]);
    expect(tidied.clientState.queries[0].state.data).toBe(list);
  });

  // Spec 2026-12-30 R17: the family's own foods are there to read while
  // offline, also at the next start of the app.
  it("B3 G7: the list of the family's own foods is kept as it was, however old", () => {
    const list = [
      {
        id: "0b9d8f6e-3c2a-4e1b-9a7d-5f4c3b2a1e01",
        baby_id: "b1",
        name: "Bột gói gạo sữa",
        groups: ["protein", "starch"],
        allergens: ["milk"],
      },
    ];
    const kept = query(["own-foods", "b1"], list, NOW - 30 * DAY);
    const tidied = tidyRestored(saved(kept), NOW);
    expect(tidied.clientState.queries).toEqual([kept]);
    expect(tidied.clientState.queries[0].state.data).toBe(list);
  });

  it("does not trip over a saved shape it does not know", () => {
    const odd = [
      query(["logs", "b1", "history"], undefined),
      query(["logs", "b1", "history"], { pages: null }),
      query(["logs"]),
      query([]),
    ];
    expect(tidyRestored(saved(...odd), NOW).clientState.queries).toEqual(odd);
    const broken = { timestamp: 1, buster: "" } as unknown as PersistedClient;
    expect(tidyRestored(broken, NOW)).toBe(broken);
  });
});
