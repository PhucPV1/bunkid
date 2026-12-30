import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ToastProvider } from "@/components/ui/Toast";
import type { Baby, FamilyMember } from "@/lib/supabase/rows";
import {
  InstantSheet,
  QuickActionsProvider,
  useQuickActions,
} from "./QuickActions";

const baby = {
  id: "b1",
  family_id: "f1",
  name: "Bun",
  dob: "2026-09-10",
} as Baby;
const member = {
  role: "owner",
  user_id: "u1",
  display_name: "Ba",
} as FamilyMember;

function Probe() {
  const actions = useQuickActions();
  return (
    <span>
      {[
        typeof actions.pressTimer,
        typeof actions.stopTimer,
        typeof actions.openInstant,
        typeof actions.openStopAt,
        typeof actions.showUndo,
        typeof actions.showDeleted,
        actions.running.length,
        String(actions.busy),
      ].join(",")}
    </span>
  );
}

const withQuery = (node: ReactNode) => (
  <QueryClientProvider client={new QueryClient()}>{node}</QueryClientProvider>
);

describe("QuickActionsProvider", () => {
  it("gives every page the shared timer and quick-entry actions", () => {
    const html = renderToStaticMarkup(
      withQuery(
        <ToastProvider>
          <QuickActionsProvider baby={baby} member={member} userId="u1">
            <Probe />
          </QuickActionsProvider>
        </ToastProvider>,
      ),
    );
    expect(html).toContain(
      "<span>function,function,function,function,function,function,0,false</span>",
    );
    expect(html).not.toContain("<form");
  });

  it("shows its Undo toasts, so it needs the ToastProvider", () => {
    expect(() =>
      renderToStaticMarkup(
        withQuery(
          <QuickActionsProvider baby={baby} member={member} userId="u1">
            <Probe />
          </QuickActionsProvider>,
        ),
      ),
    ).toThrow("useToast must be used inside ToastProvider");
  });

  it("spec 2026-11-27 §4.1: Triệu chứng opens the day sheet, the other types the quick-entry sheet", () => {
    const sheet = (type: "symptom" | "bottle") =>
      renderToStaticMarkup(
        withQuery(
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
          </ToastProvider>,
        ),
      );
    const symptom = sheet("symptom");
    expect(symptom).toContain('aria-label="Ngày nào?"');
    expect(symptom).not.toContain(">Lúc nào?</span>");
    const bottle = sheet("bottle");
    expect(bottle).toContain(">Lúc nào?</span>");
    expect(bottle).not.toContain('aria-label="Ngày nào?"');
  });

  it("useQuickActions throws outside the provider", () => {
    expect(() => renderToStaticMarkup(<Probe />)).toThrow(
      "useQuickActions must be used inside QuickActionsProvider",
    );
  });
});

// Spec 2026-12-30 R4, R6 (T9): which sheet the Ăn dặm tile opens. Nothing is
// replaced here: the real hook reads the baby's age at this clock.
describe("InstantSheet and the phase of Ăn dặm", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    // 10:00 in Vietnam on 30/12/2026.
    vi.setSystemTime(new Date("2026-12-30T03:00:00.000Z"));
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  const sheet = (type: "solids" | "bottle" | "symptom", dob: string) =>
    renderToStaticMarkup(
      withQuery(
        <ToastProvider>
          <InstantSheet
            sheet={{ type }}
            baby={{ ...baby, dob }}
            member={member}
            userId="u1"
            rows={[]}
            onSaved={() => {}}
            onClose={() => {}}
          />
        </ToastProvider>,
      ),
    );

  it("B1 G1: before the phase is open, Ăn dặm opens the sheet with the typed food", () => {
    // 111 days old (closed), then 163 (a preview).
    for (const dob of ["2026-09-10", "2026-07-20"]) {
      const html = sheet("solids", dob);
      expect(html).toContain(">Món</span>");
      expect(html).toContain(">Phản ứng (nếu có)</span>");
      expect(html).not.toContain('aria-label="Tinh bột"');
    }
  });

  it("B1 G2: in the open phase the other types keep their sheets", () => {
    // 212 days old.
    const bottle = sheet("bottle", "2026-06-01");
    expect(bottle).toContain(">Bú bình</h2>");
    expect(bottle).toContain(">Lúc nào?</span>");
    expect(bottle).not.toContain('aria-label="Tinh bột"');
    const symptom = sheet("symptom", "2026-06-01");
    expect(symptom).toContain('aria-label="Ngày nào?"');
    expect(symptom).not.toContain('aria-label="Tinh bột"');
  });

  it("B1 C22: in the open phase Ăn dặm opens the sheet that picks foods", () => {
    const html = sheet("solids", "2026-06-01");
    expect(html).toContain(">Ăn dặm</h2>");
    expect(html).toContain('aria-label="Tinh bột"');
    expect(html).not.toContain("Phản ứng (nếu có)");
  });
});
