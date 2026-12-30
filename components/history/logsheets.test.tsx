import type { ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { historySheet } from "@/lib/rules/history";
import type { Baby, FamilyMember, LogRow } from "@/lib/supabase/rows";
import { LogSheets } from "./LogSheets";

const seen = vi.hoisted(() => ({
  edit: null as Record<string, unknown> | null,
  symptoms: null as Record<string, unknown> | null,
}));
vi.mock("./LogEditSheet", () => ({
  LogEditSheet: (props: Record<string, unknown>) => {
    seen.edit = props;
    return null;
  },
}));
vi.mock("@/components/quick/SymptomDaySheet", () => ({
  SymptomDaySheet: (props: Record<string, unknown>) => {
    seen.symptoms = props;
    return null;
  },
}));

const baby = { id: "b1", dob: "2026-09-10" } as Baby;
const viewer = (role: string) => ({ role, user_id: "u1" }) as FamilyMember;
const log = (type: string, createdBy: string) =>
  ({
    id: "l1",
    type,
    // 00:30 on 14/11 in Vietnam.
    started_at: "2026-11-13T17:30:00.000Z",
    created_by: createdBy,
  }) as LogRow;
const onClose = () => {};
const onSaved = () => {};
const onDeleted = () => {};
const render = (props: Partial<ComponentProps<typeof LogSheets>>) =>
  renderToStaticMarkup(
    <LogSheets
      sheet={null}
      baby={baby}
      member={viewer("member")}
      userId="u1"
      rows={[]}
      now={new Date("2026-11-14T05:00:00Z")}
      nameOf={(id) => `tên ${id}`}
      onSaved={onSaved}
      onDeleted={onDeleted}
      onClose={onClose}
      {...props}
    />,
  );

beforeEach(() => {
  seen.edit = null;
  seen.symptoms = null;
});

// Spec 2026-12-16 R35 (T15).
describe("LogSheets", () => {
  it("opens the edit sheet for a log, with who wrote it and the baby's age", () => {
    const mine = log("breast", "u1");
    render({ sheet: historySheet(mine), rows: [mine] });
    expect(seen.symptoms).toBeNull();
    expect(seen.edit).toMatchObject({
      babyId: "b1",
      userId: "u1",
      log: mine,
      canModify: true,
      who: "tên u1",
      recentLogs: [mine],
      ageDays: 65,
      // Spec 2026-12-24 (lần 2) R72: where the sheet sends its toast.
      onSaved,
      // R74: and the toast of a delete.
      onDeleted,
      onClose,
    });
  });

  it("lets only the writer or the owner change a log", () => {
    const other = historySheet(log("breast", "u2"));
    render({ sheet: other });
    expect(seen.edit?.canModify).toBe(false);
    render({ sheet: other, member: viewer("owner") });
    expect(seen.edit?.canModify).toBe(true);
    // Ghi bù: no log yet.
    render({ sheet: { kind: "log", log: null } });
    expect(seen.edit).toMatchObject({ log: null, canModify: true, who: "" });
  });

  it("opens the day's symptom sheet for a symptom", () => {
    render({ sheet: historySheet(log("symptom", "u2")) });
    expect(seen.edit).toBeNull();
    expect(seen.symptoms).toMatchObject({
      baby,
      userId: "u1",
      day: "2026-11-14",
      sub: "Cả ngày",
      onClose,
    });
    const may = seen.symptoms?.canModify as (createdBy: string) => boolean;
    expect([may("u1"), may("u2")]).toEqual([true, false]);
  });

  // Spec 2026-12-30 R43, R44.
  it("B4b C25: hands the phase of Ăn dặm on to the edit sheet", () => {
    const mine = historySheet(log("solids", "u1"));
    render({ sheet: mine, weaningOpen: true });
    expect(seen.edit?.weaningOpen).toBe(true);
    render({ sheet: mine });
    expect(seen.edit?.weaningOpen).not.toBe(true);
    // "Thêm bản ghi" gets it too.
    render({ sheet: { kind: "log", log: null }, weaningOpen: true });
    expect(seen.edit).toMatchObject({ log: null, weaningOpen: true });
  });

  it("draws nothing while no log is open", () => {
    expect(render({})).toBe("");
    expect(seen).toEqual({ edit: null, symptoms: null });
  });
});
