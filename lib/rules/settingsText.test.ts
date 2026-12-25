import { describe, expect, it } from "vitest";
import {
  babySubtitle,
  memberCountText,
  nightHoursText,
  snoozeValue,
} from "./settingsText";

describe("settings text", () => {
  // Spec 2026-12-24 (lần 2) R46: the weight is the one at birth, and says so.
  it("babySubtitle shows sex, birth date and the weight at birth in kg", () => {
    expect(
      babySubtitle({ sex: "male", dob: "2026-09-10", birth_weight_g: 3200 }),
    ).toBe("Bé trai · sinh 10/09/2026 · lúc sinh 3,2 kg");
    expect(
      babySubtitle({ sex: "female", dob: "2026-01-01", birth_weight_g: 3400 }),
    ).toBe("Bé gái · sinh 01/01/2026 · lúc sinh 3,4 kg");
  });

  // The same weight reads the same on Khẩn cấp and on Tăng trưởng.
  it("babySubtitle writes the weight as the Tăng trưởng page does", () => {
    const weight = (g: number) =>
      babySubtitle({ sex: "male", dob: "2026-09-10", birth_weight_g: g })
        .split(" · ")
        .at(-1);
    expect(weight(3000)).toBe("lúc sinh 3 kg");
    expect(weight(3250)).toBe("lúc sinh 3,25 kg");
    expect(weight(3180)).toBe("lúc sinh 3,18 kg");
  });

  it("babySubtitle leaves out an unknown birth weight", () => {
    expect(
      babySubtitle({ sex: "female", dob: "2026-01-01", birth_weight_g: null }),
    ).toBe("Bé gái · sinh 01/01/2026");
  });

  it("memberCountText counts people", () => {
    expect(memberCountText(3)).toBe("3 người");
    expect(memberCountText(1)).toBe("1 người");
  });

  it("snoozeValue says Không unless reminders are paused for later", () => {
    const now = new Date("2026-11-14T12:00:00.000Z"); // 19:00 VN
    expect(snoozeValue(null, now)).toBe("Không");
    expect(snoozeValue("2026-11-14T11:00:00.000Z", now)).toBe("Không");
    expect(snoozeValue("2026-11-14T15:00:00.000Z", now)).toBe("Đến 22:00");
  });

  it("nightHoursText joins start and end with an en dash", () => {
    expect(
      nightHoursText({ enabled: true, start: "21:00", end: "06:00" }),
    ).toBe("21:00–06:00");
  });
});
