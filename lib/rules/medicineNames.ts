// "Vitamin D", "vitamin d3", "VitaminD3 K2": the same drops under the names
// people type; "vitamin dha" is something else.
export const VITAMIN_D = /^vitamin\s*d(?![a-z])/i;

// The form two medicine names are compared in: no outer spaces, lower case,
// no tone marks ("hoá" and "hóa" differ only in where the mark sits), đ as d.
export function medicineKey(name: string): string {
  return name
    .trim()
    .toLocaleLowerCase("vi")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/đ/g, "d");
}

// Spec 2026-11-17 §4.3: does a logged medicine count for this schedule?
export function sameMedicine(scheduleName: string, logName: string): boolean {
  if (VITAMIN_D.test(scheduleName.trim()))
    return VITAMIN_D.test(logName.trim());
  return medicineKey(scheduleName) === medicineKey(logName);
}

// Spec 2026-12-24 (lần 2) R1: paracetamol and ibuprofen under the names they
// are sold by here, written the way medicineKey writes them.
export const ANTIPYRETIC_KEYS = [
  "paracetamol",
  "acetaminophen",
  "hapacol",
  "efferalgan",
  "panadol",
  "tylenol",
  "ibuprofen",
  "brufen",
  "sotstop",
] as const;

// "Siro Brufen", "Efferalgan80", "Siro-Brufen": the name is cut at anything
// that is not a letter or a digit, and some word starts with one of the keys.
// "Thuốc hạ sốt": the two words "hạ sốt" in a row say it as well, unless the
// name has the word "dán": a cooling patch is not a medicine with doses.
export function isAntipyreticName(name: string): boolean {
  const words = medicineKey(name)
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
  if (
    words.some((word) => ANTIPYRETIC_KEYS.some((key) => word.startsWith(key)))
  )
    return true;
  return (
    !words.includes("dan") &&
    words.some((word, i) => word === "ha" && words[i + 1] === "sot")
  );
}
