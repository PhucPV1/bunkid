import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Button } from "@/components/ui/Button";
import { Sheet } from "@/components/ui/Sheet";
import { keptState } from "@/components/ui/testState";
import { findElements, hostElements } from "@/components/ui/testTree";
import { vnDateString } from "@/lib/rules/time";
import type { Baby, PhotoRow } from "@/lib/supabase/rows";
import { EditPhotoSheet } from "./EditPhotoSheet";

const state = vi.hoisted(() => ({ online: true }));
const edit = vi.hoisted(() => vi.fn());
vi.mock("@/lib/data/photos", () => ({
  usePhotoActions: () => ({ edit: { isPending: false, mutate: edit } }),
}));
vi.mock("@/lib/hooks/useOnline", () => ({ useOnline: () => state.online }));
vi.mock("react", async (importOriginal) => {
  const { withKeptState } = await import("@/components/ui/testState");
  return withKeptState(await importOriginal<typeof import("react")>());
});

const baby = {
  id: "b1",
  family_id: "f1",
  name: "Bun",
  dob: "2026-08-15",
} as Baby;
const photo = {
  id: "p1",
  baby_id: "b1",
  storage_path: "f1/b1/p1.jpg",
  taken_on: "2026-12-20",
  title: "Ngồi vững",
  caption: "Ở nhà bà",
  created_by: "u1",
} as PhotoRow;

// Draws the sheet again from its kept state, and lets a test work its fields.
const sheet = (of: PhotoRow = photo) => {
  const onClose = vi.fn();
  let tree: ReactElement | null = null;
  const Edit = () => {
    tree = EditPhotoSheet({ photo: of, baby, onClose });
    return tree;
  };
  const draw = () => {
    keptState.rewind();
    return renderToStaticMarkup(<Edit />);
  };
  return {
    onClose,
    draw,
    dirty: () => findElements(tree, (el) => el.type === Sheet)[0].props.dirty,
    type: (field: number, value: string) => {
      const input = hostElements(tree, "input")[field];
      (input.props.onChange as (event: unknown) => void)({ target: { value } });
      draw();
    },
    save: () => {
      const [form] = hostElements(tree, "form");
      const preventDefault = vi.fn();
      (form.props.onSubmit as (event: unknown) => void)({ preventDefault });
      expect(preventDefault).toHaveBeenCalledOnce();
      return draw();
    },
    cancel: () => {
      const [button] = findElements(
        tree,
        (el) => el.type === Button && el.props.children === "Hủy",
      );
      (button.props.onClick as () => void)();
    },
  };
};

beforeEach(() => {
  state.online = true;
  edit.mockReset();
  keptState.reset();
});

// Spec 2026-12-31 R64, R65, T20.
describe("EditPhotoSheet", () => {
  it("C/C27: Sửa ảnh: the name, the day and the note filled in, then Lưu and Hủy; a change makes it ask before closing", () => {
    const form = sheet();
    const page = form.draw();
    expect(page).toContain(">Sửa ảnh</h2>");
    const fields = [
      ...page.matchAll(/<span class="[^"]*">([^<]*)<\/span>(<input [^>]*>)/g),
    ].map(([, label, input]) => [label, input]);
    expect(fields.map(([label]) => label)).toEqual([
      "Tên (không bắt buộc)",
      "Ngày chụp",
      "Ghi chú (không bắt buộc)",
    ]);
    const [name, day, note] = fields.map(([, input]) => input);
    expect(name).toContain('value="Ngồi vững"');
    expect(name).toContain('maxLength="60"');
    expect(day).toContain('type="date"');
    expect(day).toContain('min="2026-08-15"');
    expect(day).toContain(`max="${vnDateString(new Date())}"`);
    expect(day).toContain('value="2026-12-20"');
    expect(note).toContain('value="Ở nhà bà"');
    expect(note).toContain('maxLength="200"');
    expect(page.indexOf(">Lưu</button>")).toBeGreaterThan(-1);
    expect(page.indexOf(">Hủy</button>")).toBeGreaterThan(
      page.indexOf(">Lưu</button>"),
    );

    expect(form.dirty()).toBe(false);
    for (const [field, value] of [
      [0, "Ngồi rất vững"],
      [1, "2026-12-19"],
      [2, ""],
    ] as const) {
      keptState.reset();
      form.draw();
      form.type(field, value);
      expect(form.dirty()).toBe(true);
    }

    keptState.reset();
    const bare = sheet({ ...photo, title: null, caption: null });
    expect(bare.draw().match(/value=""/g)).toHaveLength(2);
    expect(bare.dirty()).toBe(false);
  });

  it("C/C27: offline the fields and Lưu are off; Hủy still closes", () => {
    state.online = false;
    const form = sheet();
    const page = form.draw();
    const off = /<fieldset disabled="".*?<\/fieldset>/.exec(page)?.[0] ?? "";
    expect(off.match(/<input /g)).toHaveLength(3);
    expect(off).toContain(">Lưu</button>");
    expect(off).not.toContain(">Hủy</button>");
    form.cancel();
    expect(form.onClose).toHaveBeenCalledOnce();
    expect(edit).not.toHaveBeenCalled();
  });

  it("C/C28: a day before the birth is refused; a good one is written once, then the sheet closes; a failure keeps it open", () => {
    const form = sheet();
    form.draw();
    form.type(1, "2026-08-14");
    expect(form.save()).toMatch(
      /role="alert"[^>]*>Ngày chụp phải từ ngày sinh đến hôm nay\.<\/p>/,
    );
    expect(edit).not.toHaveBeenCalled();

    form.type(1, "2026-11-20");
    form.save();
    expect(edit).toHaveBeenCalledOnce();
    expect(edit.mock.calls[0][0]).toEqual({
      id: "p1",
      title: "Ngồi vững",
      caption: "Ở nhà bà",
      taken_on: "2026-11-20",
    });
    expect(form.onClose).not.toHaveBeenCalled();
    edit.mock.calls[0][1].onError(new Error("boom"));
    expect(form.draw()).toMatch(/role="alert"[^>]*>Có lỗi xảy ra: boom<\/p>/);
    expect(form.onClose).not.toHaveBeenCalled();
    edit.mock.calls[0][1].onSuccess();
    expect(form.onClose).toHaveBeenCalledOnce();
  });
});
