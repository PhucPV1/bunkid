import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ListRow } from "@/components/ui/ListGroup";
import { findElements } from "@/components/ui/testTree";
import { WEANING } from "@/lib/content/weaning";
import { foodTips } from "@/lib/rules/foodTips";
import { bowl, mealOn } from "@/lib/rules/testMeals";
import { FoodTips } from "./FoodTips";

const NEW_FOOD_NOTE = "Mỗi lần một món mới, cách nhau 3–5 ngày.";
// A baby who has had no food yet: a meat, a food of a common allergen, and a
// food of the first group.
const FIRST_THREE = foodTips([]);
// One who has had a food of each of the nine allergen groups.
const NO_ALLERGEN = foodTips([
  mealOn(
    "2026-12-20",
    bowl(
      "mi_nui",
      "ca",
      "tom",
      "trung",
      "dau_phu",
      "sua_chua",
      "dau_me",
      "lac",
      "hat_xay",
    ),
  ),
]);

// React writes "<!-- -->" between the pieces of a text; it is dropped.
const draw = (
  tips: Parameters<typeof FoodTips>[0]["tips"],
  profile: string | null = null,
) =>
  renderToStaticMarkup(
    <FoodTips tips={tips} babyName="Bun" profile={profile} onPick={() => {}} />,
  ).replaceAll("<!-- -->", "");
const buttons = (html: string) =>
  [...html.matchAll(/<button type="button".*?<\/button>/gs)].map(
    (match) => match[0],
  );

// Spec 2026-12-30 R78 (T23): the section "Tuần này nên thử".
describe("FoodTips", () => {
  it("D/C22: one button a food, with its name and why, then the two notes", () => {
    const html = draw(FIRST_THREE);
    expect(html).toContain(">Tuần này nên thử</h2>");
    const rows = buttons(html);
    expect(rows).toHaveLength(3);
    [
      ["Thịt lợn", "Thịt, cá, trứng · Bun chưa thử"],
      ["Mì, nui", "Nhóm dễ dị ứng · Bun chưa thử"],
      ["Cháo", "Tinh bột · Bun chưa thử"],
    ].forEach(([name, detail], index) => {
      expect(rows[index]).toContain(`>${name}</span>`);
      expect(rows[index]).toContain(`>${detail}</span>`);
    });
    const after = html.slice(html.indexOf("</ul>"));
    const notes = [...after.matchAll(/<p class="[^"]*">([^<]*)<\/p>/g)].map(
      (match) => match[1],
    );
    expect(notes).toEqual([NEW_FOOD_NOTE, WEANING.allergenNote]);
  });

  it("D/C23: without a food of a common allergen, the note about them is left out", () => {
    expect(NO_ALLERGEN.map((tip) => tip.id)).toEqual(["thit_lon", "bi_do"]);
    const html = draw(NO_ALLERGEN);
    expect(buttons(html)).toHaveLength(2);
    expect(html).toContain(`>${NEW_FOOD_NOTE}</p>`);
    expect(html).not.toContain(WEANING.allergenNote);
  });

  // The user's own rule of 2026-12-31 (plan E1, Spec Deviations): a word the
  // app does not know is still read by whoever looks at the suggestions.
  it("E1/C28: the text of the allergy profile is the last line, word for word; without text there is no such line", () => {
    const html = draw(FIRST_THREE, "Dị ứng đạm sữa bò");
    const line = "Hồ sơ dị ứng: Dị ứng đạm sữa bò";
    const notes = [...html.matchAll(/<p class="([^"]*)">([^<]*)<\/p>/g)].map(
      (match) => ({ text: match[2], classes: match[1].split(" ") }),
    );
    expect(notes.map((note) => note.text)).toEqual([
      NEW_FOOD_NOTE,
      WEANING.allergenNote,
      line,
    ]);
    for (const name of ["font-semibold", "text-warn"])
      expect(notes[2].classes).toContain(name);
    expect(html.endsWith(`${line}</p></section>`)).toBe(true);
    for (const profile of [null, "", "  "])
      expect(draw(FIRST_THREE, profile)).not.toContain("Hồ sơ dị ứng");
  });

  it("D/C24: a tap on a food hands its id over", () => {
    const onPick = vi.fn();
    const rows = findElements(
      FoodTips({ tips: FIRST_THREE, babyName: "Bun", profile: null, onPick }),
      (element) => element.type === ListRow,
    );
    expect(rows).toHaveLength(3);
    (rows[1].props.onClick as () => void)();
    expect(onPick.mock.calls).toEqual([["mi_nui"]]);
  });
});
