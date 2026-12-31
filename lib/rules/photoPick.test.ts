import { describe, expect, it } from "vitest";
import { pickGroups } from "./photoPick";

const photo = (id: string, takenOn: string) => ({ id, takenOn });
// Picked in this order.
const p = photo("p", "2026-12-14");
const q = photo("q", "2026-12-23");
const r = photo("r", "2026-12-14");

// Spec 2026-12-31 R92, T24.
describe("pickGroups", () => {
  it("D/C4: a group for each day, the newest first; within a day the order they were picked in; the key is its first photo", () => {
    expect(pickGroups([p, q, r])).toEqual([
      { key: "q", day: "2026-12-23", photos: [q] },
      { key: "p", day: "2026-12-14", photos: [p, r] },
    ]);
    expect(pickGroups([])).toEqual([]);
  });
});
