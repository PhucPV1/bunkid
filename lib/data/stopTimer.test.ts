import type { QueryClient } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { stopTimerAt } from "./logs";

const enqueueLogChange = vi.hoisted(() => vi.fn());
vi.mock("@/lib/supabase/client", () => ({ supabase: () => ({}) }));
vi.mock("./outbox", () => ({ enqueueLogChange, withPending: vi.fn() }));

const queryClient = {} as QueryClient;
const timer = { id: "t1", babyId: "b1", userId: "u1" };
const NOW = new Date("2026-12-16T07:50:00.000Z");

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
  enqueueLogChange.mockReset();
});
afterEach(() => {
  vi.useRealTimers();
});

// Spec 2026-12-16 R18, R38 (T9).
describe("stopTimerAt", () => {
  it("queues a stop at the chosen time, to the second", async () => {
    await stopTimerAt(queryClient, {
      ...timer,
      endedAt: new Date("2026-12-16T07:17:37.000Z"),
    });
    expect(enqueueLogChange.mock.calls).toEqual([
      [
        queryClient,
        {
          op: "stop",
          rowId: "t1",
          babyId: "b1",
          userId: "u1",
          row: { ended_at: "2026-12-16T07:17:37.000Z" },
        },
      ],
    ]);
  });

  it("queues a stop at the press when no time is given", async () => {
    await stopTimerAt(queryClient, timer);
    expect(enqueueLogChange.mock.calls[0][1].row).toEqual({
      ended_at: "2026-12-16T07:50:00.000Z",
    });
  });

  it("passes a refused write on to the caller", async () => {
    enqueueLogChange.mockRejectedValue(new Error("đầy bộ nhớ"));
    await expect(stopTimerAt(queryClient, timer)).rejects.toThrow("đầy bộ nhớ");
  });
});
