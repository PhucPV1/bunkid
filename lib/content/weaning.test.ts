import { describe, expect, it } from "vitest";
import data from "@/content/weaning.vi.json";
import { WEANING, WeaningContentSchema, weaningStage } from "./weaning";

// The content as approved on 2026-12-30, after each line was checked against
// its source (spec 2026-12-30 R23, R24; the table is in plan A1), and
// newFoodNote, checked on 2026-12-31 (the table is in plan D). A change to the
// file is a change to this block, made on purpose.
const APPROVED = {
  reviewedAt: "2026-12-31",
  sources: [
    {
      name: "Bộ Y tế (QĐ 318/2026)",
      url: "https://viendinhduong.vn/vi/professional-activities/tin-tuc-su-kien-hoi-thao-khoa-hoc/bo-y-te-ban-hanh-huong-dan-an-bo-sung-cho-tre-em-tu-6-thang-den-23-thang-tuoi-69a69db7295245a452071b94",
    },
    {
      name: "Viện Dinh dưỡng Quốc gia",
      url: "https://viendinhduong.vn/vi/article/tin-tuc/67e7c8e9c862b932c34afdde",
    },
    {
      name: "WHO",
      url: "https://www.who.int/news-room/fact-sheets/detail/infant-and-young-child-feeding",
    },
    {
      name: "CDC",
      url: "https://www.cdc.gov/infant-toddler-nutrition/foods-and-drinks/when-what-and-how-to-introduce-solid-foods.html",
    },
    {
      name: "NHS",
      url: "https://www.nhs.uk/conditions/anaphylaxis/",
    },
    {
      name: "AAP",
      url: "https://www.healthychildren.org/English/healthy-living/nutrition/Pages/when-to-introduce-egg-peanut-butter-and-other-common-food-allergens-to-your-baby-food-allergy-prevention-tips.aspx",
    },
  ],
  stages: [
    {
      id: "truoc-6m",
      fromDay: 0,
      toDay: 182,
      mark: "0",
      title: "Trước 6 tháng",
      summary: "Bú mẹ hoặc sữa công thức, chưa ăn dặm",
      items: [],
    },
    {
      id: "6-8m",
      fromDay: 183,
      toDay: 273,
      mark: "6",
      title: "6–8 tháng",
      summary: "Bột hoặc cháo nghiền mịn, 1–2 bữa mỗi ngày",
      meals: {
        min: 1,
        max: 2,
      },
      items: [
        "Bắt đầu với lượng nhỏ, tăng dần khi bé lớn hơn.",
        "1 bữa mỗi ngày lúc 6 tháng, 2 bữa lúc 7–8 tháng.",
        "Bột loãng vài ngày đầu rồi đặc dần; cháo nghiền mịn.",
        "Vẫn bú mẹ hoặc sữa công thức.",
      ],
    },
    {
      id: "9-11m",
      fromDay: 274,
      toDay: 364,
      mark: "9",
      title: "9–11 tháng",
      summary: "Cháo đặc, thức ăn băm nhỏ, 3 bữa mỗi ngày",
      meals: {
        min: 3,
        max: 4,
      },
      items: [
        "3 bữa mỗi ngày, có thể thêm 1 bữa phụ.",
        "Cháo đặc hơn, thức ăn băm nhỏ.",
        "Cho bé tập bốc thức ăn mềm.",
        "Vẫn bú mẹ hoặc sữa công thức.",
      ],
    },
    {
      id: "12-23m",
      fromDay: 365,
      toDay: 729,
      mark: "12",
      title: "12–23 tháng",
      summary: "Cơm nát, ăn cùng gia đình, 3 bữa và 2 bữa phụ",
      meals: {
        min: 3,
        max: 5,
      },
      items: [
        "3 bữa mỗi ngày và 2 bữa phụ.",
        "Cháo đặc hoặc cơm nát, thức ăn cắt nhỏ.",
        "Ăn cùng bữa với gia đình.",
        "Tiếp tục bú mẹ nếu có thể.",
      ],
    },
  ],
  avoid: [
    "Mật ong trước 1 tuổi.",
    "Muối, đường thêm vào thức ăn.",
    "Hạt nguyên, nho nguyên quả và thức ăn cứng, tròn: dễ hóc.",
  ],
  readiness: [
    "Ngồi được khi có đỡ hoặc tự ngồi.",
    "Giữ vững đầu và cổ.",
    "Há miệng khi được đưa thức ăn.",
    "Nuốt thức ăn thay vì đẩy ra ngoài.",
    "Đưa đồ vật lên miệng.",
  ],
  signs: [
    {
      code: "rash",
      name: "Mẩn đỏ",
      severe: false,
    },
    {
      code: "hives",
      name: "Nổi mề đay",
      severe: false,
    },
    {
      code: "vomit",
      name: "Nôn",
      severe: false,
    },
    {
      code: "diarrhea",
      name: "Tiêu chảy",
      severe: false,
    },
    {
      code: "swelling",
      name: "Sưng mặt, môi, lưỡi hoặc họng",
      severe: true,
    },
    {
      code: "breathing",
      name: "Khó thở",
      severe: true,
    },
    {
      code: "floppy",
      name: "Tím tái, lừ đừ hoặc mềm oặt",
      severe: true,
    },
  ],
  severeTitle: "Đây là dấu hiệu của phản ứng nặng",
  severeBody: "Gọi cấp cứu 115 hoặc đưa bé đến cơ sở y tế ngay.",
  allergenNote:
    "Bé bị chàm nặng hoặc từng phản ứng với thức ăn: hỏi bác sĩ trước khi cho thử các món dễ dị ứng.",
  newFoodNote: "Mỗi lần một món mới, cách nhau 3–5 ngày.",
};

// A copy of the file's data with one thing changed.
const changed = (change: (copy: Record<string, unknown>) => void) => {
  const copy = structuredClone(data) as Record<string, unknown>;
  change(copy);
  return WeaningContentSchema.safeParse(copy).success;
};
const stage = (copy: Record<string, unknown>, index: number) =>
  (copy.stages as Record<string, unknown>[])[index];
const sign = (copy: Record<string, unknown>, index: number) =>
  (copy.signs as Record<string, unknown>[])[index];

describe("content/weaning.vi.json", () => {
  it("A1 C21: holds the approved content, word for word", () => {
    expect(WEANING).toEqual(APPROVED);
  });

  it("A1 C22: has four stages that cover days 0 to 729 with no gap and no overlap", () => {
    expect(
      WEANING.stages.map((s) => [s.id, s.fromDay, s.toDay, s.mark, s.title]),
    ).toEqual([
      ["truoc-6m", 0, 182, "0", "Trước 6 tháng"],
      ["6-8m", 183, 273, "6", "6–8 tháng"],
      ["9-11m", 274, 364, "9", "9–11 tháng"],
      ["12-23m", 365, 729, "12", "12–23 tháng"],
    ]);
    WEANING.stages.slice(1).forEach((s, index) => {
      expect(s.fromDay, s.id).toBe(WEANING.stages[index].toDay + 1);
    });
  });

  it("A1 C23: lists seven signs of a reaction, four ordinary ones and then three severe ones", () => {
    expect(WEANING.signs.map((s) => s.code)).toEqual([
      "rash",
      "hives",
      "vomit",
      "diarrhea",
      "swelling",
      "breathing",
      "floppy",
    ]);
    expect(WEANING.signs.map((s) => s.severe)).toEqual([
      false,
      false,
      false,
      false,
      true,
      true,
      true,
    ]);
    expect(new Set(WEANING.signs.map((s) => s.code)).size).toBe(7);
    for (const s of WEANING.signs) expect(s.code).toMatch(/^[a-z0-9_]{1,40}$/);
  });

  it("A1 C24: the schema refuses a stray key, a missing line and a value of the wrong shape", () => {
    expect(changed(() => {})).toBe(true);
    expect(changed((copy) => (copy.extra = 1))).toBe(false);
    expect(changed((copy) => delete stage(copy, 1).summary)).toBe(false);
    expect(changed((copy) => (stage(copy, 1).meals = { min: 2 }))).toBe(false);
    expect(changed((copy) => (stage(copy, 0).fromDay = -1))).toBe(false);
    expect(changed((copy) => delete sign(copy, 0).severe)).toBe(false);
    expect(changed((copy) => (copy.avoid = "Mật ong trước 1 tuổi."))).toBe(
      false,
    );
    expect(changed((copy) => delete copy.severeBody)).toBe(false);
    // A stray key at every other level.
    expect(changed((copy) => (stage(copy, 1).extra = 1))).toBe(false);
    expect(changed((copy) => (sign(copy, 0).extra = 1))).toBe(false);
    expect(
      changed((copy) => (stage(copy, 1).meals = { min: 1, max: 2, extra: 1 })),
    ).toBe(false);
    expect(
      changed(
        (copy) => ((copy.sources as Record<string, unknown>[])[0].extra = 1),
      ),
    ).toBe(false);
  });
});

// Spec 2026-12-30 R23, R24 (T6, T7).
describe("the note on new foods", () => {
  it("D/C21: is there with the day of its check, and the schema refuses a file without it", () => {
    expect(WEANING.newFoodNote).toBe(
      "Mỗi lần một món mới, cách nhau 3–5 ngày.",
    );
    expect(WEANING.reviewedAt).toBe("2026-12-31");
    expect(changed((copy) => delete copy.newFoodNote)).toBe(false);
    expect(changed((copy) => (copy.newFoodNote = ""))).toBe(false);
  });
});

// Spec 2026-12-30 R84, R90, R118.
describe("weaningStage", () => {
  it("C1/C17: the stage whose days hold the age, both ends included; none from day 730 on", () => {
    expect(
      [0, 182, 183, 273, 274, 365, 729, 730, -1].map(
        (age) => weaningStage(age)?.id ?? null,
      ),
    ).toEqual([
      "truoc-6m",
      "truoc-6m",
      "6-8m",
      "6-8m",
      "9-11m",
      "12-23m",
      "12-23m",
      null,
      null,
    ]);
  });
});
