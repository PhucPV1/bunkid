import type { ComponentProps, ReactElement, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { keptState } from "@/components/ui/testState";
import { findElements, hostElements } from "@/components/ui/testTree";
import type { Baby } from "@/lib/supabase/rows";
import { AddMemorySheet, MemoryFormView, memoryUpload } from "./AddMemorySheet";

const upload = vi.hoisted(() => vi.fn());
vi.mock("@/lib/data/photos", () => ({
  usePhotoActions: () => ({ upload: { isPending: false, mutate: upload } }),
}));
vi.mock("react", async (importOriginal) => {
  const { withKeptState } = await import("@/components/ui/testState");
  return withKeptState(await importOriginal<typeof import("react")>());
});
vi.mock("@/lib/hooks/useOnline", () => ({ useOnline: () => true }));

const baby = {
  id: "b1",
  family_id: "f1",
  name: "Bun",
  dob: "2026-09-10",
} as Baby;
const html = (node: ReactNode) => renderToStaticMarkup(node);

beforeEach(() => {
  upload.mockReset();
  keptState.reset();
});

// Spec 2026-12-24 R64.
describe("the Thêm kỷ niệm form", () => {
  const form = (fileName: string | null, busy = false) =>
    html(
      <MemoryFormView
        fileName={fileName}
        title="Biết lẫy"
        takenOn="2026-11-01"
        caption="Ở nhà bà"
        dob={baby.dob}
        today="2026-12-24"
        message={null}
        busy={busy}
        onPick={() => {}}
        onTitle={() => {}}
        onTakenOn={() => {}}
        onCaption={() => {}}
        onSubmit={() => {}}
      />,
    );

  it("before a photo is chosen: only the picker, and a submit button that is off", () => {
    const out = form(null);
    expect(out).toMatch(
      /<label class="[^"]*rounded-full[^"]*">.*Chọn ảnh<input type="file" accept="image\/\*" class="sr-only"\/><\/label>/,
    );
    expect(out.match(/<input /g)).toHaveLength(1);
    expect(out).not.toContain("Tên (không bắt buộc)");
    expect(out).not.toContain("Ngày chụp");
    expect(out).not.toContain("Ghi chú");
    expect(out).toMatch(
      /<button type="submit" disabled=""[^>]*>Tải ảnh lên<\/button>/,
    );
  });

  it("once a photo is chosen: Tên, Ngày chụp, Ghi chú, in that order, then the button", () => {
    const out = form("lay.jpg");
    expect(out).toContain("Chọn ảnh khác");
    expect(out).toContain(">lay.jpg</p>");
    const order = [
      ">Tên (không bắt buộc)</span>",
      ">Ngày chụp</span>",
      ">Ghi chú (không bắt buộc)</span>",
      ">Tải ảnh lên</button>",
    ].map((t) => out.indexOf(t));
    expect(order.every((i) => i >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(out).toMatch(
      /Tên \(không bắt buộc\)<\/span><input class="[^"]*" maxLength="60" value="Biết lẫy"\/>/,
    );
    expect(out).toMatch(
      /Ngày chụp<\/span><input type="date" class="[^"]*" min="2026-09-10" max="2026-12-24" value="2026-11-01"\/>/,
    );
    expect(out).toMatch(
      /Ghi chú \(không bắt buộc\)<\/span><input class="[^"]*" maxLength="200" value="Ở nhà bà"\/>/,
    );
    expect(out).not.toMatch(/<button type="submit" disabled=""/);
  });

  it("while it uploads the button says so", () => {
    expect(form("lay.jpg", true)).toContain("Đang tải lên…");
  });

  it("a message is a status line above the button", () => {
    const element = MemoryFormView({
      fileName: "lay.jpg",
      title: "x",
      takenOn: "",
      caption: "",
      dob: baby.dob,
      today: "2026-12-24",
      message: "Tên tối đa 60 ký tự.",
      busy: false,
      onPick: () => {},
      onTitle: () => {},
      onTakenOn: () => {},
      onCaption: () => {},
      onSubmit: () => {},
    });
    const [status] = hostElements(element, "p").filter(
      (node) => node.props.role === "status",
    );
    expect(status.props.children).toBe("Tên tối đa 60 ký tự.");
  });

  it("lives in a sheet titled Thêm kỷ niệm, inside the needs-network fieldset", () => {
    const out = html(<AddMemorySheet baby={baby} onClose={() => {}} />);
    expect(out).toContain("<dialog");
    expect(out).toContain(">Thêm kỷ niệm</h2>");
    expect(out).toMatch(/<fieldset[^>]*><form /);
    expect(out).toContain('type="file"');
    expect(out).not.toContain("Tên (không bắt buộc)");
  });

  it("sends the file with the day, the name and the note of the checked form", () => {
    const file = { name: "lay.jpg" } as File;
    expect(
      memoryUpload("u1", file, {
        taken_on: "2026-11-01",
        title: "Biết lẫy",
        caption: null,
      }),
    ).toEqual({
      id: "u1",
      file,
      takenOn: "2026-11-01",
      title: "Biết lẫy",
      caption: null,
    });
  });

  // Spec 2026-12-31 R19.
  it("D/C3: a photo keeps its id however often it is sent, each time with the words as they are then; another photo has its own", async () => {
    let tree: ReactElement | null = null;
    const Add = () => {
      tree = AddMemorySheet({ baby, onClose: () => {} });
      return tree;
    };
    const form = () => {
      keptState.rewind();
      html(<Add />);
      return findElements(tree, (el) => el.type === MemoryFormView)[0]
        .props as unknown as ComponentProps<typeof MemoryFormView>;
    };
    const pick = async (day: string) => {
      const lastModified = Date.parse(`${day}T05:00:00Z`);
      form().onPick(new File(["x"], `${day}.jpg`, { lastModified }));
      await vi.waitFor(() => expect(form().takenOn).toBe(day));
    };
    const send = () => {
      form().onSubmit({ preventDefault: () => {} } as never);
      return upload.mock.lastCall?.[0] as { id: string; title: string | null };
    };

    await pick("2026-11-01");
    form().onTitle("A");
    const first = send();
    expect(first.title).toBe("A");
    upload.mock.lastCall?.[1].onError(new TypeError("Failed to fetch"));
    expect(form().message).toBe("Mất kết nối mạng, thử lại sau.");
    form().onTitle("B");
    const second = send();
    expect(second).toEqual({ ...first, title: "B" });

    await pick("2026-11-02");
    const other = send();
    expect(upload).toHaveBeenCalledTimes(3);
    for (const { id } of [first, other])
      expect(id).toMatch(/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/);
    expect(other.id).not.toBe(first.id);
  });
});
