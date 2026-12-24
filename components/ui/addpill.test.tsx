import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ICON_PATHS } from "@/lib/ui/icons";
import { AddPill } from "./AddPill";
import { hostElements } from "./testTree";

// Spec 2026-12-24 R63.
describe("AddPill", () => {
  const pill = (
    <AddPill label="Thêm" aria-label="Thêm kỷ niệm" onClick={() => {}} />
  );

  it("is an accent pill, 44 px tall at least, with a plus before its word", () => {
    const html = renderToStaticMarkup(pill);
    expect(html).toMatch(
      /^<button type="button" aria-label="Thêm kỷ niệm" class="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-full bg-accent px-4 text-\[15px\] font-semibold text-on-accent">/,
    );
    expect(html).toMatch(
      new RegExp(
        `<svg[^>]*width="18" height="18"[^>]*><path d="${ICON_PATHS.plus}"[^>]*></path></svg>Thêm</button>$`,
      ),
    );
  });

  it("calls onClick without the event", () => {
    let calls = 0;
    const element = AddPill({
      label: "Thêm",
      "aria-label": "Thêm lần đo",
      onClick: () => {
        calls += 1;
      },
    });
    const [button] = hostElements(element, "button");
    (button.props.onClick as () => void)();
    expect(calls).toBe(1);
    expect(button.props["aria-label"]).toBe("Thêm lần đo");
  });
});
