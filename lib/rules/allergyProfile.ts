import { ALLERGENS, type Allergen } from "./weaning";

// The baby's allergy profile (babies.allergies, page Khẩn cấp) is free text
// typed by the family. This reads it for "Tuần này nên thử", by the user's own
// rule of 2026-12-31: what the profile names is not suggested. A word that is
// not listed here, or typed without its accents, is not recognised, and "không
// dị ứng sữa" counts as naming milk; so the text itself is always printed under
// the suggestions too (FoodTips).

// The words that name each group of common allergens.
const WORDS: Record<Allergen, readonly string[]> = {
  egg: ["trứng"],
  milk: ["sữa", "phô mai", "lactose"],
  fish: ["cá", "hải sản"],
  shellfish: ["tôm", "cua", "ghẹ", "hải sản"],
  peanut: ["đậu phộng", "lạc"],
  wheat: ["lúa mì", "bột mì", "mì", "gluten"],
  soy: ["đậu nành", "đậu tương", "đậu phụ", "đậu hũ"],
  sesame: ["mè", "vừng"],
  treenut: ["hạt", "óc chó", "hạnh nhân"],
};

// The words of a text in lower case, one space around each: "cá" is then not
// found in "cà chua", nor "mè" in "mề đay". NFC: an accent typed as a character
// of its own makes no difference.
const words = (text: string) =>
  ` ${text
    .normalize("NFC")
    .toLocaleLowerCase("vi")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()} `;

const names = (text: string, phrase: string) => {
  const wanted = words(phrase);
  return wanted.trim() !== "" && words(text).includes(wanted);
};

// The groups the text names, in the order of ALLERGENS.
export function profileAllergens(text: string | null): Allergen[] {
  if (text === null) return [];
  return ALLERGENS.filter((code) =>
    WORDS[code].some((phrase) => names(text, phrase)),
  );
}

// Whether the text names that food of the catalogue. A name with a comma
// ("Mì, nui") counts by either part.
export function profileNamesFood(
  text: string | null,
  foodName: string,
): boolean {
  return text !== null && foodName.split(",").some((part) => names(text, part));
}
