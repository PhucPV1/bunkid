import { describe, expect, it } from "vitest";
import * as cards from "./exploreCards";
import {
  memoryTile,
  STATS_TILE,
  vaccineCardText,
  vaccineTile,
} from "./exploreCards";
import type { DoseState, ScheduleItem } from "./vaccines";

// Spec 2026-11-25 §3.4: the growth card reads latestGrowth now.
describe("growthCardText", () => {
  it("is gone", () => {
    expect(Object.keys(cards)).not.toContain("growthCardText");
  });
});

const next = (
  state: DoseState,
  due: string,
  extra: Partial<ScheduleItem> = {},
) =>
  ({
    dose: { code: "bexsero", doseNo: 2, name: "Bexsero mũi 2" },
    due,
    state,
    record: null,
    unchosen: false,
    pastMaxAge: false,
    ...extra,
  }) as ScheduleItem;

describe("vaccineCardText", () => {
  it("overdue: Quá hạn and the dose name, no date", () => {
    expect(vaccineCardText(next("overdue", "2026-11-10"))).toBe(
      "Quá hạn: Bexsero mũi 2",
    );
  });

  it("upcoming or later: the due day first, then the dose name", () => {
    expect(vaccineCardText(next("upcoming", "2026-12-10"))).toBe(
      "10/12 · Bexsero mũi 2",
    );
    expect(vaccineCardText(next("later", "2027-06-05"))).toBe(
      "05/06 · Bexsero mũi 2",
    );
  });

  it("returns null when there is no next dose", () => {
    expect(vaccineCardText(null)).toBeNull();
  });
});

// Spec 2026-12-24 R44, R109.
describe("vaccineTile", () => {
  const NOTE = "Mũi tiếp theo và lịch đã tiêm";

  it("doses not known yet: a dash, no unit, the description", () => {
    expect(vaccineTile(null)).toEqual({ value: "—", note: NOTE });
  });

  it("counts given over counted doses, in mũi, with the next dose under it", () => {
    expect(
      vaccineTile([
        next("done", "2026-09-14"),
        next("upcoming", "2026-12-10"),
        next("later", "2027-06-05"),
      ]),
    ).toEqual({
      value: "1/3",
      unit: "mũi",
      note: "10/12 · Bexsero mũi 2",
      warn: false,
    });
  });

  it("an overdue next dose is a warning", () => {
    expect(
      vaccineTile([next("overdue", "2026-11-10"), next("later", "2027-06-05")]),
    ).toEqual({
      value: "0/2",
      unit: "mũi",
      note: "Quá hạn: Bexsero mũi 2",
      warn: true,
    });
  });

  it("nothing left to give: the description again", () => {
    expect(
      vaccineTile([next("done", "2026-09-14"), next("skipped", "2026-10-14")]),
    ).toEqual({ value: "1/1", unit: "mũi", note: NOTE, warn: false });
  });

  it("no series chosen yet: only the doses outside the groups are counted", () => {
    expect(
      vaccineTile([
        next("done", "2026-09-14"),
        next("overdue", "2026-10-14", { unchosen: true }),
        next("later", "2027-06-05"),
      ]),
    ).toEqual({
      value: "1/2",
      unit: "mũi",
      note: "05/06 · Bexsero mũi 2",
      warn: false,
    });
  });
});

// Spec 2026-12-24 R46.
describe("memoryTile", () => {
  it("photos not known yet: a dash and the description", () => {
    expect(memoryTile(undefined)).toEqual({
      value: "—",
      note: "Ảnh và kỷ niệm của bé",
    });
  });

  it("no photo: zero and an invitation", () => {
    expect(memoryTile([])).toEqual({ value: "0", note: "Chạm để thêm" });
  });

  it("counts the photos and names the newest day, whatever the order", () => {
    expect(
      memoryTile([
        { taken_on: "2026-11-02" },
        { taken_on: "2026-12-20" },
        { taken_on: "2026-10-30" },
      ]),
    ).toEqual({ value: "3", note: "Mới nhất 20/12" });
  });
});

// Spec 2026-12-24 R47.
describe("STATS_TILE", () => {
  it("is fixed words", () => {
    expect(STATS_TILE).toEqual({
      value: "14",
      unit: "ngày",
      note: "Ngủ, bú, tã",
    });
  });
});
