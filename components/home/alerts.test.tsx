import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import {
  SyncNoticeView,
  SyncPill,
  SyncPillView,
} from "@/components/sync/SyncBar";
import { findElements } from "@/components/ui/testTree";
import type { HomeAlert } from "@/lib/rules/alerts";
import { ICON_PATHS } from "@/lib/ui/icons";
import { AlertBanners, type BannerInvite } from "./AlertBanners";

const red: HomeAlert = {
  key: "few-wet",
  level: "red",
  message: "Rất ít tã ướt",
};
const fever: HomeAlert = {
  key: "fever",
  level: "yellow",
  message: "Bé sốt nhẹ",
};
const pale: HomeAlert = {
  key: "stool-pale",
  level: "yellow",
  message: "Phân bạc màu",
};

describe("AlertBanners", () => {
  it("red: solid danger card with Gọi 115 and triage", () => {
    const html = renderToStaticMarkup(<AlertBanners alerts={[red]} />);
    expect(html).toContain('role="alert"');
    expect(html).toContain("rounded-[28px] bg-danger-solid");
    expect(html).toContain("text-on-danger");
    expect(html).toContain('href="tel:115"');
    expect(html).toContain("bg-bg");
    expect(html).toContain("text-danger");
    expect(html).toContain(`d="${ICON_PATHS.phone}"`);
    expect(html).toContain("Gọi 115</a>");
    expect(html).toContain("border-on-danger");
    // Spec 2026-12-24 (lần 2) R39: the page comes back to Hôm nay.
    expect(html).toContain('href="/trieu-chung?tu=hom-nay"');
  });

  it("yellow: glass card with a warn border; triage only for fever", () => {
    const html = renderToStaticMarkup(<AlertBanners alerts={[fever, pale]} />);
    expect(html.match(/border-warn!/g)).toHaveLength(2);
    expect(html).toContain("text-warn-ink");
    expect(html).toContain(">Bé sốt nhẹ</p>");
    expect(html.match(/href="\/trieu-chung\?tu=hom-nay"/g)).toHaveLength(1);
    expect(html).not.toContain('href="/trieu-chung"');
    expect(html).not.toContain("tel:115");
  });

  // Spec 2026-12-30 §5.3: the first banner lies over the foot of the scene.
  it("F/C2: a yellow banner is strong glass, a red one is solid", () => {
    const html = renderToStaticMarkup(
      <AlertBanners alerts={[red, fever, pale]} />,
    );
    const [danger, ...yellow] = [
      ...html.matchAll(/<div role="alert" class="([^"]*)"/g),
    ].map((match) => match[1].split(" "));
    expect(danger).toContain("bg-danger-solid");
    expect(danger.filter((name) => name.startsWith("glass"))).toEqual([]);
    expect(yellow).toHaveLength(2);
    for (const names of yellow) {
      expect(names).toContain("glass-strong");
      expect(names).toContain("border-warn!");
    }
  });

  it("renders nothing without alerts", () => {
    expect(renderToStaticMarkup(<AlertBanners alerts={[]} />)).toBe("");
  });
});

// Spec 2026-11-26 §7.2: the invite to start an illness episode, inside the
// fever banner, after what the banner already says and offers.
describe("AlertBanners with the invite", () => {
  const QUESTION =
    "Mở một đợt ốm để gom nhiệt độ, thuốc và triệu chứng vào một chỗ?";
  const feverHigh: HomeAlert = {
    key: "fever-high",
    level: "red",
    message: "Sốt rất cao: cần đi khám ngay.",
  };
  const invite = (alertKey: string, over: Partial<BannerInvite> = {}) => ({
    alertKey,
    busy: false,
    onStart: () => {},
    onDismiss: () => {},
    ...over,
  });
  const render = (alerts: HomeAlert[], value: BannerInvite | null) =>
    renderToStaticMarkup(<AlertBanners alerts={alerts} invite={value} />);
  // The banner (a direct child of the list) that holds a text.
  const bannerWith = (html: string, text: string) =>
    html
      .split('role="alert"')
      .slice(1)
      .find((part) => part.includes(text)) ?? "";

  // Spec 2026-12-24 (lần 2) R42: the screen is called Kiểm tra triệu chứng.
  it("yellow: the question and two buttons after Kiểm tra triệu chứng", () => {
    const html = render([fever, pale], invite("fever"));
    const banner = bannerWith(html, ">Bé sốt nhẹ</p>");
    const order = [
      ">Bé sốt nhẹ</p>",
      ">Kiểm tra triệu chứng</a>",
      `>${QUESTION}</p>`,
      ">Bắt đầu đợt ốm</button>",
      ">Không</button>",
    ].map((mark) => banner.indexOf(mark));
    expect(order.every((index) => index > -1)).toBe(true);
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(banner).toMatch(/<button[^>]*min-h-11[^>]*border-warn[^>]*>Bắt đầu/);
    // Only in the banner it rides on.
    expect(html.match(/Bắt đầu đợt ốm/g)).toHaveLength(1);
    expect(bannerWith(html, ">Phân bạc màu</p>")).not.toContain(QUESTION);
  });

  it("red: after Gọi 115 and Kiểm tra triệu chứng, in the banner's own colours", () => {
    const html = render([feverHigh, red], invite("fever-high"));
    const banner = bannerWith(html, "Sốt rất cao");
    expect(banner.indexOf("Gọi 115</a>")).toBeLessThan(
      banner.indexOf(QUESTION),
    );
    const triage = banner.indexOf(">Kiểm tra triệu chứng</a>");
    expect(triage).toBeGreaterThan(-1);
    expect(triage).toBeLessThan(banner.indexOf(QUESTION));
    expect(banner).toMatch(
      /<button[^>]*min-h-11[^>]*border-on-danger[^>]*>Bắt đầu đợt ốm/,
    );
    expect(banner).toMatch(/<button[^>]*border-on-danger[^>]*>Không/);
    expect(bannerWith(html, "Rất ít tã ướt")).not.toContain(QUESTION);
  });

  it("the banners are unchanged without the invite", () => {
    expect(render([fever, feverHigh], null)).toBe(
      renderToStaticMarkup(<AlertBanners alerts={[fever, feverHigh]} />),
    );
    expect(render([fever], null)).not.toContain(QUESTION);
    // An invite for a banner that is not shown shows nowhere.
    expect(render([pale], invite("fever"))).not.toContain(QUESTION);
  });

  it("each button reports its tap; Bắt đầu đợt ốm waits while the episode is on its way", () => {
    const onStart = vi.fn();
    const onDismiss = vi.fn();
    // The invite is its own small component inside the banner: draw it too.
    const [part] = findElements(
      AlertBanners({
        alerts: [fever],
        invite: invite("fever", { onStart, onDismiss }),
      }),
      (el) => "invite" in el.props && typeof el.type === "function",
    );
    const draw = part.type as (props: typeof part.props) => ReactNode;
    const buttons = findElements(
      draw(part.props),
      (el) => el.type === "button",
    );
    expect(buttons.map((button) => button.props.children)).toEqual([
      "Bắt đầu đợt ốm",
      "Không",
    ]);
    for (const button of buttons) (button.props.onClick as () => void)();
    expect(onStart).toHaveBeenCalledOnce();
    expect(onDismiss).toHaveBeenCalledOnce();
    expect(render([fever], invite("fever", { busy: true }))).toMatch(
      /<button[^>]*disabled=""[^>]*>Bắt đầu đợt ốm</,
    );
  });
});

// Spec 2026-12-24 (lần 2) R28–R30: the pill and the red notice are two
// pieces. The pill is laid into the head of the page by whoever draws it.
describe("SyncPillView", () => {
  it("is a small glass pill with a clock, no emoji", () => {
    const html = renderToStaticMarkup(<SyncPillView count={3} />);
    expect(html).toContain(">3 mục chờ đồng bộ</span>");
    expect(html).toContain("glass");
    expect(html).toContain("rounded-full");
    expect(html).toContain("min-h-8");
    expect(html).toContain(`d="${ICON_PATHS.clock}"`);
    expect(html).not.toContain("⏳");
    expect(html).toMatch(
      /^<p role="status" aria-label="3 mục chờ đồng bộ" class="[^"]*">/,
    );
    expect(html).toContain("print:hidden");
  });

  it("is never squeezed or wrapped, and no longer places itself in a column", () => {
    const html = renderToStaticMarkup(<SyncPillView count={3} />);
    const pill = /<p [^>]*class="([^"]*)"/.exec(html)?.[1] ?? "";
    expect(pill).toContain("shrink-0");
    expect(pill).toContain("whitespace-nowrap");
    expect(pill).not.toContain("self-start");
  });

  // R30: beside a button of the title row only the clock and the number show;
  // the name stays whole for a screen reader.
  it("short: the clock and the number, with the whole name read out", () => {
    const html = renderToStaticMarkup(<SyncPillView count={3} short />);
    expect(html).toContain('aria-label="3 mục chờ đồng bộ"');
    expect(html).toContain(`d="${ICON_PATHS.clock}"`);
    expect(html).toContain("<span>3</span>");
    expect(html).not.toContain(">3 mục chờ đồng bộ<");
  });

  // R88.
  it("prints a count of a hundred and more in full, in both forms", () => {
    const full = renderToStaticMarkup(<SyncPillView count={120} />);
    expect(full).toContain('aria-label="120 mục chờ đồng bộ"');
    expect(full).toContain("<span>120 mục chờ đồng bộ</span>");
    expect(full).not.toContain("truncate");
    const short = renderToStaticMarkup(<SyncPillView count={120} short />);
    expect(short).toContain('aria-label="120 mục chờ đồng bộ"');
    expect(short).toContain("<span>120</span>");
  });

  it("draws nothing when all is synced", () => {
    expect(renderToStaticMarkup(<SyncPillView count={0} />)).toBe("");
    expect(renderToStaticMarkup(<SyncPillView count={0} short />)).toBe("");
  });
});

// The real hook reads IndexedDB; here two writes are waiting.
vi.mock("@/lib/hooks/useOutboxEntries", () => ({
  useOutboxEntries: () => [{}, {}],
}));

describe("SyncPill", () => {
  it("counts the user's queued writes and keeps the form it was asked for", () => {
    expect(renderToStaticMarkup(<SyncPill userId="u1" />)).toContain(
      "<span>2 mục chờ đồng bộ</span>",
    );
    const short = renderToStaticMarkup(<SyncPill userId="u1" short />);
    expect(short).toContain('aria-label="2 mục chờ đồng bộ"');
    expect(short).toContain("<span>2</span>");
  });
});

describe("SyncNoticeView", () => {
  it("shows a refused write in the flow of the page, and nothing otherwise", () => {
    expect(renderToStaticMarkup(<SyncNoticeView dropped="hết quyền" />)).toBe(
      '<p role="alert" class="rounded-[16px] bg-danger-soft p-3 text-[15px] text-danger-ink print:hidden">Không lưu được: hết quyền.</p>',
    );
    expect(renderToStaticMarkup(<SyncNoticeView dropped={null} />)).toBe("");
  });
});
