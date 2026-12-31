import { makeThumb, readHead } from "@/lib/photoCompress";
import { exifDate } from "@/lib/rules/exifDate";
import { defaultTakenOn } from "@/lib/rules/photos";

// A photo of the "Thêm ảnh" sheet. `id` is its own for every time it is sent (spec
// 2026-12-31 R19, R99). `preview` is an object URL of `thumb`: whoever drops the
// photo revokes it.
export type Picked = {
  id: string;
  file: File;
  thumb: Blob;
  preview: string;
  takenOn: string;
  title: string;
  caption: string;
};

// Spec 2026-12-31 R91: the day of a picked file and its small copy. null: the file
// is no picture this phone can read (R98).
export async function readPick(
  file: File,
  dob: string,
  now: Date,
): Promise<Picked | null> {
  const thumb = await makeThumb(file).catch(() => null);
  if (!thumb) return null;
  const day = exifDate(await readHead(file).catch(() => new Uint8Array()));
  return {
    id: crypto.randomUUID(),
    file,
    thumb,
    preview: URL.createObjectURL(thumb),
    takenOn: defaultTakenOn(day, file.lastModified, dob, now),
    title: "",
    caption: "",
  };
}
