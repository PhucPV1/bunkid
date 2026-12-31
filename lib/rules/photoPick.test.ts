import { describe, expect, it } from "vitest";
import { toVietnameseError } from "@/lib/data/errors";
import {
  holdOrder,
  moveDay,
  nextPick,
  PICK_MAX,
  pickGroups,
  roomFor,
  sentText,
} from "./photoPick";

const photo = (id: string, takenOn: string) => ({ id, takenOn });
// Picked in this order.
const p = photo("p", "2026-12-14");
const q = photo("q", "2026-12-23");
const r = photo("r", "2026-12-14");

// Spec 2026-12-31 R92, T24.
describe("pickGroups", () => {
  it("D/C4: a group for each day, the newest first; within a day the order they were picked in; the key is its first photo", () => {
    expect(pickGroups([p, q, r])).toEqual([
      { key: "q", day: "2026-12-23", photos: [q] },
      { key: "p", day: "2026-12-14", photos: [p, r] },
    ]);
    expect(pickGroups([])).toEqual([]);
  });
});

// Spec 2026-12-31 R93, T24.
describe("moveDay", () => {
  it("D/C15: the whole group takes the new day and keeps its key; the day of another group makes them one", () => {
    const moved = moveDay([p, q, r], "2026-12-14", "2026-12-10");
    expect(pickGroups(moved)).toEqual([
      { key: "q", day: "2026-12-23", photos: [q] },
      {
        key: "p",
        day: "2026-12-10",
        photos: [
          { ...p, takenOn: "2026-12-10" },
          { ...r, takenOn: "2026-12-10" },
        ],
      },
    ]);
    const joined = pickGroups(moveDay([p, q, r], "2026-12-14", "2026-12-23"));
    expect(joined).toHaveLength(1);
    expect(joined[0].day).toBe("2026-12-23");
    expect(joined[0].photos.map(({ id }) => id)).toEqual(["p", "q", "r"]);
  });
});

// Spec 2026-12-31 R93: a calendar closes when its field is moved on the page.
describe("holdOrder", () => {
  it("D/R93: the groups stay in the places they had when the calendar opened", () => {
    const later = pickGroups(moveDay([p, q, r], "2026-12-23", "2026-12-01"));
    const keys = (held: string[] | null) =>
      holdOrder(later, held).map(({ key }) => key);
    expect(keys(null)).toEqual(["p", "q"]);
    expect(keys(["q", "p"])).toEqual(["q", "p"]);
    // A group that is gone since, and one that is new.
    expect(keys(["x", "q"])).toEqual(["q", "p"]);
  });
});

// Spec 2026-12-31 R95, T24.
describe("nextPick", () => {
  it("D/C16: the photo after it, or the one before the last; none when it was the only one", () => {
    expect(nextPick(["a", "b", "c"], "a")).toBe("b");
    expect(nextPick(["a", "b", "c"], "b")).toBe("c");
    expect(nextPick(["a", "b", "c"], "c")).toBe("b");
    expect(nextPick(["a"], "a")).toBeNull();
  });
});

// Spec 2026-12-31 R97, T24.
describe("roomFor", () => {
  it("D/C17: takes the first ones up to 30 in all, and counts the rest", () => {
    const files = Array.from({ length: 31 }, (_, i) => i);
    expect(PICK_MAX).toBe(30);
    expect(roomFor(0, files)).toEqual({
      taken: files.slice(0, 30),
      skipped: 1,
    });
    expect(roomFor(28, files.slice(0, 5))).toEqual({
      taken: [0, 1],
      skipped: 3,
    });
    expect(roomFor(30, files.slice(0, 2))).toEqual({ taken: [], skipped: 2 });
  });
});

// Spec 2026-12-31 R101, T25.
describe("sentText", () => {
  it("D/C24: how many were saved and how many were not, and what to do about it", () => {
    const offline = "Mất kết nối mạng, thử lại sau.";
    expect(sentText({ saved: 4, failed: 1 }, offline)).toBe(
      "Đã lưu 4 ảnh. 1 ảnh chưa lưu được, kiểm tra mạng rồi thử lại.",
    );
    expect(sentText({ saved: 0, failed: 2 }, offline)).toBe(
      "2 ảnh chưa lưu được, kiểm tra mạng rồi thử lại.",
    );
    expect(
      sentText(
        { saved: 1, failed: 2 },
        "Bạn không có quyền thực hiện thao tác này",
      ),
    ).toBe(
      "Đã lưu 1 ảnh. 2 ảnh chưa lưu được. Bạn không có quyền thực hiện thao tác này",
    );
  });

  it.each(["Failed to fetch", "Load failed"])(
    "D/C24: a dropped connection as a browser words it: %s",
    (message) => {
      const reason = toVietnameseError(new TypeError(message));
      expect(sentText({ saved: 0, failed: 1 }, reason)).toBe(
        "1 ảnh chưa lưu được, kiểm tra mạng rồi thử lại.",
      );
    },
  );
});
