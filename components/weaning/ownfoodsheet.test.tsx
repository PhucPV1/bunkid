import {
  isValidElement,
  type ComponentProps,
  type ReactElement,
  type ReactNode,
} from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Sheet } from "@/components/ui/Sheet";
import { keptState } from "@/components/ui/testState";
import { hostElements, type TreeProps } from "@/components/ui/testTree";
import type { OwnFoodRow } from "@/lib/supabase/rows";
import { OwnFoodSheet } from "./OwnFoodSheet";

// The write of the sheet, in place of the server: what "Lưu món" would send.
const mutate = vi.hoisted(() => vi.fn());
// What the test decides: the network, a write in flight, and what the hook of
// the write was asked with.
const state = vi.hoisted(() => ({
  online: true,
  pending: false,
  asked: [] as unknown[][],
}));
// What the sheet hands its Sheet, which is still drawn.
const seen = vi.hoisted(() => ({
  sheet: null as ComponentProps<typeof Sheet> | null,
}));
vi.mock("react", async (importOriginal) => {
  const { withKeptState } = await import("@/components/ui/testState");
  return withKeptState(await importOriginal<typeof import("react")>());
});
vi.mock("@/lib/data/ownFoods", () => ({
  useAddOwnFood: (...args: unknown[]) => {
    state.asked.push(args);
    return { mutate, isPending: state.pending };
  },
}));
vi.mock("@/lib/hooks/useOnline", () => ({ useOnline: () => state.online }));
vi.mock("@/components/ui/Sheet", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/components/ui/Sheet")>();
  return {
    ...actual,
    Sheet: (props: ComponentProps<typeof Sheet>) => {
      seen.sheet = props;
      return actual.Sheet(props);
    },
  };
});

const onSaved = vi.fn();
const onClose = vi.fn();
// The names of the own foods the device knows.
let taken: string[] = [];

beforeEach(() => {
  keptState.reset();
  seen.sheet = null;
  state.online = true;
  state.pending = false;
  state.asked = [];
  taken = [];
  mutate.mockReset();
  onSaved.mockReset();
  onClose.mockReset();
});

const render = () => {
  keptState.rewind();
  return renderToStaticMarkup(
    <OwnFoodSheet
      babyId="b1"
      taken={taken}
      onSaved={onSaved}
      onClose={onClose}
    />,
  );
};
const nameInput = () => hostElements(seen.sheet?.children, "input")[0];
// Typing in "Tên món", then the sheet as it is drawn after it.
const typeName = (value: string) => {
  (nameInput().props.onChange as (event: unknown) => void)({
    target: { value },
  });
  return render();
};
const textOf = (node: ReactNode): string =>
  typeof node === "string" || typeof node === "number"
    ? String(node)
    : Array.isArray(node)
      ? node.map(textOf).join("")
      : isValidElement<TreeProps>(node)
        ? textOf(node.props.children)
        : "";
// A tap on each button of the form, by what it says.
const press = (...labels: string[]) => {
  let html = "";
  for (const label of labels) {
    const found = hostElements(seen.sheet?.children, "button").filter(
      (button: ReactElement<TreeProps>) =>
        textOf(button.props.children) === label,
    );
    expect(found, label).toHaveLength(1);
    (found[0].props.onClick as () => void)();
    html = render();
  }
  return html;
};
// "Lưu món": the form is sent, as the button and the Enter key both do.
const pressSave = () => {
  const [form] = hostElements(seen.sheet?.children, "form");
  (form.props.onSubmit as (event: unknown) => void)({ preventDefault() {} });
  return render();
};
const alertOf = (html: string) =>
  /<p role="alert"[^>]*>([^<]*)<\/p>/.exec(html)?.[1] ?? null;
const classOf = (attrs: string) => / class="([^"]*)"/.exec(attrs)?.[1] ?? "";
const has = (classes: string, name: string) =>
  classes.split(" ").includes(name);
// The buttons of one group of the form, by the group's name.
const groupOf = (html: string, label: string) => {
  const inner =
    new RegExp(`<div role="group" aria-label="${label}"[^>]*>(.*?)</div>`).exec(
      html,
    )?.[1] ?? "";
  return [...inner.matchAll(/<button([^>]*)>([^<]*)<\/button>/g)].map(
    (match) => ({
      attrs: match[1],
      classes: classOf(match[1]),
      text: match[2],
    }),
  );
};
const chipOf = (html: string, text: string) =>
  [
    ...groupOf(html, "Trong món có"),
    ...groupOf(html, "Chất dễ dị ứng, nếu có"),
  ].find((button) => button.text === text);
// The attributes of the button "Lưu món".
const saveButton = (html: string) =>
  /<button([^>]*)>Lưu món<\/button>/.exec(html)?.[1] ?? "";

type Handlers = {
  onSuccess: (row: OwnFoodRow) => void;
  onError: (error: unknown) => void;
};
const sent = (call = 0) => mutate.mock.calls[call] as [unknown, Handlers];

const GROUPS = ["Tinh bột", "Đạm", "Rau quả", "Chất béo"];
const ALLERGENS = [
  "Trứng",
  "Sữa bò",
  "Cá",
  "Tôm, cua",
  "Đậu phộng",
  "Lúa mì",
  "Đậu nành",
  "Mè",
  "Hạt cây",
];
const SUP: OwnFoodRow = {
  id: "0b9d8f6e-3c2a-4e1b-9a7d-5f4c3b2a1e03",
  name: "Súp bí đỏ hộp",
  groups: ["veg", "fat"],
  allergens: ["milk"],
  baby_id: "b1",
  created_by: "u1",
  created_at: "2026-12-20T02:00:00.000Z",
  updated_at: "2026-12-20T02:00:00.000Z",
};
// The soup typed with spaces around its name, its groups tapped out of order.
const fillSoup = () => {
  render();
  typeName("  Súp bí đỏ hộp ");
  return press("Chất béo", "Rau quả", "Sữa bò");
};

// Spec 2026-12-30 R17, R39, R40, R111 (T14): the screen where a food of the
// family's own is declared.
describe("OwnFoodSheet", () => {
  it("B3 C27: opens as Món của nhà with an empty name, four groups and nine allergens, none chosen, and Lưu món", () => {
    const html = render();
    expect(state.asked).toEqual([["b1"]]);
    expect(seen.sheet).toMatchObject({
      title: "Món của nhà",
      art: "solids",
      iconColor: "cat-solids",
      dirty: false,
    });
    expect(seen.sheet?.onClose).toBe(onClose);
    // In the body, from the top.
    const body = renderToStaticMarkup(seen.sheet?.children);
    const order = [
      ">Tên món</span>",
      "<input",
      'aria-label="Trong món có"',
      ">Xem bảng thành phần trên vỏ hộp.</p>",
      'aria-label="Chất dễ dị ứng, nếu có"',
    ].map((text) => body.indexOf(text));
    expect(order.every((at) => at > -1)).toBe(true);
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(hostElements(seen.sheet?.children, "input")).toHaveLength(1);
    expect(nameInput().props.value).toBe("");
    expect(nameInput().props.maxLength).toBe(40);
    // The cursor is not put in the field: the keyboard would come up while
    // the sheet slides in.
    expect(nameInput().props.autoFocus).toBeUndefined();
    const groups = groupOf(html, "Trong món có");
    expect(groups.map((button) => button.text)).toEqual(GROUPS);
    const allergens = groupOf(html, "Chất dễ dị ứng, nếu có");
    expect(allergens.map((button) => button.text)).toEqual(ALLERGENS);
    for (const button of [...groups, ...allergens]) {
      expect(button.attrs, button.text).toContain(' type="button"');
      expect(button.attrs, button.text).toContain(' aria-pressed="false"');
      expect(has(button.classes, "min-h-11"), button.text).toBe(true);
    }
    // In the footer: the button, on, and nothing about the network.
    const footer = renderToStaticMarkup(seen.sheet?.footer);
    expect(saveButton(footer)).toContain(' type="submit"');
    expect(saveButton(footer)).not.toMatch(/ disabled=/);
    expect(saveButton(footer)).not.toContain("aria-busy");
    expect(html).not.toContain("Cần có mạng để lưu món của nhà.");
    expect(alertOf(html)).toBeNull();
  });

  // Spec 2026-12-30 R41: only a food that is there already can be deleted.
  it("E2/G1: a new food has nothing to delete, and starts empty", () => {
    const html = render();
    expect(html).not.toContain("Xóa món");
    expect(seen.sheet?.ask ?? null).toBeNull();
    expect(nameInput().props.value).toBe("");
    expect(html).not.toContain('aria-pressed="true"');
    expect(seen.sheet?.dirty).toBe(false);
  });

  it("B3 C28: a tap ticks and fills a group or an allergen, a second tap takes it off, and what was tapped makes the sheet ask before it closes", () => {
    render();
    press("Đạm");
    // A group alone is something entered.
    expect(seen.sheet?.dirty).toBe(true);
    const html = press("Sữa bò");
    for (const text of ["✓ Đạm", "✓ Sữa bò"]) {
      const chip = chipOf(html, text);
      expect(chip?.attrs, text).toContain(' aria-pressed="true"');
      for (const name of ["bg-ink", "text-bg"])
        expect(has(chip?.classes ?? "", name), `${text}: ${name}`).toBe(true);
    }
    expect(html.match(/aria-pressed="true"/g)).toHaveLength(2);
    expect(seen.sheet?.dirty).toBe(true);
    const off = press("✓ Đạm");
    expect(chipOf(off, "Đạm")?.attrs).toContain(' aria-pressed="false"');
    expect(chipOf(off, "✓ Đạm")).toBeUndefined();
    // The allergen alone still counts as something entered.
    expect(seen.sheet?.dirty).toBe(true);
  });

  it("B3 C29: Lưu món says what is missing, one thing at a time: the name, then a group, then a name that is taken", () => {
    taken = ["Bột gói gạo sữa"];
    render();
    expect(alertOf(pressSave())).toBe("Nhập tên món");
    // Spaces alone are no name: nothing to ask about before closing.
    typeName("   ");
    expect(seen.sheet?.dirty).toBe(false);
    typeName("Súp");
    // A typed name alone is something to ask about before closing.
    expect(seen.sheet?.dirty).toBe(true);
    expect(alertOf(pressSave())).toBe("Chọn ít nhất một nhóm chất");
    typeName("bột gói GẠO sữa");
    press("Tinh bột");
    expect(alertOf(pressSave())).toBe("Đã có món tên này");
    expect(mutate).not.toHaveBeenCalled();
    expect(onSaved).not.toHaveBeenCalled();
  });

  it("B3 C30: Lưu món sends the name trimmed, the groups and the allergens in their order; once saved, the new row goes to whoever opened the sheet", () => {
    fillSoup();
    expect(alertOf(pressSave())).toBeNull();
    expect(mutate).toHaveBeenCalledTimes(1);
    expect(sent()[0]).toStrictEqual({
      name: "Súp bí đỏ hộp",
      groups: ["veg", "fat"],
      allergens: ["milk"],
    });
    expect(onSaved).not.toHaveBeenCalled();
    sent()[1].onSuccess(SUP);
    expect(onSaved).toHaveBeenCalledTimes(1);
    expect(onSaved).toHaveBeenCalledWith(SUP);
    // Going back to the meal sheet is the opener's doing, not a close.
    expect(onClose).not.toHaveBeenCalled();
  });

  it("B3 C31: a name another phone has just taken, and a write that could not reach the server, each say so and leave the sheet open", () => {
    fillSoup();
    pressSave();
    sent()[1].onError({ code: "23505", message: "duplicate key" });
    expect(alertOf(render())).toBe("Đã có món tên này");
    // The line goes when the food is sent again.
    expect(alertOf(pressSave())).toBeNull();
    expect(mutate).toHaveBeenCalledTimes(2);
    sent(1)[1].onError({ message: "Failed to fetch" });
    expect(alertOf(render())).toBe("Mất kết nối mạng, thử lại sau.");
    expect(onSaved).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it("B3 C32: without the network Lưu món is off, a line says why, and sending the form writes nothing", () => {
    state.online = false;
    render();
    typeName("Súp");
    const html = press("Rau quả");
    expect(saveButton(html)).toMatch(/ disabled=""/);
    expect(html).toContain("Cần có mạng để lưu món của nhà.");
    // The Enter key sends the form without the button.
    pressSave();
    expect(mutate).not.toHaveBeenCalled();
  });

  it("B3 C33: while the food is being saved the button is busy and off", () => {
    state.pending = true;
    const html = fillSoup();
    expect(saveButton(html)).toContain(' aria-busy="true"');
    expect(saveButton(html)).toMatch(/ disabled=""/);
    // The Enter key sends the form without the button: nothing is sent twice.
    pressSave();
    expect(mutate).not.toHaveBeenCalled();
  });
});
