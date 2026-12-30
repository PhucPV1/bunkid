import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Baby, FamilyMember } from "@/lib/supabase/rows";
import { SettingsScreen } from "./SettingsScreen";

vi.mock("@/lib/data/family", () => ({ useMembers: () => ({ data: [] }) }));
vi.mock("@/lib/push/browser", () => ({ forgetPushOnThisDevice: () => {} }));
vi.mock("@/lib/supabase/client", () => ({ supabase: () => ({}) }));
// The two groups read the device and the server; the page is tested without.
vi.mock("./NotificationsGroup", () => ({ NotificationsGroup: () => null }));
vi.mock("./AppearanceGroup", () => ({ AppearanceGroup: () => null }));

const baby = {
  id: "b1",
  family_id: "f1",
  name: "Bun",
  sex: "male",
  dob: "2026-09-10",
  birth_weight_g: 3200,
  feed_interval_min: 180,
} as unknown as Baby;
const member = { display_name: "Mẹ", role: "owner" } as FamilyMember;

const page = (who: FamilyMember = member) =>
  renderToStaticMarkup(
    <QueryClientProvider client={new QueryClient()}>
      <SettingsScreen member={who} baby={baby} userId="u1" />
    </QueryClientProvider>,
  );

describe("SettingsScreen", () => {
  it("is titled Cài đặt and goes back to Hôm nay", () => {
    const html = page();
    expect(html).toContain(">Cài đặt</h1>");
    expect(html).toMatch(/<a[^>]*href="\/"[^>]*>.*Hôm nay<\/a>/);
  });

  // Spec 2026-12-24 (lần 2) R46.
  it("the baby's card says the weight is the one at birth", () => {
    expect(page()).toContain(
      ">Bé trai · sinh 10/09/2026 · lúc sinh 3,2 kg</span>",
    );
  });

  // Spec 2026-12-24 (lần 2) R39: the install guide comes back here.
  it("the install row says it was opened from Cài đặt", () => {
    const html = page();
    expect(html).toMatch(
      /<a [^>]*href="\/cai-app\?tu=cai-dat"[^>]*>.*Cài Kim Bun lên màn hình chính/,
    );
    expect(html).not.toContain('href="/cai-app"');
  });
});

// Spec 2026-12-30 R5, R107 (T2): the row that opens Ăn dặm early on this
// device. The baby above is 111 days old at this clock: the phase is closed.
describe("SettingsScreen and the try-out of Ăn dặm", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-30T03:00:00.000Z"));
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("B1 G1: someone who is not the owner has no try-out row", () => {
    const html = page({ ...member, role: "member" });
    expect(html).not.toContain("Xem thử Ăn dặm");
    expect(html).toContain("Cài Kim Bun lên màn hình chính");
  });

  it("B1 C18: the owner's try-out row is the last of Ứng dụng, after the install row", () => {
    const html = page();
    const install = html.indexOf(">Cài Kim Bun lên màn hình chính</span>");
    const tryOut = html.indexOf(">Xem thử Ăn dặm trên máy này</span>");
    const account = html.indexOf(">Tài khoản</h2>");
    expect(install).toBeGreaterThan(-1);
    expect(tryOut).toBeGreaterThan(install);
    expect(account).toBeGreaterThan(tryOut);
  });
});
