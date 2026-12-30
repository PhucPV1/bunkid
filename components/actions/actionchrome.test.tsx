import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ToastProvider } from "@/components/ui/Toast";
import { logsKey } from "@/lib/data/logs";
import type { Baby, FamilyMember, LogRow } from "@/lib/supabase/rows";
import { ActionChrome } from "./ActionChrome";
import { QuickActionsProvider, type QuickActionsValue } from "./QuickActions";

const nav = vi.hoisted(() => ({ pathname: "/nhat-ky" }));
// Static rendering cannot press a button, so a test sets the sheet's state.
const sheet = vi.hoisted(() => ({
  state: null as Partial<QuickActionsValue> | null,
}));
vi.mock("./QuickActions", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./QuickActions")>();
  return {
    ...actual,
    useQuickActions: () => ({ ...actual.useQuickActions(), ...sheet.state }),
  };
});
// Spec 2026-11-19 §6: a page (Triệu chứng) can hide the tab bar and "+".
const chrome = vi.hoisted(() => ({ hidden: false }));
vi.mock("./ChromeVisibility", () => ({
  useChromeHidden: () => chrome.hidden,
}));
// TabBar reads the current path; outside the Next router there is none.
vi.mock("next/navigation", () => ({ usePathname: () => nav.pathname }));
vi.mock("@/lib/hooks/useNow", () => ({
  useNow: () => new Date("2026-11-17T05:00:00Z"),
}));

const baby = { id: "b1", family_id: "f1", name: "Bun" } as Baby;
const member = {
  role: "owner",
  user_id: "u1",
  display_name: "Ba",
} as FamilyMember;
const running = (id: string, type: string, started_at: string): LogRow =>
  ({
    id,
    baby_id: "b1",
    type,
    started_at,
    ended_at: null,
    details: {},
    note: null,
    created_by: "u1",
    created_at: started_at,
    updated_at: started_at,
  }) as LogRow;
// A sleep 12 minutes 34 seconds old and an older tummy timer.
const TIMERS = [
  running("t1", "tummy", "2026-11-17T04:00:00.000Z"),
  running("s1", "sleep", "2026-11-17T04:47:26.000Z"),
];

function render(logs: LogRow[] = []) {
  const client = new QueryClient();
  client.setQueryData(logsKey("b1"), logs);
  return renderToStaticMarkup(
    <QueryClientProvider client={client}>
      <ToastProvider>
        <QuickActionsProvider baby={baby} member={member} userId="u1">
          <ActionChrome babyName="Bun" />
        </QuickActionsProvider>
      </ToastProvider>
    </QueryClientProvider>,
  );
}
const homeTab = (html: string) => html.split("<a ")[1];

const groupTitles = (html: string) =>
  [...html.matchAll(/<h3[^>]*>([^<]+)<\/h3>/g)].map((m) => m[1]);

beforeEach(() => {
  nav.pathname = "/nhat-ky";
  sheet.state = null;
  chrome.hidden = false;
});

describe("ActionChrome", () => {
  it("draws the tab bar with + and the closed action sheet from the shared state", () => {
    const html = render();
    expect(html).toContain('href="/nhat-ky"');
    expect(html).toContain('aria-label="Ghi lại"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain(">Ghi lại cho Bun</h2>");
    expect(html).toContain(">Hôm nay</a>");
    // The timer tile's name starts with the tab's name and a comma.
    expect(html).not.toContain('aria-label="Hôm nay,');
  });
});

// Spec 2026-11-19 §6.
describe("ActionChrome while a page hides the chrome", () => {
  it("draws neither the tab bar nor +, the closed sheet stays", () => {
    chrome.hidden = true;
    const html = render(TIMERS);
    expect(html).not.toContain('aria-label="Điều hướng chính"');
    expect(html).not.toContain('href="/nhat-ky"');
    expect(html).not.toContain('aria-label="Ghi lại"');
    expect(html).not.toContain('aria-label="Hôm nay,');
    expect(html).toContain(">Ghi lại cho Bun</h2>");
  });

  it("draws both again once the flag is down", () => {
    const html = render();
    expect(html).toContain('aria-label="Điều hướng chính"');
    expect(html).toContain('aria-label="Ghi lại"');
  });
});

// Spec 2026-11-19 §4.
describe("ActionChrome with a running timer", () => {
  it("off Hôm nay, the Hôm nay tab shows the latest timer and counts the rest", () => {
    const html = render(TIMERS);
    const home = homeTab(html);
    expect(home).toContain('href="/"');
    // Spec 2026-12-24 (lần 2) R14, R15.
    expect(home).toContain(
      'aria-label="Hôm nay, Đang ngủ được 12 phút 34 giây, còn 1 đồng hồ khác đang chạy"',
    );
    expect(home).toContain(">12p 34s</span>");
    expect(home).toContain(">Ngủ +1</span>");
    expect(home).not.toContain("aria-current");
  });

  it("has no floating pill and no Dừng button of its own", () => {
    const html = render(TIMERS);
    expect(html).not.toContain(">Dừng</button>");
    expect(html).not.toContain("+70px)]");
    // Only the tab bar and the sheet are glass.
    expect(html.match(/glass-strong/g)).toHaveLength(2);
  });

  it("on Hôm nay the tab is drawn as before: the hero card has the timer", () => {
    nav.pathname = "/";
    const html = render(TIMERS);
    expect(html).toContain(">Hôm nay</a>");
    expect(html).not.toContain('aria-label="Hôm nay,');
    expect(html).not.toContain("flex-[2.2]");
    expect(homeTab(html)).toContain("bg-accent-tint text-accent-text");
  });

  it("on Cài đặt the timer tile is the current tab, in the category tint", () => {
    nav.pathname = "/cai-dat";
    const home = homeTab(render(TIMERS));
    expect(home).toContain('aria-current="page"');
    expect(home).toContain("bg-cat-sleep/15");
    expect(home).not.toContain("bg-accent-tint");
  });
});

// Spec 2026-11-19 §5.4.
describe("ActionChrome action sheet groups", () => {
  it("gives the sheet the groups it was opened with, all three by default", () => {
    expect(groupTitles(render())).toEqual(["Khác", "Ghi nhanh", "Bấm giờ"]);
    sheet.state = { actionSheetOpen: true, actionSheetGroups: ["other"] };
    const html = render();
    expect(html).toContain('aria-expanded="true"');
    expect(groupTitles(html)).toEqual(["Khác"]);
  });
});

// Spec 2026-12-30 R6, R31 (T9): the sheet reads the phase of Ăn dặm from the
// shared context.
describe("ActionChrome and the phase of Ăn dặm", () => {
  const sectionOf = (html: string, title: string) =>
    html
      .split("<section")
      .slice(1)
      .find((part) => part.includes(`>${title}</h3>`)) ?? "";

  it("B4a C10: Ăn dặm is a tile of Ghi nhanh while the context says the phase is open, of Khác while it says it is not", () => {
    sheet.state = { actionSheetOpen: true, weaningOpen: true };
    const open = render();
    expect(open).toContain('aria-expanded="true"');
    expect(sectionOf(open, "Ghi nhanh")).toContain(">Ăn dặm</span>");
    expect(sectionOf(open, "Khác")).not.toContain("Ăn dặm");
    expect(open.match(/>Ăn dặm<\/span>/g)).toHaveLength(1);

    sheet.state = { actionSheetOpen: true, weaningOpen: false };
    const closed = render();
    expect(sectionOf(closed, "Khác")).toContain(">Ăn dặm</span>");
    expect(sectionOf(closed, "Ghi nhanh")).not.toContain("Ăn dặm");
    expect(closed.match(/>Ăn dặm<\/span>/g)).toHaveLength(1);
  });
});
