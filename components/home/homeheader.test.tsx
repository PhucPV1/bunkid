import { isValidElement, type ReactElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ICON_PATHS } from "@/lib/ui/icons";
import { HomeHeader, HomeHeaderView } from "./HomeHeader";

type AnyProps = Record<string, unknown> & { children?: ReactNode };

// Finds an element (host or component, e.g. <IconButton />) by its `label` or `aria-label` prop.
function findByLabel(
  node: ReactNode,
  label: string,
): ReactElement<AnyProps> | undefined {
  if (Array.isArray(node)) {
    for (const child of node) {
      const found = findByLabel(child, label);
      if (found) return found;
    }
    return undefined;
  }
  if (!isValidElement<AnyProps>(node)) return undefined;
  if (node.props.label === label || node.props["aria-label"] === label)
    return node;
  return findByLabel(node.props.children, label);
}

const day = renderToStaticMarkup(
  <HomeHeaderView
    name="bun"
    greeting="Chào buổi trưa"
    night={false}
    onToggleNight={() => {}}
  />,
);

describe("HomeHeaderView", () => {
  // Spec 2026-12-24 R20.
  it("links the app icon, the greeting and the name to Cài đặt; the age is not here", () => {
    expect(day).toContain('href="/cai-dat"');
    expect(day).toMatch(
      /<img[^>]*src="\/icons\/icon.svg"[^>]*width="44"[^>]*height="44"/,
    );
    expect(day).not.toContain(">B</span>");
    expect(day).toContain(
      '<span class="text-[13px] leading-[18px] font-semibold whitespace-nowrap text-ink/80">Chào buổi trưa</span><span class="truncate text-xl leading-6 font-bold">bun</span>',
    );
    expect(day).not.toContain("tháng");
    expect(day).not.toContain("Xin chào");
  });

  // Spec 2026-12-24 (lần 2) R39: the page comes back to Hôm nay.
  it("has an emergency button that opens /khan-cap, saying it came from Hôm nay", () => {
    expect(day).toContain('href="/khan-cap?tu=hom-nay"');
    expect(day).toContain('aria-label="Khẩn cấp"');
    expect(day).toContain("text-danger");
    expect(day).toContain(`d="${ICON_PATHS.phone}"`);
  });

  // Spec 2026-11-19 §3.1: moon, Cài đặt, Khẩn cấp, each a 44 px circle.
  it("has a glass Cài đặt link between the moon and the emergency button", () => {
    const tree = HomeHeaderView({
      name: "Bun",
      greeting: "x",
      night: false,
      onToggleNight: () => {},
    });
    const settings = findByLabel(tree, "Cài đặt");
    expect(settings?.props.href).toBe("/cai-dat");
    expect(settings?.props.className).toContain("glass");
    const icon = settings?.props.children as ReactElement<AnyProps>;
    expect(icon.props).toMatchObject({ name: "sliders", size: 20 });
    expect(day).toContain(`d="${ICON_PATHS.sliders}"`);

    const tags = ["Bật chế độ ban đêm", "Cài đặt", "Khẩn cấp"].map((label) =>
      day.match(new RegExp(`<(?:a|button)[^>]*aria-label="${label}"[^>]*>`)),
    );
    for (const tag of tags) {
      expect(tag?.[0]).toContain("size-11");
      expect(tag?.[0]).toContain("rounded-full");
    }
    const at = tags.map((tag) => tag?.index ?? -1);
    expect(at[0]).toBeGreaterThan(-1);
    expect(at[1]).toBeGreaterThan(at[0]);
    expect(at[2]).toBeGreaterThan(at[1]);
  });

  it("the moon button says what it will do and shows the state", () => {
    expect(day).toContain('aria-label="Bật chế độ ban đêm"');
    expect(day).toContain('aria-pressed="false"');
    expect(day.match(/<button/g)).toHaveLength(1);
    const night = renderToStaticMarkup(
      <HomeHeaderView name="Bun" greeting="x" night onToggleNight={() => {}} />,
    );
    expect(night).toContain('aria-label="Tắt chế độ ban đêm"');
    expect(night).toContain('aria-pressed="true"');
    expect(night).toContain('fill="currentColor"');
    expect(night).toContain(`d="${ICON_PATHS.moon}"`);
  });

  it("pressing the moon calls onToggleNight", () => {
    const onToggleNight = vi.fn();
    const tree = HomeHeaderView({
      name: "Bun",
      greeting: "x",
      night: false,
      onToggleNight,
    });
    const moon = findByLabel(tree, "Bật chế độ ban đêm");
    (moon?.props.onClick as () => void)();
    expect(onToggleNight).toHaveBeenCalledOnce();
  });
});

describe("HomeHeader", () => {
  it("renders the day state on the server", () => {
    const html = renderToStaticMarkup(
      <HomeHeader name="Bun" greeting="Chào buổi tối" />,
    );
    expect(html).toContain('aria-label="Bật chế độ ban đêm"');
  });
});
