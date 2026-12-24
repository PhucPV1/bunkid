import { describe, expect, it } from "vitest";
import {
  ANTIPYRETIC_KEYS,
  isAntipyreticName,
  medicineKey,
  sameMedicine,
  VITAMIN_D,
} from "./medicineNames";

describe("sameMedicine (spec 2026-11-17 §4.3)", () => {
  it("treats every way of writing Vitamin D as the same drops", () => {
    expect(sameMedicine("Vitamin D", "vitamin d3")).toBe(true);
    expect(sameMedicine("Vitamin D", "VitaminD3 K2")).toBe(true);
    expect(sameMedicine("Vitamin D3", "Vitamin D")).toBe(true);
    expect(sameMedicine("Vitamin D", "Vitamin DHA")).toBe(false);
    expect(sameMedicine("Vitamin D", "DHA")).toBe(false);
    expect(VITAMIN_D.test("vitamin d (Aquadetrim)")).toBe(true);
  });

  it("ignores case, outer spaces and tone marks for other names", () => {
    expect(sameMedicine("Men tiêu hoá", " men tiêu hóa ")).toBe(true);
    expect(sameMedicine("DHA", "dha")).toBe(true);
    expect(sameMedicine("Siro sắt", "SIRO SAT")).toBe(true);
    expect(sameMedicine("Đạm sữa", "dam sua")).toBe(true);
    expect(sameMedicine("DHA", "DHA 2")).toBe(false);
    expect(sameMedicine("Canxi", "Kẽm")).toBe(false);
  });

  it("medicineKey is the form two names are compared in", () => {
    expect(medicineKey("  Men Tiêu Hoá ")).toBe("men tieu hoa");
    expect(medicineKey("Đường")).toBe("duong");
  });
});

// Spec 2026-12-24 (lần 2) R1 (T1).
describe("isAntipyreticName", () => {
  it("knows the nine names, alone or with something after them", () => {
    expect(ANTIPYRETIC_KEYS).toEqual([
      "paracetamol",
      "acetaminophen",
      "hapacol",
      "efferalgan",
      "panadol",
      "tylenol",
      "ibuprofen",
      "brufen",
      "sotstop",
    ]);
    for (const key of ANTIPYRETIC_KEYS) {
      expect(isAntipyreticName(key), key).toBe(true);
      expect(isAntipyreticName(`${key} 150`), key).toBe(true);
      expect(isAntipyreticName(`${key}80`), key).toBe(true);
    }
  });

  it("ignores case, tone marks and outer spaces", () => {
    expect(isAntipyreticName("Hạ sốt Paracetamol")).toBe(true);
    expect(isAntipyreticName("PANADOL")).toBe(true);
    expect(isAntipyreticName("  Pânadol ")).toBe(true);
    expect(isAntipyreticName("Efferalgan80")).toBe(true);
  });

  it("finds the name in any word", () => {
    expect(isAntipyreticName("Siro Brufen")).toBe(true);
    expect(isAntipyreticName("Siro  hạ sốt\tHapacol 150")).toBe(true);
  });

  it("knows the words hạ sốt in a name", () => {
    for (const name of [
      "Hạ sốt",
      "Thuốc hạ sốt",
      "HẠ SỐT",
      "Siro hạ sốt cho bé",
    ])
      expect(isAntipyreticName(name), name).toBe(true);
    for (const name of ["Hạ", "Sốt siêu vi", "Hạ nhiệt khi sốt"])
      expect(isAntipyreticName(name), name).toBe(false);
    // A cooling patch is not a medicine with doses.
    for (const name of ["Miếng dán hạ sốt", "Dán hạ sốt Aikido"])
      expect(isAntipyreticName(name), name).toBe(false);
    expect(isAntipyreticName("Dán hạ sốt, kèm Paracetamol")).toBe(true);
  });

  it("cuts a name at any sign, not only at spaces", () => {
    for (const name of [
      "Siro-Brufen",
      "Hapacol/150",
      "Panadol(trẻ em)",
      "paracetamol,ibuprofen",
      "siro.hạ-sốt",
    ])
      expect(isAntipyreticName(name), name).toBe(true);
  });

  it("is false for other medicines, half a name and a key inside a word", () => {
    for (const name of [
      "Vitamin D",
      "Men tiêu hoá",
      "DHA",
      "",
      "   ",
      "para",
      "Hapa",
      "xparacetamol",
    ])
      expect(isAntipyreticName(name), JSON.stringify(name)).toBe(false);
  });
});
