import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { hostElements } from "@/components/ui/testTree";
import type { Baby } from "@/lib/supabase/rows";
import { AddMemorySheet, MemoryFormView, memoryUpload } from "./AddMemorySheet";

const idle = { isPending: false, mutate: () => {} };
vi.mock("@/lib/data/photos", () => ({
  usePhotoActions: () => ({ upload: idle, edit: idle, remove: idle }),
}));
vi.mock("@/lib/hooks/useOnline", () => ({ useOnline: () => true }));

const baby = {
  id: "b1",
  family_id: "f1",
  name: "Bun",
  dob: "2026-09-10",
} as Baby;
const html = (node: ReactNode) => renderToStaticMarkup(node);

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
      memoryUpload(file, {
        taken_on: "2026-11-01",
        title: "Biết lẫy",
        caption: null,
      }),
    ).toEqual({
      file,
      takenOn: "2026-11-01",
      title: "Biết lẫy",
      caption: null,
    });
  });
});
