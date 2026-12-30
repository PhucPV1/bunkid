import { describe, expect, it } from "vitest";
import data from "@/content/foods.vi.json";
import { foodById, FOODS, FoodsContentSchema } from "./foods";

// Spec 2026-12-30 R22, as approved on 2026-12-30: id, name, animal, allergen.
// "" stands for "none".
const STARCH = [
  ["chao", "Cháo", "", ""],
  ["bot_gao", "Bột gạo", "", ""],
  ["com_nat", "Cơm nát", "", ""],
  ["khoai_lang", "Khoai lang", "", ""],
  ["khoai_tay", "Khoai tây", "", ""],
  ["bun_pho", "Bún, phở", "", ""],
  ["mi_nui", "Mì, nui", "", "wheat"],
  ["banh_mi", "Bánh mì", "", "wheat"],
  ["yen_mach", "Yến mạch", "", ""],
  ["ngo", "Ngô", "", ""],
] as const;
const PROTEIN = [
  ["thit_lon", "Thịt lợn", "flesh", ""],
  ["thit_bo", "Thịt bò", "flesh", ""],
  ["thit_ga", "Thịt gà", "flesh", ""],
  ["gan", "Gan", "flesh", ""],
  ["ca", "Cá", "flesh", "fish"],
  ["tom", "Tôm", "flesh", "shellfish"],
  ["cua", "Cua", "flesh", "shellfish"],
  ["trung", "Trứng", "egg", "egg"],
  ["dau_phu", "Đậu phụ", "", "soy"],
  ["dau_do", "Đậu xanh, đậu đỏ", "", ""],
  ["sua_chua", "Sữa chua", "dairy", "milk"],
  ["pho_mai", "Phô mai", "dairy", "milk"],
] as const;
const VEG = [
  ["bi_do", "Bí đỏ", "", ""],
  ["ca_rot", "Cà rốt", "", ""],
  ["rau_ngot", "Rau ngót", "", ""],
  ["cai_bo_xoi", "Cải bó xôi", "", ""],
  ["rau_cai", "Rau cải", "", ""],
  ["mong_toi", "Mồng tơi", "", ""],
  ["rau_den", "Rau dền", "", ""],
  ["sup_lo", "Súp lơ", "", ""],
  ["su_su", "Su su", "", ""],
  ["ca_chua", "Cà chua", "", ""],
  ["chuoi", "Chuối", "", ""],
  ["du_du", "Đu đủ", "", ""],
  ["qua_bo", "Quả bơ", "", ""],
  ["tao", "Táo", "", ""],
  ["le", "Lê", "", ""],
  ["xoai", "Xoài", "", ""],
  ["cam", "Cam", "", ""],
  ["dua_hau", "Dưa hấu", "", ""],
] as const;
const FAT = [
  ["dau_an", "Dầu ăn", "", ""],
  ["dau_me", "Dầu mè", "", "sesame"],
  ["dau_o_liu", "Dầu ô liu", "", ""],
  ["mo_lon", "Mỡ lợn", "", ""],
  ["mo_ga", "Mỡ gà", "", ""],
  ["bo_lat", "Bơ lạt", "", "milk"],
  // Whole nuts and seeds choke a baby: the two names say how they are served.
  ["vung", "Vừng giã nhỏ", "", "sesame"],
  ["lac", "Lạc giã nhỏ", "", "peanut"],
  ["hat_xay", "Hạt óc chó, hạnh nhân xay", "", "treenut"],
] as const;
const TABLE = [
  ["starch", STARCH],
  ["protein", PROTEIN],
  ["veg", VEG],
  ["fat", FAT],
] as const;
const EXPECTED = TABLE.flatMap(([group, rows]) =>
  rows.map(([id, name, animal, allergen]) => ({
    id,
    name,
    group,
    ...(animal ? { animal } : {}),
    ...(allergen ? { allergen } : {}),
  })),
);

// A copy of the file's data with one thing changed.
const changed = (change: (copy: Record<string, unknown>) => void) => {
  const copy = structuredClone(data) as Record<string, unknown>;
  change(copy);
  return FoodsContentSchema.safeParse(copy).success;
};
const food = (copy: Record<string, unknown>, index: number) =>
  (copy.foods as Record<string, unknown>[])[index];

// Spec 2026-12-30 R19–R22, R24.
describe("content/foods.vi.json", () => {
  it("A1 C12: names the four food groups and the nine allergens, in the spec's order", () => {
    expect(FOODS.groups).toEqual([
      { code: "starch", name: "Tinh bột" },
      { code: "protein", name: "Đạm" },
      { code: "veg", name: "Rau quả" },
      { code: "fat", name: "Chất béo" },
    ]);
    expect(FOODS.allergens).toEqual([
      { code: "egg", name: "Trứng" },
      { code: "milk", name: "Sữa bò" },
      { code: "fish", name: "Cá" },
      { code: "shellfish", name: "Tôm, cua" },
      { code: "peanut", name: "Đậu phộng" },
      { code: "wheat", name: "Lúa mì" },
      { code: "soy", name: "Đậu nành" },
      { code: "sesame", name: "Mè" },
      { code: "treenut", name: "Hạt cây" },
    ]);
  });

  it("A1 C13: lists the 49 foods of the spec in its order: 10 starch, 12 protein, 18 veg, 9 fat", () => {
    expect(FOODS.foods.map((f) => f.id)).toEqual([
      ...STARCH.map(([id]) => id),
      ...PROTEIN.map(([id]) => id),
      ...VEG.map(([id]) => id),
      ...FAT.map(([id]) => id),
    ]);
    expect(FOODS.foods).toHaveLength(49);
    expect(FOODS.foods.map((f) => f.group)).toEqual([
      ...Array<string>(10).fill("starch"),
      ...Array<string>(12).fill("protein"),
      ...Array<string>(18).fill("veg"),
      ...Array<string>(9).fill("fat"),
    ]);
  });

  it("A1 C14: every food has the spec's name, group, animal and allergen", () => {
    expect(FOODS.foods).toEqual(EXPECTED);
    expect(foodById("lac")?.name).toBe("Lạc giã nhỏ");
    expect(foodById("vung")?.name).toBe("Vừng giã nhỏ");
  });

  it("A1 C15: seven foods are flesh, one is egg, two are dairy, and 39 are none of them", () => {
    const idsOf = (animal: string | undefined) =>
      FOODS.foods.filter((f) => f.animal === animal).map((f) => f.id);
    expect(idsOf("flesh")).toEqual([
      "thit_lon",
      "thit_bo",
      "thit_ga",
      "gan",
      "ca",
      "tom",
      "cua",
    ]);
    expect(idsOf("egg")).toEqual(["trung"]);
    expect(idsOf("dairy")).toEqual(["sua_chua", "pho_mai"]);
    expect(idsOf(undefined)).toHaveLength(39);
    expect(FOODS.foods.filter((f) => "animal" in f)).toHaveLength(10);
  });

  it("A1 C16: no id twice, every group and allergen is a listed one, every allergen has a food", () => {
    const ids = FOODS.foods.map((f) => f.id);
    expect(new Set(ids).size).toBe(ids.length);
    const groups = FOODS.groups.map((g) => g.code);
    const allergens = FOODS.allergens.map((a) => a.code);
    for (const f of FOODS.foods) {
      expect(groups, f.id).toContain(f.group);
      if (f.allergen !== undefined)
        expect(allergens, f.id).toContain(f.allergen);
    }
    expect(allergens).toHaveLength(9);
    for (const code of allergens)
      expect(
        FOODS.foods.some((f) => f.allergen === code),
        code,
      ).toBe(true);
  });

  it("A1 C17: says when it was checked and names its three sources", () => {
    expect(FOODS.reviewedAt).toBe("2026-12-30");
    expect(FOODS.sources.map((source) => new URL(source.url).host)).toEqual([
      "viendinhduong.vn",
      "www.healthychildren.org",
      "www.who.int",
    ]);
    expect(FOODS.sources.map((source) => source.name)).toEqual([
      "Bộ Y tế (QĐ 318/2026)",
      "AAP",
      "WHO",
    ]);
  });

  it("A1 C18: the schema refuses a stray key, a stray code and a file without sources", () => {
    expect(changed(() => {})).toBe(true);
    expect(changed((copy) => (copy.extra = 1))).toBe(false);
    expect(changed((copy) => (food(copy, 0).extra = 1))).toBe(false);
    expect(changed((copy) => (food(copy, 0).group = "sweet"))).toBe(false);
    expect(changed((copy) => (food(copy, 0).id = "Cháo"))).toBe(false);
    expect(changed((copy) => (food(copy, 0).animal = "plant"))).toBe(false);
    expect(changed((copy) => (food(copy, 0).allergen = "gluten"))).toBe(false);
    expect(changed((copy) => delete copy.sources)).toBe(false);
    // A stray key at every other level, and the two ends of an id.
    for (const list of ["sources", "groups", "allergens"])
      expect(
        changed(
          (copy) => ((copy[list] as Record<string, unknown>[])[0].extra = 1),
        ),
        list,
      ).toBe(false);
    expect(changed((copy) => (food(copy, 0).id = ""))).toBe(false);
    expect(changed((copy) => (food(copy, 0).id = "a".repeat(41)))).toBe(false);
    expect(changed((copy) => (food(copy, 0).id = "chao!"))).toBe(false);
    expect(changed((copy) => (food(copy, 0).id = "a".repeat(40)))).toBe(true);
  });

  it("A1 C19: foodById finds a food by its id, and nothing for an id it does not know", () => {
    expect(foodById("thit_lon")).toMatchObject({
      name: "Thịt lợn",
      animal: "flesh",
    });
    expect(foodById("mon_da_bo")).toBeUndefined();
  });
});
