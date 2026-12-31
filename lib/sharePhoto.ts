// Spec 2026-12-31 R60–R63: a photo goes out through the share sheet of the
// phone, as a file without words. "again": the phone wants a new tap; hand
// `file` back with the next press.
export type ShareResult =
  | { kind: "shared" }
  | { kind: "cancelled" }
  | { kind: "saved" }
  | { kind: "failed" }
  | { kind: "again"; file: File };

export async function sharePhoto(input: {
  link: string;
  takenOn: string;
  file?: File;
}): Promise<ShareResult> {
  // iOS opens the share sheet only right after a tap: with a file at hand,
  // nothing may be awaited before `share`.
  const file = input.file ?? (await load(input.link, input.takenOn));
  if (!file) return { kind: "failed" };
  const data = { files: [file] };
  if (!navigator.canShare?.(data)) return save(file);
  try {
    await navigator.share(data);
    return { kind: "shared" };
  } catch (error) {
    // By its name: a DOMException is not an Error everywhere.
    const { name } = error as { name?: string };
    if (name === "AbortError") return { kind: "cancelled" };
    if (name === "NotAllowedError") return { kind: "again", file };
    return save(file);
  }
}

async function load(link: string, takenOn: string): Promise<File | null> {
  try {
    const answer = await fetch(link);
    if (!answer.ok) return null;
    const name = `kim-bun-${takenOn}.jpg`;
    return new File([await answer.blob()], name, { type: "image/jpeg" });
  } catch {
    return null;
  }
}

function save(file: File): ShareResult {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(file);
  link.download = file.name;
  link.click();
  // Not at once: the phone may still be reading it.
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
  return { kind: "saved" };
}
