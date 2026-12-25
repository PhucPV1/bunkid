import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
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

const page = () =>
  renderToStaticMarkup(
    <QueryClientProvider client={new QueryClient()}>
      <SettingsScreen member={member} baby={baby} userId="u1" />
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
