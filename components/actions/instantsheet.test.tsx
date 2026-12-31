import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ToastProvider } from "@/components/ui/Toast";
import type { MealSheet } from "@/components/weaning/MealSheet";
import type { WeaningPhase } from "@/lib/rules/weaning";
import type { Baby, FamilyMember } from "@/lib/supabase/rows";
import {
  InstantSheet,
  QuickActionsProvider,
  useQuickActions,
} from "./QuickActions";

// The phase the device is in, and what the sheet asked the hook with.
const phase = vi.hoisted(() => ({
  now: "open" as WeaningPhase,
  asked: [] as unknown[][],
}));
// What InstantSheet hands the meal sheet; the sheet is still drawn.
const seen = vi.hoisted(() => ({
  meals: [] as ComponentProps<typeof MealSheet>[],
}));
vi.mock("@/lib/hooks/useWeaningPhase", () => ({
  useWeaningPhase: (...args: unknown[]) => {
    phase.asked.push(args);
    return phase.now;
  },
}));
vi.mock("@/components/weaning/MealSheet", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/components/weaning/MealSheet")>();
  return {
    MealSheet: (props: ComponentProps<typeof MealSheet>) => {
      seen.meals.push(props);
      return actual.MealSheet(props);
    },
  };
});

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
const onSaved = () => {};
const onClose = () => {};

beforeEach(() => {
  phase.now = "open";
  phase.asked = [];
  seen.meals = [];
});

const draw = (
  who: FamilyMember = member,
  sheet: ComponentProps<typeof InstantSheet>["sheet"] = { type: "solids" },
) =>
  renderToStaticMarkup(
    <QueryClientProvider client={new QueryClient()}>
      <ToastProvider>
        <InstantSheet
          sheet={sheet}
          baby={baby}
          member={who}
          userId="u1"
          rows={[]}
          onSaved={onSaved}
          onClose={onClose}
        />
      </ToastProvider>
    </QueryClientProvider>,
  );

// Spec 2026-12-30 R4, R5, R6, R32 (T9): the sheet the Ăn dặm tile opens.
describe("InstantSheet and the phase of Ăn dặm", () => {
  it("B1 C18, D/G1: in the open phase Ăn dặm opens the meal sheet, with the baby, the user and the two callbacks alone", () => {
    const html = draw();
    expect(seen.meals).toHaveLength(1);
    const [props] = seen.meals;
    expect(props.babyId).toBe("b1");
    expect(props.userId).toBe("u1");
    expect(props.onSaved).toBe(onSaved);
    expect(props.onClose).toBe(onClose);
    // Neither the recent rows nor the first values of the old sheet go along.
    expect(Object.keys(props).sort()).toEqual([
      "babyId",
      "onClose",
      "onSaved",
      "userId",
    ]);
    expect(html).toContain(">Ăn dặm</h2>");
    expect(html).toContain('aria-label="Tinh bột"');
    expect(html).not.toContain("Phản ứng (nếu có)");
    expect(phase.asked).toContainEqual(["2026-09-10", "owner"]);
  });

  // Spec 2026-12-30 R78: what the page Lộ trình opens the sheet with.
  it("D/C30: a food the sheet is opened with reaches the meal sheet", () => {
    draw(member, { type: "solids", initial: { chosen: "id thit_bo" } });
    expect(seen.meals).toHaveLength(1);
    expect(seen.meals[0].chosen).toBe("id thit_bo");
  });

  it("B1 C19: in a closed phase and in a preview Ăn dặm still opens the sheet with the typed food", () => {
    for (const now of ["closed", "preview"] as const) {
      phase.now = now;
      const html = draw();
      expect(html).toContain(">Phản ứng (nếu có)</span>");
    }
    expect(seen.meals).toHaveLength(0);
  });

  // Pinned after the review: the role is the member's own, not a constant.
  it("R5: the sheet asks for the phase with the role of whoever holds the phone", () => {
    draw({ ...member, role: "member" });
    expect(phase.asked.length).toBeGreaterThan(0);
    for (const args of phase.asked)
      expect(args).toEqual(["2026-09-10", "member"]);
  });
});

// Spec 2026-12-30 R4, R5, R6 (T9): the provider works the phase out once, and
// the screens inside it read the answer from the context.
describe("QuickActionsProvider and the phase of Ăn dặm", () => {
  it("B4a C3: the context says whether the phase on this device is open, asked with the baby's birth date and the member's own role", () => {
    const Probe = () => <i>{String(useQuickActions().weaningOpen)}</i>;
    const read = (now: WeaningPhase) => {
      phase.now = now;
      phase.asked = [];
      const html = renderToStaticMarkup(
        <QueryClientProvider client={new QueryClient()}>
          <ToastProvider>
            <QuickActionsProvider
              baby={baby}
              member={{ ...member, role: "member" }}
              userId="u1"
            >
              <Probe />
            </QuickActionsProvider>
          </ToastProvider>
        </QueryClientProvider>,
      );
      // No sheet is open, so the provider alone asked, and once.
      expect(phase.asked, now).toEqual([["2026-09-10", "member"]]);
      return html;
    };
    expect(read("open")).toContain("<i>true</i>");
    expect(read("preview")).toContain("<i>false</i>");
    expect(read("closed")).toContain("<i>false</i>");
  });
});
