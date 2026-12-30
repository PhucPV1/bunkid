import { describe, expect, it } from "vitest";
import {
  detailsSchemas,
  isTimerType,
  LOG_TYPES,
  mealDetails,
  MEDICINE_UNITS,
} from "@/lib/rules/logDetails";
import { ALLERGENS, FOOD_GROUPS } from "@/lib/rules/weaning";

describe("detailsSchemas", () => {
  it("accepts valid details for every type", () => {
    expect(detailsSchemas.breast.safeParse({ side: "left" }).success).toBe(
      true,
    );
    expect(
      detailsSchemas.bottle.safeParse({ ml: 90, milk: "formula" }).success,
    ).toBe(true);
    expect(detailsSchemas.sleep.safeParse({}).success).toBe(true);
    expect(
      detailsSchemas.diaper.safeParse({
        wet: true,
        dirty: true,
        stoolColor: "pale",
      }).success,
    ).toBe(true);
    expect(
      detailsSchemas.medicine.safeParse({
        name: "Vitamin D",
        amount: 1,
        unit: "giọt",
        antipyretic: false,
      }).success,
    ).toBe(true);
    expect(
      detailsSchemas.temperature.safeParse({ celsius: 37.5, method: "nach" })
        .success,
    ).toBe(true);
    expect(detailsSchemas.pump.safeParse({ mlLeft: 60 }).success).toBe(true);
    expect(detailsSchemas.tummy.safeParse({}).success).toBe(true);
  });
  it("rejects out-of-range or unknown values", () => {
    expect(
      detailsSchemas.bottle.safeParse({ ml: 0, milk: "formula" }).success,
    ).toBe(false);
    expect(
      detailsSchemas.bottle.safeParse({ ml: 401, milk: "formula" }).success,
    ).toBe(false);
    expect(
      detailsSchemas.diaper.safeParse({ wet: false, dirty: false }).success,
    ).toBe(false);
    expect(
      detailsSchemas.temperature.safeParse({ celsius: 43.1, method: "nach" })
        .success,
    ).toBe(false);
    expect(
      detailsSchemas.breast.safeParse({ side: "left", extra: 1 }).success,
    ).toBe(false);
    expect(
      detailsSchemas.medicine.safeParse({
        name: "  ",
        amount: 1,
        unit: "ml",
        antipyretic: false,
      }).success,
    ).toBe(false);
  });
  it("medicine takes the six units, gói and ống included, and nothing else", () => {
    expect(MEDICINE_UNITS).toEqual(["ml", "mg", "giọt", "viên", "gói", "ống"]);
    const dose = (unit: string) =>
      detailsSchemas.medicine.safeParse({
        name: "Men tiêu hoá",
        amount: 1,
        unit,
        antipyretic: false,
      }).success;
    expect(dose("gói")).toBe(true);
    expect(dose("ống")).toBe(true);
    expect(dose("thìa")).toBe(false);
  });
});

describe("solids, water, bath and note (spec 2026-11-17 §3.1)", () => {
  const solids = { food: "Cháo bí đỏ", amount: "some", isNew: false };
  const ok = (type: "solids" | "water" | "bath" | "note", details: unknown) =>
    detailsSchemas[type].safeParse(details).success;

  it("LOG_TYPES ends with the four new types, none of them a timer", () => {
    expect(LOG_TYPES.slice(8, 12)).toEqual(["solids", "water", "bath", "note"]);
    for (const type of ["solids", "water", "bath", "note"] as const)
      expect(isTimerType(type)).toBe(false);
  });

  it("solids: food of 1–80 characters, three amounts, isNew, optional reaction up to 200", () => {
    expect(ok("solids", solids)).toBe(true);
    expect(ok("solids", { ...solids, food: "a".repeat(80) })).toBe(true);
    expect(ok("solids", { ...solids, food: "a".repeat(81) })).toBe(false);
    expect(ok("solids", { ...solids, food: "" })).toBe(false);
    expect(ok("solids", { ...solids, food: "   " })).toBe(false);
    for (const amount of ["little", "some", "lots"])
      expect(ok("solids", { ...solids, amount })).toBe(true);
    expect(ok("solids", { ...solids, amount: "half" })).toBe(false);
    expect(ok("solids", { food: "Cháo", amount: "some" })).toBe(false);
    expect(ok("solids", { ...solids, reaction: "r".repeat(200) })).toBe(true);
    expect(ok("solids", { ...solids, reaction: "r".repeat(201) })).toBe(false);
    expect(ok("solids", { ...solids, reaction: "" })).toBe(false);
    expect(ok("solids", { ...solids, extra: 1 })).toBe(false);
    const trimmed = detailsSchemas.solids.parse({
      ...solids,
      food: "  Cháo  ",
    });
    expect("food" in trimmed && trimmed.food).toBe("Cháo");
  });

  it("water: a whole number of ml from 1 to 500", () => {
    expect(ok("water", { ml: 1 })).toBe(true);
    expect(ok("water", { ml: 500 })).toBe(true);
    expect(ok("water", { ml: 0 })).toBe(false);
    expect(ok("water", { ml: 501 })).toBe(false);
    expect(ok("water", { ml: 12.5 })).toBe(false);
    expect(ok("water", { ml: 30, milk: "formula" })).toBe(false);
  });

  it("bath: only the empty object", () => {
    expect(ok("bath", {})).toBe(true);
    expect(ok("bath", { minutes: 10 })).toBe(false);
  });

  it("note: text of 1–500 characters after trimming", () => {
    expect(ok("note", { text: "Bé cười nhiều" })).toBe(true);
    expect(ok("note", { text: "a".repeat(500) })).toBe(true);
    expect(ok("note", { text: "a".repeat(501) })).toBe(false);
    expect(ok("note", { text: "" })).toBe(false);
    expect(ok("note", { text: "  " })).toBe(false);
    expect(ok("note", { text: "a", extra: 1 })).toBe(false);
  });
});

describe("symptom (spec 2026-11-26 §3.1)", () => {
  const ok = (details: unknown) =>
    detailsSchemas.symptom.safeParse(details).success;
  const many = (n: number) => Array.from({ length: n }, (_, i) => `code_${i}`);

  it("symptom is the thirteenth log type, and not a timer", () => {
    expect(LOG_TYPES).toHaveLength(14);
    expect(LOG_TYPES[12]).toBe("symptom");
    expect(isTimerType("symptom")).toBe(false);
  });

  it("1 to 30 different codes of lower-case letters, digits and _", () => {
    expect(ok({ codes: ["cough"] })).toBe(true);
    expect(ok({ codes: ["runny_nose", "cough"] })).toBe(true);
    expect(ok({ codes: many(30) })).toBe(true);
    expect(ok({ codes: many(31) })).toBe(false);
    expect(ok({ codes: [] })).toBe(false);
    expect(ok({})).toBe(false);
    expect(ok({ codes: ["cough", "cough"] })).toBe(false);
    expect(ok({ codes: ["Ho"] })).toBe(false);
    expect(ok({ codes: ["so mui"] })).toBe(false);
    expect(ok({ codes: [""] })).toBe(false);
    expect(ok({ codes: ["a".repeat(40)] })).toBe(true);
    expect(ok({ codes: ["a".repeat(41)] })).toBe(false);
    expect(ok({ codes: "cough" })).toBe(false);
    expect(ok({ codes: ["cough"], extra: 1 })).toBe(false);
  });

  it("an optional note of 1–200 characters after trimming", () => {
    expect(ok({ codes: ["cough"], note: "Ho nhiều hơn về đêm" })).toBe(true);
    expect(ok({ codes: ["cough"], note: "a".repeat(200) })).toBe(true);
    expect(ok({ codes: ["cough"], note: "a".repeat(201) })).toBe(false);
    expect(ok({ codes: ["cough"], note: "" })).toBe(false);
    expect(ok({ codes: ["cough"], note: "  " })).toBe(false);
    expect(
      detailsSchemas.symptom.parse({ codes: ["cough"], note: "  về đêm " })
        .note,
    ).toBe("về đêm");
  });
});

// Spec 2026-12-30 R11: a meal as a list of foods. The shape above stays valid.
describe("solids with foods (spec 2026-12-30 R11)", () => {
  const U = "3f2b6c1e-8a4d-4e2a-9b7c-1d5e6f7a8b9c";
  const U2 = "7c9e6679-7425-40de-944b-e07fc1f90ae7";
  const NEW = {
    items: [{ id: "chao" }, { id: "thit_lon", fresh: true }],
    amount: "some",
  };
  const own = (over: Record<string, unknown> = {}) => ({
    own: U,
    name: "Bột gói gạo sữa",
    groups: ["starch", "protein"],
    allergens: ["milk"],
    ...over,
  });
  const meal = (items: unknown[]) => ({ items, amount: "some" });
  const ids = (n: number) =>
    Array.from({ length: n }, (_, i) => ({ id: `mon_${i}` }));
  const ok = (details: unknown) =>
    detailsSchemas.solids.safeParse(details).success;

  // Green before the new shape exists too: it is here to catch a schema that
  // forgets .strict(), the 1–20 limit or the no-repeat rule.
  it("A2 G6: refuses what is not a meal: no food, too many, a repeat, a stray key or code", () => {
    const refused: [string, unknown][] = [
      ["no item", meal([])],
      ["21 items", meal(ids(21))],
      ["the same id twice", meal([{ id: "chao" }, { id: "chao" }])],
      ["the same own twice", meal([own(), own({ name: "Bột khác" })])],
      ["a stray key in an item", meal([{ id: "chao", extra: 1 }])],
      ["fresh: false", meal([{ id: "chao", fresh: false }])],
      ["an id that is a name", meal([{ id: "Cháo" }])],
      ["an own food of no group", meal([own({ groups: [] })])],
      ["a group twice", meal([own({ groups: ["starch", "starch"] })])],
      ["an unknown group", meal([own({ groups: ["sweet"] })])],
      ["an allergen twice", meal([own({ allergens: ["milk", "milk"] })])],
      ["an unknown allergen", meal([own({ allergens: ["gluten"] })])],
      ["a blank name", meal([own({ name: "   " })])],
      ["a name of 41 characters", meal([own({ name: "a".repeat(41) })])],
      ["an own that is no uuid", meal([own({ own: "abc" })])],
      ["a key of the old shape", { ...NEW, isNew: false }],
      ["an unknown amount", { ...NEW, amount: "half" }],
      ["an item that is both kinds", meal([{ id: "chao", ...own() }])],
      ["an empty id", meal([{ id: "" }])],
      ["an id of 41 characters", meal([{ id: "a".repeat(41) }])],
      ["an id with a stray character at its end", meal([{ id: "chao!" }])],
      [
        "the same own in another letter case",
        meal([own(), own({ own: U.toUpperCase(), name: "Bột khác" })]),
      ],
    ];
    for (const [what, details] of refused)
      expect(ok(details), what).toBe(false);
  });

  it("A2 C1: takes a meal of catalogue foods, and mealDetails reads it back as it was", () => {
    expect(ok(NEW)).toBe(true);
    expect(mealDetails(NEW)).toStrictEqual({
      items: [{ id: "chao" }, { id: "thit_lon", fresh: true }],
      amount: "some",
    });
  });

  it("A2 C2: takes a food of the family's own and trims its name", () => {
    const parsed = detailsSchemas.solids.safeParse(
      meal([own({ name: "  Bột gói gạo sữa  " })]),
    );
    expect(parsed.success).toBe(true);
    const data = parsed.success ? parsed.data : null;
    expect(data && "items" in data ? data.items : null).toStrictEqual([
      {
        own: U,
        name: "Bột gói gạo sữa",
        groups: ["starch", "protein"],
        allergens: ["milk"],
      },
    ]);
  });

  it("A2 C3: takes 20 foods, an id the catalogue lacks, and an own food with no allergen, with every code, or new to the baby", () => {
    expect(ok(meal(ids(20)))).toBe(true);
    expect(ok({ items: [{ id: "mon_da_bo" }], amount: "little" })).toBe(true);
    expect(ok(meal([own({ allergens: [] })]))).toBe(true);
    expect(
      ok(meal([own({ groups: [...FOOD_GROUPS], allergens: [...ALLERGENS] })])),
    ).toBe(true);
    expect(ok(meal([own({ fresh: true })]))).toBe(true);
    // The limits themselves, and two foods of the family's own side by side.
    expect(ok(meal([{ id: "a".repeat(40) }]))).toBe(true);
    expect(ok(meal([own({ name: "a".repeat(40) })]))).toBe(true);
    expect(ok(meal([own(), own({ own: U2, name: "Cháo yến mạch" })]))).toBe(
      true,
    );
  });

  it("A2 C4: mealDetails is null for the old shape and for what cannot be read", () => {
    expect(
      mealDetails({ food: "Cháo bí đỏ", amount: "some", isNew: false }),
    ).toBeNull();
    expect(mealDetails(null)).toBeNull();
    expect(mealDetails({ items: [], amount: "some" })).toBeNull();
  });
});

// Spec 2026-12-30 R10, R12, R13: what a baby showed after eating.
describe("reaction (spec 2026-12-30 R10, R12)", () => {
  const U = "3f2b6c1e-8a4d-4e2a-9b7c-1d5e6f7a8b9c";
  const U2 = "7c9e6679-7425-40de-944b-e07fc1f90ae7";
  const P = {
    foods: [{ id: "trung" }],
    signs: ["rash"],
    note: "Sau 20 phút",
  };
  const many = (n: number) => Array.from({ length: n }, (_, i) => `ma_${i}`);
  const ok = (details: unknown) =>
    detailsSchemas.reaction.safeParse(details).success;

  it("A2 C9: LOG_TYPES is the thirteen types in their old order, then reaction", () => {
    expect(LOG_TYPES).toEqual([
      "breast",
      "bottle",
      "sleep",
      "diaper",
      "medicine",
      "temperature",
      "pump",
      "tummy",
      "solids",
      "water",
      "bath",
      "note",
      "symptom",
      "reaction",
    ]);
    expect(isTimerType("reaction")).toBe(false);
  });

  it("A2 C10: takes catalogue and own foods, up to ten of each list, and a sign the content lacks", () => {
    const padded = detailsSchemas.reaction.safeParse({
      ...P,
      note: "  Sau 20 phút  ",
    });
    expect(padded.success).toBe(true);
    expect(padded.success && padded.data.note).toBe("Sau 20 phút");
    expect(
      ok({ foods: [{ own: U, name: "Bột gói gạo sữa" }], signs: ["vomit"] }),
    ).toBe(true);
    expect(ok({ foods: many(10).map((id) => ({ id })), signs: many(10) })).toBe(
      true,
    );
    expect(ok({ ...P, signs: ["dau_hieu_da_bo"] })).toBe(true);
    // The limits themselves, and two foods of the family's own side by side.
    expect(ok({ ...P, note: "a".repeat(200) })).toBe(true);
    expect(
      ok({
        ...P,
        foods: [
          { own: U, name: "a".repeat(40) },
          { own: U2, name: "Cháo yến mạch" },
        ],
      }),
    ).toBe(true);
    expect(
      ok({ foods: [{ id: "a".repeat(40) }], signs: ["a".repeat(40)] }),
    ).toBe(true);
  });

  it("A2 C11: refuses an empty or too long list, a repeat, a stray key and a note out of range", () => {
    const refused: [string, unknown][] = [
      ["no food", { ...P, foods: [] }],
      ["11 foods", { ...P, foods: many(11).map((id) => ({ id })) }],
      [
        "the same id twice",
        { ...P, foods: [{ id: "trung" }, { id: "trung" }] },
      ],
      [
        "the same own twice",
        {
          ...P,
          foods: [
            { own: U, name: "Bột gói" },
            { own: U, name: "Bột khác" },
          ],
        },
      ],
      [
        "a name on a catalogue food",
        { ...P, foods: [{ id: "trung", name: "x" }] },
      ],
      ["an own food without a name", { ...P, foods: [{ own: U }] }],
      ["a blank name", { ...P, foods: [{ own: U, name: "   " }] }],
      ["no sign", { ...P, signs: [] }],
      ["11 signs", { ...P, signs: many(11) }],
      ["the same sign twice", { ...P, signs: ["rash", "rash"] }],
      ["a sign that is a name", { ...P, signs: ["Mẩn đỏ"] }],
      ["an empty note", { ...P, note: "" }],
      ["a note of 201 characters", { ...P, note: "a".repeat(201) }],
      ["a stray key", { ...P, amount: "some" }],
      [
        "a stray key in an own food",
        { ...P, foods: [{ own: U, name: "x", extra: 1 }] },
      ],
      ["an own that is no uuid", { ...P, foods: [{ own: "abc", name: "x" }] }],
      [
        "an own name of 41 characters",
        { ...P, foods: [{ own: U, name: "a".repeat(41) }] },
      ],
      [
        "the same own in another letter case",
        {
          ...P,
          foods: [
            { own: U, name: "Bột gói" },
            { own: U.toUpperCase(), name: "Bột khác" },
          ],
        },
      ],
      ["an empty food id", { ...P, foods: [{ id: "" }] }],
      ["a food id of 41 characters", { ...P, foods: [{ id: "a".repeat(41) }] }],
      [
        "a food id with a stray character at its end",
        { ...P, foods: [{ id: "trung!" }] },
      ],
      ["an empty sign", { ...P, signs: [""] }],
      ["a sign of 41 characters", { ...P, signs: ["a".repeat(41)] }],
      ["a sign with a stray character at its end", { ...P, signs: ["rash!"] }],
    ];
    for (const [what, details] of refused)
      expect(ok(details), what).toBe(false);
  });
});

describe("isTimerType", () => {
  it("marks breast, sleep, pump and tummy as timers", () => {
    expect(
      ["breast", "sleep", "pump", "tummy"].every((t) =>
        isTimerType(t as never),
      ),
    ).toBe(true);
    expect(isTimerType("bottle")).toBe(false);
  });
});
