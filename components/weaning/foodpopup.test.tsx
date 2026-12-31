import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { Button } from "@/components/ui/Button";
import { findElements } from "@/components/ui/testTree";
import { FoodPopup } from "./FoodPopup";

const REACTED = {
  tried: true,
  lines: [
    "Lần đầu 25/12/2026",
    "Đã ăn 1 lần",
    "Phản ứng 25/12: mẩn đỏ; sưng mặt, môi, lưỡi hoặc họng",
  ],
  note: "quanh miệng",
};
const UNTRIED = {
  tried: false,
  lines: ["Bun chưa thử món này."],
  note: null,
};
// The buttons of the popup, in order: what each reads, and its classes.
const buttonsOf = (html: string) =>
  [
    ...html.matchAll(
      /<button type="button" class="([^"]*)">([^<]*)<\/button>/g,
    ),
  ].map((match) => ({ text: match[2], classes: match[1].split(" ") }));

// Spec 2026-12-30 R54 (T17).
describe("FoodPopup", () => {
  it("E2/C17: the name, each fact on its own line, the note on another, then Ghi phản ứng above Đã hiểu", () => {
    const onReaction = vi.fn();
    const props = {
      name: "Sữa chua",
      facts: REACTED,
      onReaction,
      onEdit: null,
      onClose: () => {},
    };
    const html = renderToStaticMarkup(<FoodPopup {...props} />);
    expect(html).toMatch(/^<dialog /);
    expect(html).toMatch(/<h2 [^>]*>Sữa chua<\/h2>/);
    const lines = [...html.matchAll(/<p[^>]*>([^<]*)<\/p>/g)].map(
      (match) => match[1],
    );
    expect(lines).toEqual([...REACTED.lines, "quanh miệng"]);
    const buttons = buttonsOf(html);
    expect(buttons.map((button) => button.text)).toEqual([
      "Ghi phản ứng",
      "Đã hiểu",
    ]);
    for (const name of ["bg-accent", "w-full"])
      expect(buttons[0].classes).toContain(name);
    const [button] = findElements(
      FoodPopup(props),
      (el) => el.type === Button && el.props.children === "Ghi phản ứng",
    );
    (button.props.onClick as (event: unknown) => void)({ type: "click" });
    expect(onReaction.mock.calls).toEqual([[]]);
  });

  it("E2/C18: a food of the family's own that was not tried: Sửa món above Đã hiểu, no Ghi phản ứng", () => {
    const onEdit = vi.fn();
    const props = {
      name: "Súp bí đỏ hộp",
      facts: UNTRIED,
      onReaction: null,
      onEdit,
      onClose: () => {},
    };
    const html = renderToStaticMarkup(<FoodPopup {...props} />);
    const buttons = buttonsOf(html);
    expect(buttons.map((button) => button.text)).toEqual([
      "Sửa món",
      "Đã hiểu",
    ]);
    for (const name of ["glass", "w-full"])
      expect(buttons[0].classes).toContain(name);
    const [button] = findElements(
      FoodPopup(props),
      (el) => el.type === Button && el.props.children === "Sửa món",
    );
    (button.props.onClick as (event: unknown) => void)({ type: "click" });
    expect(onEdit.mock.calls).toEqual([[]]);
  });

  it("E2/C17, C18: both buttons, the reaction first; with neither only Đã hiểu", () => {
    const texts = (onReaction: (() => void) | null, onEdit = onReaction) =>
      buttonsOf(
        renderToStaticMarkup(
          <FoodPopup
            name="Bột gói gạo sữa"
            facts={UNTRIED}
            onReaction={onReaction}
            onEdit={onEdit}
            onClose={() => {}}
          />,
        ),
      ).map((button) => button.text);
    expect(texts(() => {})).toEqual(["Ghi phản ứng", "Sửa món", "Đã hiểu"]);
    expect(texts(null)).toEqual(["Đã hiểu"]);
  });
});
