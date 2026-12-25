import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { Baby } from "@/lib/supabase/rows";
import { EmergencyScreen } from "./EmergencyScreen";

vi.mock("@/lib/data/emergency", () => ({
  useEmergencyContacts: () => ({ data: [], isError: false }),
}));
vi.mock("@/lib/data/growth", () => ({ useGrowth: () => ({ data: [] }) }));

const baby = {
  id: "b1",
  family_id: "f1",
  name: "Bun",
  dob: "2026-09-10",
  blood_type: null,
  allergies: null,
  birth_weight_g: null,
} as unknown as Baby;
const back = (html: string) =>
  html.match(/<a[^>]*href="([^"]*)"[^>]*>(?:<svg.*?<\/svg>)?([^<]*)<\/a>/);

// Spec 2026-12-24 (lần 2) R38, R39.
describe("EmergencyScreen", () => {
  it("is titled Khẩn cấp and goes back to Chăm sóc by default", () => {
    const html = renderToStaticMarkup(
      <EmergencyScreen baby={baby} isOwner={false} />,
    );
    expect(html).toContain(">Khẩn cấp</h1>");
    expect(back(html)?.slice(1)).toEqual(["/tien-ich", "Chăm sóc"]);
    expect(html).not.toContain('href="/suc-khoe"');
  });

  it("draws the back button it is given", () => {
    const html = renderToStaticMarkup(
      <EmergencyScreen
        baby={baby}
        isOwner={false}
        back={{ href: "/", label: "Hôm nay" }}
      />,
    );
    expect(back(html)?.slice(1)).toEqual(["/", "Hôm nay"]);
    expect(html).not.toContain('href="/tien-ich"');
  });
});
