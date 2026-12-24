import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { PageHeader } from "@/components/ui/PageHeader";
import { SyncBarProvider, SyncNoticeSlot, SyncPillSlot } from "./SyncSlot";

// The real pill reads the outbox from IndexedDB and the real notice listens
// for refused writes; stubs show where each lands and what it was handed.
vi.mock("@/components/sync/SyncBar", () => ({
  SyncPill: ({ userId, short }: { userId: string; short?: boolean }) => (
    <p>
      pill:{userId}:{short ? "short" : "full"}
    </p>
  ),
  SyncNotice: () => <p>notice</p>,
}));

// Spec 2026-12-24 (lần 2) R28–R30.
describe("SyncPillSlot and SyncNoticeSlot", () => {
  it("draw the pill and the notice for the signed-in user", () => {
    const html = renderToStaticMarkup(
      <SyncBarProvider userId="u1">
        <SyncPillSlot />
        <SyncPillSlot short />
        <SyncNoticeSlot />
      </SyncBarProvider>,
    );
    expect(html).toBe("<p>pill:u1:full</p><p>pill:u1:short</p><p>notice</p>");
  });

  it("draw nothing outside the provider (sign-in, offline, install pages)", () => {
    expect(renderToStaticMarkup(<SyncPillSlot />)).toBe("");
    expect(renderToStaticMarkup(<SyncNoticeSlot />)).toBe("");
    const page = renderToStaticMarkup(<PageHeader title="Cài Kim Bun" />);
    expect(page).not.toContain("pill:");
    expect(page).not.toContain("notice");
  });
});

describe("PageHeader inside the provider", () => {
  const BACK = { href: "/", label: "Hôm nay" };
  const ACTION = <button type="button">Thêm</button>;
  const page = (props: Partial<Parameters<typeof PageHeader>[0]>) =>
    renderToStaticMarkup(
      <SyncBarProvider userId="u1">
        <PageHeader title="Nhật ký" {...props} />
        <p>body</p>
      </SyncBarProvider>,
    );

  // R29 and R30: the pill is in the head of the page, once.
  it("hands the pill to its head: full beside a back button, short beside a title-row button", () => {
    expect(page({ back: BACK })).toContain(
      "Hôm nay</a><p>pill:u1:full</p></div>",
    );
    expect(page({})).toContain(
      '>Nhật ký</h1><div class="flex shrink-0 items-center gap-2"><p>pill:u1:full</p></div>',
    );
    expect(page({ action: ACTION })).toContain(
      '<p>pill:u1:short</p><button type="button">Thêm</button></div>',
    );
    for (const props of [{}, { action: ACTION }, { back: BACK }])
      expect(page(props).match(/pill:u1/g)).toHaveLength(1);
  });

  it("keeps the red notice in the flow: alone between the header and the page's body", () => {
    for (const props of [{}, { action: ACTION }, { back: BACK }])
      expect(page(props)).toContain("</header><p>notice</p><p>body</p>");
  });
});
