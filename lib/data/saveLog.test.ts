import type { QueryClient } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { saveLog } from "./logs";

const enqueueLogChange = vi.hoisted(() => vi.fn());
vi.mock("@/lib/supabase/client", () => ({ supabase: () => ({}) }));
vi.mock("./outbox", () => ({ enqueueLogChange, withPending: vi.fn() }));

const queryClient = {} as QueryClient;
const who = { babyId: "b1", userId: "u1" };
const patch = {
  started_at: "2026-12-24T07:45:00.000Z",
  ended_at: "2026-12-24T08:00:00.000Z",
  details: { side: "left" },
  note: null,
};

beforeEach(() => {
  enqueueLogChange.mockReset();
});

// Spec 2026-12-24 (lần 2) R72: the toast of a new log deletes exactly the
// row that was written, so the write says which row that is.
describe("saveLog", () => {
  it("a new log: queues an insert under a fresh id and resolves to that id", async () => {
    const id = await saveLog(queryClient, {
      ...who,
      id: null,
      type: "breast",
      patch,
    });
    expect(id).toMatch(/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/);
    expect(enqueueLogChange.mock.calls).toEqual([
      [
        queryClient,
        {
          op: "insert",
          rowId: id,
          babyId: "b1",
          userId: "u1",
          row: { type: "breast", ...patch },
        },
      ],
    ]);
    const again = await saveLog(queryClient, {
      ...who,
      id: null,
      type: "breast",
      patch,
    });
    expect(again).not.toBe(id);
  });

  it("a saved log: queues an update of the four columns and resolves to its id", async () => {
    const id = await saveLog(queryClient, {
      ...who,
      id: "l1",
      type: "breast",
      patch,
    });
    expect(id).toBe("l1");
    expect(enqueueLogChange.mock.calls).toEqual([
      [
        queryClient,
        { op: "update", rowId: "l1", babyId: "b1", userId: "u1", row: patch },
      ],
    ]);
  });

  it("passes a refused write on to the caller", async () => {
    enqueueLogChange.mockRejectedValue(new Error("đầy bộ nhớ"));
    await expect(
      saveLog(queryClient, { ...who, id: "l1", type: "breast", patch }),
    ).rejects.toThrow("đầy bộ nhớ");
  });
});
