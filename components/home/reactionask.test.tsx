import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { artMark, findElements } from "@/components/ui/testTree";
import { ReactionAskCard } from "./ReactionAskCard";

const TEXT = {
  title: "Bun vừa thử trứng lần đầu",
  sub: "Lúc 09:10. Từ đó đến giờ bé có nổi mẩn, nôn hay gì lạ không?",
};

// Spec 2026-12-30 R60 (T19).
describe("ReactionAskCard", () => {
  it("E1/C21: the art of Ăn dặm, the two lines, then Không có gì and Ghi phản ứng side by side", () => {
    const html = renderToStaticMarkup(
      <ReactionAskCard {...TEXT} onNothing={() => {}} onReaction={() => {}} />,
    );
    // Spec 2026-12-30 §5.3: the first card of Hôm nay lies over the foot of the
    // scene. On the thin glass its small line read at 3.8:1 in Tối and 3.3:1 in
    // Ban đêm (measured in Chrome on 2026-12-31); on the strong glass of the
    // status card it reads at 4.8:1 or more in all seven themes.
    expect(html).toMatch(/^<section class="glass-strong /);
    expect(html).toMatch(/<span class="[^"]*\bbg-cat-solids\/15\b[^"]*">/);
    expect(html).toContain(artMark("solids"));
    expect(html).toMatch(/<h2 [^>]*>Bun vừa thử trứng lần đầu<\/h2>/);
    expect(html).toContain(`>${TEXT.sub}</p>`);
    const buttons = [
      ...html.matchAll(
        /<button type="button" class="([^"]*)">([^<]*)<\/button>/g,
      ),
    ].map((match) => ({ text: match[2], classes: match[1].split(" ") }));
    expect(buttons.map((button) => button.text)).toEqual([
      "Không có gì",
      "Ghi phản ứng",
    ]);
    expect(buttons[0].classes).not.toContain("bg-accent");
    expect(buttons[1].classes).toContain("bg-accent");
    for (const { classes } of buttons) expect(classes).toContain("min-h-11");
    expect(html).toContain('<div class="grid grid-cols-2 gap-2">');
  });

  it("E1/C21: each button calls its own handler, once, without the click event", () => {
    const onNothing = vi.fn();
    const onReaction = vi.fn();
    const card = ReactionAskCard({ ...TEXT, onNothing, onReaction });
    const press = (text: string) => {
      const [button] = findElements(card, (el) => el.props.children === text);
      (button.props.onClick as (event: unknown) => void)({ type: "click" });
    };
    press("Không có gì");
    expect(onNothing.mock.calls).toEqual([[]]);
    expect(onReaction).not.toHaveBeenCalled();
    press("Ghi phản ứng");
    expect(onReaction.mock.calls).toEqual([[]]);
    expect(onNothing).toHaveBeenCalledTimes(1);
  });
});
