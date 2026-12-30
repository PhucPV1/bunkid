import { describe, expect, it } from "vitest";
import { FOODS } from "@/lib/content/foods";
import { detailsSchemas } from "./logDetails";
import {
  buildLogDetails,
  buildLogPatch,
  defaultLogValues,
  hasNoteField,
  lockedDetails,
  LOG_FIELDS,
  MANUAL_TYPES,
  valuesFromDetails,
} from "./logForm";
import { QUICK_FIELDS } from "./quickEntry";

const now = new Date("2026-11-14T03:00:00Z"); // 10:00 on 14/11 in VN
const vn = (text: string) => new Date(`${text}:00+07:00`);
const base = {
  values: {},
  note: "",
  allowOpenEnd: false,
  now,
};

describe("logForm", () => {
  it("LOG_FIELDS adds timer types to the quick-entry fields", () => {
    expect(LOG_FIELDS.bottle).toBe(QUICK_FIELDS.bottle);
    expect(LOG_FIELDS.breast.map((f) => f.key)).toEqual(["side"]);
    expect(LOG_FIELDS.sleep).toEqual([]);
  });

  it("valuesFromDetails round-trips through buildLogDetails", () => {
    const details = { ml: 120, milk: "formula" };
    const values = valuesFromDetails("bottle", details);
    expect(values).toEqual({ ml: "120", milk: "formula" });
    expect(buildLogDetails("bottle", values)).toEqual({ ok: true, details });
    expect(
      valuesFromDetails("temperature", { celsius: 37.5, method: "tai" }),
    ).toEqual({ celsius: "37.5", method: "tai" });
  });

  it("valuesFromDetails falls back to defaults for broken details", () => {
    expect(valuesFromDetails("breast", { side: "up" })).toEqual({
      side: "left",
    });
  });

  it("buildLogDetails handles pump amounts", () => {
    expect(buildLogDetails("pump", { mlLeft: "", mlRight: "" })).toEqual({
      ok: true,
      details: {},
    });
    expect(buildLogDetails("pump", { mlLeft: "60", mlRight: "" })).toEqual({
      ok: true,
      details: { mlLeft: 60 },
    });
    expect(buildLogDetails("pump", { mlLeft: "600", mlRight: "" })).toEqual({
      ok: false,
      message: "Nhập số ml từ 0 đến 500",
    });
  });

  it("buildLogPatch uses VN time and ends instant logs at their start", () => {
    const result = buildLogPatch({
      ...base,
      type: "temperature",
      values: { celsius: "37,8", method: "nach" },
      start: vn("2026-11-14T08:30"),
      end: null,
      note: "  sau khi tắm  ",
    });
    expect(result).toEqual({
      ok: true,
      patch: {
        started_at: "2026-11-14T01:30:00.000Z",
        ended_at: "2026-11-14T01:30:00.000Z",
        details: { celsius: 37.8, method: "nach" },
        note: "sau khi tắm",
      },
    });
  });

  it("buildLogPatch needs an end time for timers unless one may stay open", () => {
    const input = {
      ...base,
      type: "sleep" as const,
      start: vn("2026-11-14T07:00"),
      end: null,
    };
    expect(buildLogPatch(input)).toEqual({
      ok: false,
      message: "Nhập giờ kết thúc",
    });
    const open = buildLogPatch({ ...input, allowOpenEnd: true });
    expect(open.ok && open.patch.ended_at).toBeNull();
  });

  it("buildLogPatch rejects bad time ranges", () => {
    const sleep = { ...base, type: "sleep" as const };
    expect(
      buildLogPatch({
        ...sleep,
        start: vn("2026-11-14T07:00"),
        end: vn("2026-11-14T06:59"),
      }),
    ).toEqual({ ok: false, message: "Giờ kết thúc phải sau giờ bắt đầu" });
    expect(
      buildLogPatch({
        ...sleep,
        start: vn("2026-11-14T10:02"),
        end: vn("2026-11-14T10:03"),
      }),
    ).toEqual({ ok: false, message: "Giờ bắt đầu không được ở tương lai" });
    expect(
      buildLogPatch({
        ...sleep,
        start: vn("2026-11-14T09:00"),
        end: vn("2026-11-14T10:05"),
      }),
    ).toEqual({ ok: false, message: "Giờ kết thúc không được ở tương lai" });
    expect(buildLogPatch({ ...sleep, start: vn(""), end: null })).toEqual({
      ok: false,
      message: "Nhập giờ bắt đầu",
    });
  });

  it("spec 2026-12-16 R30, R32: saves the exact times, and checks those", () => {
    const at = (time: string) => new Date(`2026-11-14T${time}Z`);
    const sleep = { ...base, type: "sleep" as const };
    const start = at("01:02:37.100");
    const built = buildLogPatch({ ...sleep, start, end: at("01:17:05.500") });
    expect(built.ok && [built.patch.started_at, built.patch.ended_at]).toEqual([
      "2026-11-14T01:02:37.100Z",
      "2026-11-14T01:17:05.500Z",
    ]);
    expect(buildLogPatch({ ...sleep, start, end: start }).ok).toBe(true);
    expect(buildLogPatch({ ...sleep, start, end: at("01:02:37.099") })).toEqual(
      { ok: false, message: "Giờ kết thúc phải sau giờ bắt đầu" },
    );
    expect(buildLogPatch({ ...sleep, start, end: at("03:01:00.000") }).ok).toBe(
      true,
    );
    expect(buildLogPatch({ ...sleep, start, end: at("03:01:00.001") })).toEqual(
      { ok: false, message: "Giờ kết thúc không được ở tương lai" },
    );
  });

  it("buildLogPatch limits notes to 500 characters and validates details first", () => {
    expect(
      buildLogPatch({
        ...base,
        type: "sleep",
        start: vn("2026-11-14T07:00"),
        end: vn("2026-11-14T08:00"),
        note: "a".repeat(501),
      }),
    ).toEqual({ ok: false, message: "Ghi chú tối đa 500 ký tự" });
    expect(
      buildLogPatch({
        ...base,
        type: "bottle",
        values: { ml: "", milk: "formula" },
        start: vn("2026-11-14T07:00"),
        end: null,
      }),
    ).toEqual({ ok: false, message: "Nhập số ml từ 1 đến 400" });
  });

  it("MANUAL_TYPES: the six old types, then Ăn dặm, Uống nước, Tắm and Ghi chú; no Triệu chứng (spec 2026-11-27 §4.1)", () => {
    expect(MANUAL_TYPES).toHaveLength(10);
    expect(MANUAL_TYPES[5].label).toBe("Nhiệt độ");
    expect(MANUAL_TYPES.map((t) => t.value)).not.toContain("symptom");
    expect(MANUAL_TYPES.slice(6)).toEqual([
      { value: "solids", label: "Ăn dặm" },
      { value: "water", label: "Uống nước" },
      { value: "bath", label: "Tắm" },
      { value: "note", label: "Ghi chú" },
    ]);
  });

  // Spec 2026-12-30 R15: a reaction is not written from "Thêm bản ghi".
  it("A2 G8: MANUAL_TYPES stays the ten types it was", () => {
    expect(MANUAL_TYPES.map((t) => t.value)).toEqual([
      "breast",
      "bottle",
      "sleep",
      "diaper",
      "medicine",
      "temperature",
      "solids",
      "water",
      "bath",
      "note",
    ]);
  });

  // Spec 2026-12-30 R105: a meal typed by hand is still checked field by field.
  it("A2 G10: a typed meal without a food name is refused as before", () => {
    expect(
      buildLogPatch({
        ...base,
        type: "solids",
        values: defaultLogValues("solids"),
        start: vn("2026-11-14T07:00"),
        end: null,
      }),
    ).toEqual({ ok: false, message: "Nhập tên món" });
  });

  // Spec 2026-12-30 R15, R58: the sheet has no field of its own for a reaction.
  it("A2 C17: a reaction log has no field, no note field, no default and nothing to build", () => {
    expect(hasNoteField("reaction")).toBe(false);
    expect(LOG_FIELDS.reaction).toEqual([]);
    expect(defaultLogValues("reaction")).toEqual({});
    expect(buildLogDetails("reaction", {})).toEqual({
      ok: false,
      message: "Bản ghi không hợp lệ",
    });
  });

  // Spec 2026-12-30 R46, R58: details the sheet cannot edit are kept as they are.
  describe("details the sheet keeps as they are (spec 2026-12-30 R46, R58)", () => {
    const OLD = { food: "Cháo bí đỏ", amount: "some", isNew: false };
    const NEW = {
      items: [{ id: "chao" }, { id: "thit_lon", fresh: true }],
      amount: "some",
    };
    const P = {
      foods: [{ id: "trung" }],
      signs: ["rash"],
      note: "Sau 20 phút",
    };
    const U = "3f2b6c1e-8a4d-4e2a-9b7c-1d5e6f7a8b9c";
    // Valid, though the name would be trimmed by the schema.
    const PADDED_MEAL = {
      items: [
        { own: U, name: "  Bột gói  ", groups: ["starch"], allergens: [] },
      ],
      amount: "some",
    };
    const kept = {
      type: "solids" as const,
      values: {},
      keep: NEW,
      start: new Date("2026-12-30T02:00:00.000Z"),
      end: null,
      note: "  bé ăn ngoan  ",
      allowOpenEnd: false,
      now: new Date("2026-12-30T03:00:00.000Z"),
    };

    it("A2 C18: a meal with foods and a reaction are locked, and come back as they were stored", () => {
      expect(lockedDetails("solids", NEW)).toBe(NEW);
      expect(lockedDetails("solids", NEW)).toStrictEqual({
        items: [{ id: "chao" }, { id: "thit_lon", fresh: true }],
        amount: "some",
      });
      expect(lockedDetails("reaction", P)).toBe(P);
      expect(lockedDetails("reaction", P)).toStrictEqual({
        foods: [{ id: "trung" }],
        signs: ["rash"],
        note: "Sau 20 phút",
      });
    });

    it("A2 C19: a typed meal, unreadable details and every other type are not locked", () => {
      expect(lockedDetails("solids", OLD)).toBeNull();
      expect(lockedDetails("solids", { foo: 1 })).toBeNull();
      expect(lockedDetails("diaper", { wet: true, dirty: false })).toBeNull();
      expect(lockedDetails("reaction", { foods: [] })).toBeNull();
    });

    it("A2 C20: the form of a locked meal starts from the defaults, without its foods", () => {
      const values = valuesFromDetails("solids", NEW);
      expect(values).toEqual(defaultLogValues("solids"));
      expect(values).not.toHaveProperty("items");
    });

    it("A2 C21: a patch built with keep saves those details untouched, with the time and the note", () => {
      const built = buildLogPatch(kept);
      expect(built).toEqual({
        ok: true,
        patch: {
          started_at: "2026-12-30T02:00:00.000Z",
          ended_at: "2026-12-30T02:00:00.000Z",
          details: {
            items: [{ id: "chao" }, { id: "thit_lon", fresh: true }],
            amount: "some",
          },
          note: "bé ăn ngoan",
        },
      });
      // What is kept is what is stored, not what the schema reads from it:
      // a name saved with spaces around it keeps them.
      const padded = buildLogPatch({ ...kept, keep: PADDED_MEAL });
      expect(padded.ok && padded.patch.details).toStrictEqual({
        items: [
          { own: U, name: "  Bột gói  ", groups: ["starch"], allergens: [] },
        ],
        amount: "some",
      });
    });

    it("A2 C22: a kept reaction is saved untouched, and never with a note of the log", () => {
      const built = buildLogPatch({
        ...kept,
        type: "reaction",
        keep: P,
        note: "abc",
      });
      expect(built.ok && built.patch.details).toEqual(P);
      expect(built.ok && built.patch.note).toBeNull();
      const padded = buildLogPatch({
        ...kept,
        type: "reaction",
        keep: { ...P, note: "  Sau 20 phút  " },
      });
      expect(padded.ok && padded.patch.details).toStrictEqual({
        foods: [{ id: "trung" }],
        signs: ["rash"],
        note: "  Sau 20 phút  ",
      });
    });

    it("A2 C23: keep does not excuse a start in the future", () => {
      expect(
        buildLogPatch({
          ...kept,
          start: new Date("2026-12-30T03:02:00.000Z"),
        }),
      ).toEqual({ ok: false, message: "Giờ bắt đầu không được ở tương lai" });
    });
  });

  // Spec 2026-12-30 R124: a meal with `items` that this build cannot read is
  // locked like a meal with foods, so "Lưu" never writes over its foods.
  describe("a meal with foods this build cannot read (spec 2026-12-30 R124)", () => {
    const OLD = { food: "Cháo bí đỏ", amount: "some", isNew: false };
    const NEW = {
      items: [{ id: "chao" }, { id: "thit_lon", fresh: true }],
      amount: "some",
    };
    const P = {
      foods: [{ id: "trung" }],
      signs: ["rash"],
      note: "Sau 20 phút",
    };
    // A key this build's schema does not know.
    const ODD = { items: [{ id: "chao", grams: 20 }], amount: "some" };

    it("B1 G1: a typed meal, details without items and another type are not locked", () => {
      expect(lockedDetails("solids", OLD)).toBeNull();
      expect(lockedDetails("solids", { foo: 1 })).toBeNull();
      expect(lockedDetails("diaper", ODD)).toBeNull();
    });

    it("B1 G2: a meal with foods and a reaction come back as the object given", () => {
      expect(lockedDetails("solids", NEW)).toBe(NEW);
      expect(lockedDetails("reaction", P)).toBe(P);
    });

    it("B1 G4: only an object with the key items is locked", () => {
      expect(lockedDetails("solids", null)).toBeNull();
      expect(lockedDetails("solids", "items")).toBeNull();
      expect(lockedDetails("solids", [{ items: [] }])).toBeNull();
    });

    it("B1 C1: details with the key items are locked whatever the schema says of them", () => {
      const tooMany = {
        items: FOODS.foods.slice(0, 21).map((food) => ({ id: food.id })),
        amount: "some",
      };
      expect(tooMany.items).toHaveLength(21);
      const unreadable: unknown[] = [
        ODD,
        { items: [], amount: "some" },
        { items: "x" },
        { items: [{ id: "chao" }], amount: "some", extra: true },
        tooMany,
      ];
      for (const details of unreadable) {
        // None of them is a meal the schema takes.
        expect(detailsSchemas.solids.safeParse(details).success).toBe(false);
        expect(lockedDetails("solids", details)).toBe(details);
      }
    });
  });

  it("the new types take their fields and defaults from quick entry", () => {
    for (const type of ["solids", "water", "bath", "note"] as const)
      expect(LOG_FIELDS[type]).toBe(QUICK_FIELDS[type]);
    expect(defaultLogValues("bath")).toEqual({});
    const details = { food: "Cháo bí đỏ", amount: "lots", isNew: true };
    const values = valuesFromDetails("solids", details);
    expect(values).toEqual({ ...details, reaction: "" });
    expect(buildLogDetails("solids", values)).toEqual({ ok: true, details });
    expect(valuesFromDetails("water", { ml: 30 })).toEqual({ ml: "30" });
    expect(buildLogDetails("bath", {})).toEqual({ ok: true, details: {} });
  });

  it("spec 2026-11-26 §3.4: a symptom log round-trips with its codes as one string", () => {
    expect(LOG_FIELDS.symptom).toBe(QUICK_FIELDS.symptom);
    expect(defaultLogValues("symptom")).toEqual({ codes: "", note: "" });
    const details = { codes: ["runny_nose", "cough"], note: "Ho về đêm" };
    const values = valuesFromDetails("symptom", details);
    expect(values).toEqual({ codes: "runny_nose,cough", note: "Ho về đêm" });
    expect(buildLogDetails("symptom", values)).toEqual({ ok: true, details });
    expect(valuesFromDetails("symptom", { codes: ["cough"] })).toEqual({
      codes: "cough",
      note: "",
    });
    expect(buildLogDetails("symptom", { codes: "", note: "" })).toEqual({
      ok: false,
      message: "Chọn ít nhất một triệu chứng",
    });
  });

  it("spec 2026-11-26 §3.4: a symptom log keeps its note in details, never in logs.note", () => {
    expect(hasNoteField("symptom")).toBe(false);
    expect(
      buildLogPatch({
        ...base,
        type: "symptom",
        values: { codes: "cough", note: " Ho về đêm " },
        start: vn("2026-11-14T08:30"),
        end: null,
        note: "gõ lúc còn chọn loại khác",
      }),
    ).toEqual({
      ok: true,
      patch: {
        started_at: "2026-11-14T01:30:00.000Z",
        ended_at: "2026-11-14T01:30:00.000Z",
        details: { codes: ["cough"], note: "Ho về đêm" },
        note: null,
      },
    });
  });

  it("a note log has no separate Ghi chú: buildLogPatch never fills logs.note for it", () => {
    expect(hasNoteField("note")).toBe(false);
    expect(hasNoteField("solids")).toBe(true);
    expect(hasNoteField("breast")).toBe(true);
    expect(
      buildLogPatch({
        ...base,
        type: "note",
        values: { text: " Bé cười nhiều " },
        start: vn("2026-11-14T08:30"),
        end: null,
        note: "gõ lúc còn chọn loại khác",
      }),
    ).toEqual({
      ok: true,
      patch: {
        started_at: "2026-11-14T01:30:00.000Z",
        ended_at: "2026-11-14T01:30:00.000Z",
        details: { text: "Bé cười nhiều" },
        note: null,
      },
    });
  });
});
