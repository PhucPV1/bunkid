import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ToastProvider } from "@/components/ui/Toast";
import type { Baby, FamilyMember } from "@/lib/supabase/rows";
import { InstantSheet, QuickActionsProvider } from "./QuickActions";

// The two queries of Ăn dặm, watched: nobody may call them from here.
const weaning = vi.hoisted(() => ({
  useWeaningLogs: vi.fn(() => ({ data: undefined })),
  useFirstSolidsAt: vi.fn(() => ({ data: undefined })),
}));
vi.mock("@/lib/data/weaning", () => weaning);

// 212 days old on 30/12/2026: the phase of Ăn dặm is open.
const baby = {
  id: "b1",
  family_id: "f1",
  name: "Bun",
  dob: "2026-06-01",
} as Baby;
const member = {
  role: "owner",
  user_id: "u1",
  display_name: "Ba",
} as FamilyMember;

// Spec 2026-12-30 §5.1, R18 (T19): Hôm nay, Nhật ký and Chiều cao sit inside
// this provider. It must not load the whole-life list to share it around:
// only a sheet that is open reads it.
describe("QuickActionsProvider and the whole-life list of Ăn dặm", () => {
  it("B2a G1: with no sheet open, neither query of Ăn dặm is called", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-30T03:00:00.000Z"));
    try {
      const html = renderToStaticMarkup(
        <QueryClientProvider client={new QueryClient()}>
          <ToastProvider>
            <QuickActionsProvider baby={baby} member={member} userId="u1">
              <span>trang</span>
            </QuickActionsProvider>
          </ToastProvider>
        </QueryClientProvider>,
      );
      expect(html).toContain("<span>trang</span>");
      expect(html).not.toContain("<form");
    } finally {
      vi.useRealTimers();
    }
    expect(weaning.useWeaningLogs).not.toHaveBeenCalled();
    expect(weaning.useFirstSolidsAt).not.toHaveBeenCalled();
  });
});

// Pinned after the review (R18, §5.1): in the open phase, a sheet of another
// type opened on Hôm nay must not read the whole-life list either.
describe("InstantSheet and the two queries of Ăn dặm", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-30T03:00:00.000Z"));
    weaning.useWeaningLogs.mockClear();
    weaning.useFirstSolidsAt.mockClear();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  const open = (type: "solids" | "bottle" | "bath" | "symptom") =>
    renderToStaticMarkup(
      <QueryClientProvider client={new QueryClient()}>
        <ToastProvider>
          <InstantSheet
            sheet={{ type }}
            baby={baby}
            member={member}
            userId="u1"
            rows={[]}
            onSaved={() => {}}
            onClose={() => {}}
          />
        </ToastProvider>
      </QueryClientProvider>,
    );

  it("the sheets of the other types read neither query, the meal sheet reads both", () => {
    for (const type of ["bottle", "bath", "symptom"] as const) {
      open(type);
      expect(weaning.useWeaningLogs, type).not.toHaveBeenCalled();
      expect(weaning.useFirstSolidsAt, type).not.toHaveBeenCalled();
    }
    expect(open("solids")).toContain('aria-label="Tinh bột"');
    expect(weaning.useWeaningLogs).toHaveBeenCalledWith("b1", true);
    expect(weaning.useFirstSolidsAt).toHaveBeenCalledWith("b1", true);
  });
});
