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
import { OwnFoodEditSheet } from "./OwnFoodEditSheet";

// The two writes of the sheet, in place of the server.
const update = vi.hoisted(() => vi.fn());
const remove = vi.hoisted(() => vi.fn());
// What the test decides: the network, and a write in flight; and what the two
// hooks were asked with.
const state = vi.hoisted(() => ({
  online: true,
  saving: false,
  deleting: false,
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
  useUpdateOwnFood: (...args: unknown[]) => {
    state.asked.push(["update", ...args]);
    return { mutate: update, isPending: state.saving };
  },
  useDeleteOwnFood: (...args: unknown[]) => {
    state.asked.push(["delete", ...args]);
    return { mutate: remove, isPending: state.deleting };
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

// A bought cereal, with its groups written out of order.
const CEREAL: OwnFoodRow = {
  id: "0b9d8f6e-3c2a-4e1b-9a7d-5f4c3b2a1e01",
  name: "Bột gói gạo sữa",
  groups: ["protein", "starch"],
  allergens: ["milk"],
  baby_id: "b1",
  created_by: "u1",
  created_at: "2026-12-20T02:00:00.000Z",
  updated_at: "2026-12-20T02:00:00.000Z",
};
const onDone = vi.fn();

beforeEach(() => {
  keptState.reset();
  Object.assign(state, {
    online: true,
    saving: false,
    deleting: false,
    asked: [],
  });
  seen.sheet = null;
  for (const mock of [update, remove, onDone]) mock.mockReset();
});

const render = () => {
  keptState.rewind();
  return renderToStaticMarkup(
    <OwnFoodEditSheet
      babyId="b1"
      food={CEREAL}
      taken={["Bánh ăn dặm"]}
      onDone={onDone}
    />,
  );
};
const nameInput = () => hostElements(seen.sheet?.children, "input")[0];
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
// A tap on the group or allergen that reads exactly this.
const press = (label: string) => {
  const found = hostElements(seen.sheet?.children, "button").filter(
    (button: ReactElement<TreeProps>) =>
      textOf(button.props.children) === label,
  );
  expect(found, label).toHaveLength(1);
  (found[0].props.onClick as () => void)();
  return render();
};
const pressSave = () => {
  const [form] = hostElements(seen.sheet?.children, "form");
  (form.props.onSubmit as (event: unknown) => void)({ preventDefault() {} });
  return render();
};
// "Xóa món" under "Lưu món": the element in the footer, wherever it stands.
const pressDelete = () => {
  const visit = (node: ReactNode): ReactElement<TreeProps> | null => {
    if (Array.isArray(node))
      return node.map(visit).find((found) => found !== null) ?? null;
    if (!isValidElement<TreeProps>(node)) return null;
    return node.props.children === "Xóa món"
      ? node
      : visit(node.props.children);
  };
  const button = visit(seen.sheet?.footer);
  expect(button).not.toBeNull();
  (button?.props.onClick as () => void)();
  return render();
};
const alertOf = (html: string) =>
  /<p role="alert"[^>]*>([^<]*)<\/p>/.exec(html)?.[1] ?? null;
// The attributes of a button of the footer.
const footerButton = (text: string) =>
  new RegExp(`<button([^>]*)>${text}</button>`).exec(
    renderToStaticMarkup(seen.sheet?.footer),
  )?.[1] ?? "";
const isOff = (text: string) => {
  expect(footerButton(text), text).not.toBe("");
  return / disabled=""/.test(footerButton(text));
};
type Handlers = {
  onSuccess: (...args: unknown[]) => void;
  onError: (error: unknown) => void;
};
const sent = (mock: typeof update) => mock.mock.calls[0] as [unknown, Handlers];

// Spec 2026-12-30 R40, R41 (T14).
describe("OwnFoodEditSheet", () => {
  it("E2/C25: opens as Món của nhà with what the food has, nothing to ask about, Lưu món and Xóa món", () => {
    const html = render();
    expect(state.asked).toEqual([
      ["update", "b1"],
      ["delete", "b1"],
    ]);
    expect(seen.sheet).toMatchObject({
      title: "Món của nhà",
      art: "solids",
      iconColor: "cat-solids",
      dirty: false,
    });
    expect(nameInput().props.value).toBe("Bột gói gạo sữa");
    const on = [
      ...html.matchAll(
        /<button type="button" aria-pressed="true"[^>]*>([^<]*)<\/button>/g,
      ),
    ].map((match) => match[1]);
    expect(on).toEqual(["✓ Tinh bột", "✓ Đạm", "✓ Sữa bò"]);
    expect(isOff("Lưu món")).toBe(false);
    expect(isOff("Xóa món")).toBe(false);
    expect(footerButton("Xóa món")).toContain("text-danger!");
    expect(html).not.toContain("Xóa món này?");
  });

  it("E2/C25: taking a group off and putting it back leaves nothing to ask about, whatever the order", () => {
    render();
    press("✓ Tinh bột");
    expect(seen.sheet?.dirty).toBe(true);
    press("Tinh bột");
    expect(seen.sheet?.dirty).toBe(false);
    press("✓ Sữa bò");
    expect(seen.sheet?.dirty).toBe(true);
  });

  it("E2/C26: Lưu món sends the whole food to its own row, and once saved the sheet is done", () => {
    render();
    typeName(" Bột gói ");
    press("✓ Đạm");
    expect(seen.sheet?.dirty).toBe(true);
    expect(alertOf(pressSave())).toBeNull();
    expect(update).toHaveBeenCalledTimes(1);
    expect(sent(update)[0]).toStrictEqual({
      id: CEREAL.id,
      input: { name: "Bột gói", groups: ["starch"], allergens: ["milk"] },
    });
    expect(onDone).not.toHaveBeenCalled();
    sent(update)[1].onSuccess({ ...CEREAL, name: "Bột gói" });
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it("E2/C26: a food left as it was can be saved: its own name is not taken", () => {
    render();
    expect(alertOf(pressSave())).toBeNull();
    expect(sent(update)[0]).toStrictEqual({
      id: CEREAL.id,
      input: {
        name: "Bột gói gạo sữa",
        groups: ["starch", "protein"],
        allergens: ["milk"],
      },
    });
  });

  it("E2/C26: a name of another food, no name, and a write that failed each say so and leave the sheet open", () => {
    render();
    typeName(" bánh ĂN dặm ");
    expect(alertOf(pressSave())).toBe("Đã có món tên này");
    typeName("  ");
    expect(alertOf(pressSave())).toBe("Nhập tên món");
    expect(update).not.toHaveBeenCalled();
    typeName("Bột gói");
    expect(alertOf(pressSave())).toBeNull();
    sent(update)[1].onError({ code: "PGRST116", message: "no row" });
    expect(alertOf(render())).toBe("Món này vừa bị xóa trên máy khác.");
    expect(onDone).not.toHaveBeenCalled();
  });

  it("E2/C27: Xóa món asks first; Giữ lại deletes nothing; Xóa món in the question deletes the food once", () => {
    render();
    const asked = pressDelete();
    expect(seen.sheet?.ask).toMatchObject({
      title: "Xóa món này?",
      body: "Các bữa đã ghi vẫn giữ nguyên.",
      confirm: "Xóa món",
      keep: "Giữ lại",
    });
    expect(asked).toContain('role="alertdialog"');
    expect(asked).toContain(">Các bữa đã ghi vẫn giữ nguyên.</p>");
    seen.sheet?.ask?.onKeep();
    render();
    expect(seen.sheet?.ask).toBeNull();
    expect(remove).not.toHaveBeenCalled();

    pressDelete();
    seen.sheet?.ask?.onConfirm();
    render();
    expect(seen.sheet?.ask).toBeNull();
    expect(remove).toHaveBeenCalledTimes(1);
    expect(sent(remove)[0]).toBe(CEREAL.id);
    expect(update).not.toHaveBeenCalled();
    expect(onDone).not.toHaveBeenCalled();
    sent(remove)[1].onSuccess();
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it("E2/C27: a delete that failed says why and leaves the sheet open", () => {
    render();
    pressDelete();
    seen.sheet?.ask?.onConfirm();
    render();
    sent(remove)[1].onError({ message: "Failed to fetch" });
    expect(alertOf(render())).toBe("Mất kết nối mạng, thử lại sau.");
    expect(onDone).not.toHaveBeenCalled();
  });

  it("E2/C27: what stopped Lưu món before is not left standing over a delete", () => {
    render();
    typeName("");
    expect(alertOf(pressSave())).toBe("Nhập tên món");
    pressDelete();
    seen.sheet?.ask?.onConfirm();
    expect(alertOf(render())).toBeNull();
    expect(remove).toHaveBeenCalledTimes(1);
  });

  it("E2/C28: without the network, or while a write is on its way, both are off and nothing is written", () => {
    const line = "Cần có mạng để lưu món của nhà.";
    state.online = false;
    const offline = render();
    expect(offline).toContain(line);
    for (const text of ["Lưu món", "Xóa món"]) expect(isOff(text)).toBe(true);
    pressSave();
    state.online = true;
    for (const writing of ["saving", "deleting"] as const) {
      state[writing] = true;
      expect(render()).not.toContain(line);
      for (const text of ["Lưu món", "Xóa món"])
        expect(isOff(text), `${writing}: ${text}`).toBe(true);
      pressSave();
      state[writing] = false;
    }
    expect(update).not.toHaveBeenCalled();
    expect(remove).not.toHaveBeenCalled();
  });

  it("E2/C25: closing the sheet is done with it too", () => {
    render();
    seen.sheet?.onClose();
    expect(onDone).toHaveBeenCalledTimes(1);
  });
});
