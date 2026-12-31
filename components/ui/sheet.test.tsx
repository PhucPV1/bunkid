import { readFileSync } from "node:fs";
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ICON_PATHS } from "@/lib/ui/icons";
import {
  ConfirmPanelView,
  DiscardConfirm,
  markAutofocus,
  Sheet,
} from "./Sheet";
import { artMark, findElements, type TreeProps } from "./testTree";

const noop = () => {};

describe("Sheet", () => {
  // Spec 2026-12-24 R15.
  it("draws an art icon in the chip when given one, in place of the line icon", () => {
    const chipOf = (html: string) =>
      /<span class="flex size-9 [^"]*">.*?<\/span>/.exec(html)?.[0] ?? "";
    const withArt = chipOf(
      renderToStaticMarkup(
        <Sheet
          open
          title="Thay tã"
          icon="drop"
          art="diaper"
          iconColor="cat-diaper"
          onClose={noop}
        >
          <p>Thân</p>
        </Sheet>,
      ),
    );
    expect(withArt).toContain("rounded-full bg-cat-diaper/15 text-cat-diaper");
    expect(withArt).toContain(artMark("diaper"));
    expect(withArt).toContain('width="24" height="24"');
    expect(withArt).not.toContain(`d="${ICON_PATHS.drop}"`);
    const artOnly = chipOf(
      renderToStaticMarkup(
        <Sheet
          open
          title="Ngủ"
          art="sleep"
          iconColor="cat-sleep"
          onClose={noop}
        >
          <p>Thân</p>
        </Sheet>,
      ),
    );
    expect(artOnly).toContain(artMark("sleep"));
    // Without a colour there is no chip, as before.
    expect(
      chipOf(
        renderToStaticMarkup(
          <Sheet open title="Ngủ" art="sleep" onClose={noop}>
            <p>Thân</p>
          </Sheet>,
        ),
      ),
    ).toBe("");
  });

  // Spec 2026-12-30 R25.
  it("A1 C7: the chip takes the orange of Ăn dặm", () => {
    const html = renderToStaticMarkup(
      <Sheet
        open
        title="Ăn dặm"
        art="solids"
        iconColor="cat-solids"
        onClose={noop}
      >
        <p>Thân</p>
      </Sheet>,
    );
    expect(html).toContain("rounded-full bg-cat-solids/15 text-cat-solids");
  });

  it("is a dialog labelled by its title, with handle, close button, body and footer", () => {
    const html = renderToStaticMarkup(
      <Sheet
        open
        title="Thay tã"
        icon="drop"
        iconColor="cat-diaper"
        onClose={noop}
        footer={<button>Lưu</button>}
      >
        <p>Thân</p>
      </Sheet>,
    );
    expect(html).toContain("<dialog");
    const labelledBy = /aria-labelledby="([^"]+)"/.exec(html)?.[1];
    expect(labelledBy).toBeTruthy();
    expect(html).toContain(`id="${labelledBy}"`);
    expect(html).toContain(">Thay tã</h2>");
    expect(html).toContain("data-sheet-handle");
    // The close button is 44 × 44, like the app's other round buttons.
    const close = /<button [^>]*aria-label="Đóng"[^>]*>/.exec(html)?.[0];
    expect(close).toContain("size-11");
    expect(close).not.toContain("size-9");
    expect(html).toContain(`d="${ICON_PATHS.drop}"`);
    expect(html).toContain("bg-cat-diaper/15 text-cat-diaper");
    expect(html).toContain("<p>Thân</p>");
    expect(html).toContain(">Lưu</button>");
    expect(html).toContain("max-h-[88dvh] rounded-[38px]");
    expect(html).toContain("glass-strong");
    expect(html).toContain("overflow-y-auto");
    expect(html).toContain("backdrop:bg-scrim");
    expect(html).not.toContain("Bỏ thay đổi?");
  });

  it("the floating variant has no handle and a smaller radius", () => {
    const html = renderToStaticMarkup(
      <Sheet open title="Ghi lại cho Bun" variant="floating" onClose={noop}>
        x
      </Sheet>,
    );
    expect(html).not.toContain("data-sheet-handle");
    expect(html).toContain("rounded-[34px]");
  });

  it("slides in with the iOS curve", () => {
    const html = renderToStaticMarkup(
      <Sheet open title="a" onClose={noop}>
        x
      </Sheet>,
    );
    expect(html).toContain(
      "animate-[kb-sheet-in_280ms_cubic-bezier(0.32,0.72,0,1)]",
    );
  });

  it("keeps the footer for a dirty sheet and no longer draws the old bottom confirm", () => {
    const html = renderToStaticMarkup(
      <Sheet
        open
        dirty
        title="Cho uống thuốc"
        onClose={noop}
        footer={<button>Lưu</button>}
      >
        <p>Thân</p>
      </Sheet>,
    );
    expect(html).toContain(">Lưu</button>");
    expect(html).not.toContain('role="alertdialog"');
    expect(html).not.toContain(">Bỏ</button>");
  });
});

describe("Sheet initial focus", () => {
  it("starts with an on-screen focus target, so iOS does not scroll to the sliding close button", () => {
    const html = renderToStaticMarkup(
      <Sheet open title="Thay tã" onClose={noop}>
        <p>Thân</p>
      </Sheet>,
    );
    expect(html).toMatch(
      /<dialog[^>]*><span tabindex="-1" class="fixed top-0 left-0 size-px outline-none"><\/span>/,
    );
  });

  it("marks that target with the real autofocus attribute that showModal() looks for", () => {
    const set: string[] = [];
    markAutofocus({
      setAttribute: (name: string) => set.push(name),
    } as unknown as HTMLElement);
    markAutofocus(null);
    expect(set).toEqual(["autofocus"]);
  });
});

describe("DiscardConfirm", () => {
  const html = renderToStaticMarkup(
    <DiscardConfirm onDiscard={noop} onKeep={noop} />,
  );

  it("is a modal alert dialog labelled by its title and described by its line", () => {
    expect(html).toContain('role="alertdialog"');
    expect(html).toContain('aria-modal="true"');
    const labelledBy = /aria-labelledby="([^"]+)"/.exec(html)?.[1];
    const describedBy = /aria-describedby="([^"]+)"/.exec(html)?.[1];
    expect(labelledBy).toBeTruthy();
    expect(describedBy).toBeTruthy();
    expect(html).toContain(`id="${labelledBy}"`);
    expect(html).toContain(`id="${describedBy}"`);
    expect(html).toMatch(/<h3[^>]*>Bỏ thay đổi\?<\/h3>/);
    expect(html).toContain(">Những gì vừa nhập sẽ không được lưu.</p>");
  });

  it("puts Bỏ thay đổi (danger) above Tiếp tục nhập (secondary)", () => {
    const discard = html.indexOf(">Bỏ thay đổi</button>");
    const keep = html.indexOf(">Tiếp tục nhập</button>");
    expect(discard).toBeGreaterThan(-1);
    expect(keep).toBeGreaterThan(discard);
    expect(html).toContain("bg-danger-solid text-on-danger");
    expect(html).toContain("data-keep");
  });

  it("sits in the middle of a dimmed full-screen layer, solid so iOS cannot paint it white", () => {
    expect(html).toContain(
      "fixed inset-0 z-10 flex items-center justify-center bg-black/40 p-6",
    );
    expect(html).toContain("animate-[kb-fade-in_180ms_ease-out]");
    expect(html).toContain("max-w-[300px]");
    expect(html).toContain("rounded-[28px] bg-glass-solid");
    expect(html).toContain(
      "animate-[kb-pop-in_180ms_cubic-bezier(0.32,0.72,0,1)]",
    );
    expect(html).not.toContain("glass-strong");
  });
});

// Spec 2026-12-24 (lần 2) R73: a question of the sheet's owner, drawn over
// the sheet in the look of "Bỏ thay đổi?".
describe("Sheet with a question (ask)", () => {
  const ask = {
    title: "Xóa bản ghi này?",
    confirm: "Xóa",
    keep: "Giữ lại",
    onConfirm: noop,
    onKeep: noop,
  };
  const html = renderToStaticMarkup(
    <Sheet open title="Bản ghi" onClose={noop} ask={ask}>
      <p>Thân</p>
    </Sheet>,
  );
  const panel = html.slice(html.indexOf('<div class="fixed inset-0 z-10'));

  it("draws the question inside the dialog, over the sheet, as a modal alert dialog named by its title", () => {
    expect(html.match(/role="alertdialog"/g)).toHaveLength(1);
    expect(html.indexOf("</dialog>")).toBeGreaterThan(
      html.indexOf('role="alertdialog"'),
    );
    expect(panel).toContain('aria-modal="true"');
    const labelledBy = /aria-labelledby="([^"]+)"/.exec(panel)?.[1];
    expect(panel).toContain(
      `<h3 id="${labelledBy}" class="text-[19px] leading-6 font-bold text-ink">Xóa bản ghi này?</h3>`,
    );
    // No line under the title, so nothing to be described by.
    expect(panel).not.toContain("aria-describedby");
    expect(panel).not.toContain("<p");
    expect(panel).not.toContain("Bỏ thay đổi");
  });

  // Spec 2026-12-30 R41.
  it("E2/C24: a question with a line under its title draws it and is described by it", () => {
    const told = renderToStaticMarkup(
      <Sheet
        open
        title="Món của nhà"
        onClose={noop}
        ask={{ ...ask, body: "Các bữa đã ghi vẫn giữ nguyên." }}
      >
        <p>Thân</p>
      </Sheet>,
    );
    const over = told.slice(told.indexOf('<div class="fixed inset-0 z-10'));
    const describedBy = /aria-describedby="([^"]+)"/.exec(over)?.[1];
    expect(describedBy).toBeTruthy();
    expect(over).toMatch(
      new RegExp(
        `<p id="${describedBy}" class="[^"]*text-muted">Các bữa đã ghi vẫn giữ nguyên\\.</p>`,
      ),
    );
  });

  it("puts Xóa (danger) above Giữ lại (secondary), each 44 px tall or more", () => {
    const buttons = [
      ...panel.matchAll(/<button([^>]*)>([^<]+)<\/button>/g),
    ].map((m) => [m[2], m[1]]);
    expect(buttons.map(([label]) => label)).toEqual(["Xóa", "Giữ lại"]);
    expect(buttons[0][1]).toContain("bg-danger-solid text-on-danger");
    expect(buttons[1][1]).toContain("glass text-ink");
    expect(buttons[1][1]).toContain("data-keep");
    for (const [, attrs] of buttons) expect(attrs).toContain("min-h-[50px]");
  });

  it("has the look of Bỏ thay đổi?: a solid box in the middle of a dimmed layer", () => {
    const discard = renderToStaticMarkup(
      <DiscardConfirm onDiscard={noop} onKeep={noop} />,
    );
    const classes = (text: string) =>
      [...text.matchAll(/class="([^"]*)"/g)].map((m) => m[1]);
    // The same classes, but for the line under the title it does not have.
    expect(classes(panel)).toEqual(
      classes(discard).filter((c) => !c.includes("text-muted")),
    );
  });

  it("no question: the sheet is as before", () => {
    const plain = renderToStaticMarkup(
      <Sheet open title="Bản ghi" onClose={noop} ask={null}>
        <p>Thân</p>
      </Sheet>,
    );
    expect(plain).not.toContain('role="alertdialog"');
  });

  // R73: "Esc … đóng bảng, không xóa". Esc reaches the sheet as the cancel
  // event of its dialog; the close button asks the same way.
  it("Esc and the close button mean Giữ lại: the question is declined and the sheet is not closed", () => {
    const onKeep = vi.fn();
    const onClose = vi.fn();
    let drawn: ReactElement<TreeProps> | null = null;
    function Probe() {
      drawn = Sheet({
        open: true,
        title: "Bản ghi",
        onClose,
        ask: { ...ask, onKeep },
        children: null,
      }) as ReactElement<TreeProps>;
      return drawn;
    }
    renderToStaticMarkup(<Probe />);
    const dialog = drawn as unknown as ReactElement<TreeProps>;
    (dialog.props.onCancel as (event: unknown) => void)({
      preventDefault() {},
    });
    expect(onKeep).toHaveBeenCalledOnce();
    const [close] = findElements(dialog, (el) => el.props.label === "Đóng");
    (close.props.onClick as () => void)();
    expect(onKeep).toHaveBeenCalledTimes(2);
    expect(onClose).not.toHaveBeenCalled();
  });

  it("the buttons answer; a tap on the dark area keeps, a tap in the box does nothing", () => {
    const onConfirm = vi.fn();
    const onKeep = vi.fn();
    const tree = ConfirmPanelView({
      ...ask,
      onConfirm,
      onKeep,
      titleId: "t",
      bodyId: "b",
    });
    const button = (label: string) =>
      findElements(tree, (el) => el.props.children === label)[0];
    (button("Xóa").props.onClick as () => void)();
    expect(onConfirm).toHaveBeenCalledOnce();
    expect(onKeep).not.toHaveBeenCalled();
    (button("Giữ lại").props.onClick as () => void)();
    expect(onKeep).toHaveBeenCalledOnce();
    const click = tree.props.onClick as (event: unknown) => void;
    const layer = {};
    click({ target: {}, currentTarget: layer });
    expect(onKeep).toHaveBeenCalledOnce();
    click({ target: layer, currentTarget: layer });
    expect(onKeep).toHaveBeenCalledTimes(2);
    expect(onConfirm).toHaveBeenCalledOnce();
  });
});

describe("Sheet closing (spec 2026-11-17 §3)", () => {
  const css = readFileSync("app/globals.css", "utf8");

  it("travels past the gap under the panel, so a floating sheet leaves the screen", () => {
    const floating = renderToStaticMarkup(
      <Sheet open title="Ghi lại cho Bun" variant="floating" onClose={noop}>
        x
      </Sheet>,
    );
    const bottom = renderToStaticMarkup(
      <Sheet open title="a" onClose={noop}>
        x
      </Sheet>,
    );
    expect(floating).toContain("--kb-sheet-gap:104px");
    expect(bottom).toContain("--kb-sheet-gap:8px");
    expect(floating).toContain("will-change-transform");
    expect(
      css.match(/translateY\(calc\(100% \+ var\(--kb-sheet-gap, 0px\)\)\)/g),
    ).toHaveLength(2);
  });

  it("is not marked closing while open", () => {
    const html = renderToStaticMarkup(
      <Sheet open title="a" onClose={noop}>
        x
      </Sheet>,
    );
    expect(html).not.toContain("data-closing");
  });

  it("fades the scrim and drops the blur while closing, also under reduced motion", () => {
    expect(css).toContain("@keyframes kb-fade-out");
    expect(css).toMatch(
      /dialog\[data-closing\]::backdrop \{\s*animation: kb-fade-out 280ms ease-in forwards;/,
    );
    expect(css).toMatch(
      /dialog\[data-closing\] > \.glass-strong \{[^}]*backdrop-filter: none;/,
    );
    expect(css).toMatch(
      /prefers-reduced-motion: reduce\) \{\s*\*,\s*::before,\s*::after,\s*::backdrop \{/,
    );
  });
});
