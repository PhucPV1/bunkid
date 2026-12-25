import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import CaiApp from "@/app/cai-app/page";
import KhanCap from "@/app/khan-cap/page";
import ChieuCao from "@/app/tang-truong/chieu-cao/page";
import ThongKe from "@/app/thong-ke/page";
import TrieuChung from "@/app/trieu-chung/page";
import type { Back } from "@/lib/nav";
import { BackFromAddress } from "./BackFromAddress";

const state = vi.hoisted(() => ({ search: "" }));

vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(state.search),
}));
// The gate is stood in for: it hands the page a signed-in owner with a baby.
vi.mock("@/components/AuthGate", () => ({
  GateLoading: () => <div data-gate-loading />,
  AuthGate: ({ children }: { children: (gate: unknown) => unknown }) => (
    <div data-gate>
      {
        children({
          session: { user: { id: "u1" } },
          ctx: { baby: { id: "b1" }, member: { role: "owner" } },
        }) as never
      }
    </div>
  ),
}));
// Each screen is stood in for by one line: the back button the page gave it.
vi.mock("@/components/emergency/EmergencyScreen", () => ({
  EmergencyScreen: ({ back }: { back: Back }) => (
    <p>
      emergency: {back.label} | {back.href}
    </p>
  ),
}));
vi.mock("@/components/triage/TriageScreen", () => ({
  TriageScreen: ({ back }: { back: Back }) => (
    <p>
      triage: {back.label} | {back.href}
    </p>
  ),
}));
vi.mock("@/components/stats/StatsScreen", () => ({
  StatsScreen: ({ back }: { back: Back }) => (
    <p>
      stats: {back.label} | {back.href}
    </p>
  ),
}));
vi.mock("@/components/height/HeightScreen", () => ({
  HeightScreen: ({ back }: { back: Back }) => (
    <p>
      height: {back.label} | {back.href}
    </p>
  ),
}));

const at = (search: string, page: React.ReactNode) => {
  state.search = search;
  // React writes "<!-- -->" between the pieces of a text; drop them.
  return renderToStaticMarkup(page).replaceAll("<!-- -->", "");
};

beforeEach(() => {
  state.search = "";
});

// Spec 2026-12-24 (lần 2) R40.
describe("BackFromAddress", () => {
  it("reads tu from the address and hands the page's back button to its children", () => {
    const page = (
      <BackFromAddress page="/khan-cap">
        {(back) => <p>{`${back.label} | ${back.href}`}</p>}
      </BackFromAddress>
    );
    expect(at("tu=hom-nay", page)).toBe("<p>Hôm nay | /</p>");
    expect(at("", page)).toBe("<p>Chăm sóc | /tien-ich</p>");
    expect(at("tu=khong-co", page)).toBe("<p>Chăm sóc | /tien-ich</p>");
  });

  it("hands dot over with tu=dot-om", () => {
    expect(
      at(
        "tu=dot-om&dot=e1",
        <BackFromAddress page="/trieu-chung">
          {(back) => <p>{`${back.label} | ${back.href}`}</p>}
        </BackFromAddress>,
      ),
    ).toBe("<p>Đợt ốm | /dot-om/chi-tiet?id=e1</p>");
  });
});

// R38 and R39: the four pages behind the gate that had no query before.
describe("pages that read tu", () => {
  it.each([
    [
      "/khan-cap",
      <KhanCap key="1" />,
      "emergency",
      "tu=hom-nay",
      "Hôm nay | /",
    ],
    ["/khan-cap", <KhanCap key="2" />, "emergency", "", "Chăm sóc | /tien-ich"],
    [
      "/trieu-chung",
      <TrieuChung key="3" />,
      "triage",
      "tu=hom-nay",
      "Hôm nay | /",
    ],
    [
      "/trieu-chung",
      <TrieuChung key="4" />,
      "triage",
      "tu=dot-om&dot=e1",
      "Đợt ốm | /dot-om/chi-tiet?id=e1",
    ],
    [
      "/trieu-chung",
      <TrieuChung key="5" />,
      "triage",
      "tu=benh",
      "Bệnh thường gặp | /benh-thuong-gap",
    ],
    [
      "/trieu-chung",
      <TrieuChung key="6" />,
      "triage",
      "",
      "Chăm sóc | /tien-ich",
    ],
    ["/thong-ke", <ThongKe key="7" />, "stats", "tu=hom-nay", "Hôm nay | /"],
    ["/thong-ke", <ThongKe key="8" />, "stats", "", "Lớn lên | /suc-khoe"],
    [
      "/tang-truong/chieu-cao",
      <ChieuCao key="9" />,
      "height",
      "tu=lon-len",
      "Lớn lên | /suc-khoe",
    ],
    [
      "/tang-truong/chieu-cao",
      <ChieuCao key="10" />,
      "height",
      "",
      "Tăng trưởng | /tang-truong",
    ],
  ])("%s with the query of row %#", (_, page, screen, search, back) => {
    const html = at(search, page);
    expect(html).toContain("<div data-gate");
    expect(html).toContain(`<p>${screen}: ${back}</p>`);
    expect(html).not.toContain("data-gate-loading");
  });
});

// R39, last row: the install guide has no gate.
describe("/cai-app", () => {
  const link = (html: string) =>
    html.match(/<a[^>]*href="([^"]*)"[^>]*>(?:<svg.*?<\/svg>)?([^<]*)<\/a>/);

  it("opened from Cài đặt, goes back to Cài đặt", () => {
    const back = link(at("tu=cai-dat", <CaiApp />));
    expect(back?.slice(1)).toEqual(["/cai-dat", "Cài đặt"]);
  });

  it("opened any other way, keeps Quay lại to Hôm nay", () => {
    for (const search of ["", "tu=hom-nay"]) {
      const back = link(at(search, <CaiApp />));
      expect(back?.slice(1), search).toEqual(["/", "Quay lại"]);
    }
  });
});
