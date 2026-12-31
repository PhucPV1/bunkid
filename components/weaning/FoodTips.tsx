import { ListGroup, ListRow } from "@/components/ui/ListGroup";
import { WEANING } from "@/lib/content/weaning";
import type { FoodTip } from "@/lib/rules/foodTips";

const NOTE = "px-1 text-[13px] leading-[18px] text-muted";

// Spec 2026-12-30 R78: "Tuần này nên thử": the foods to try, each with why,
// then the note on new foods and, when one of them is of a common allergen,
// the note about those. onPick gets the id of the food. No hook.
// Last, by the user's own rule of 2026-12-31, the baby's allergy profile word
// for word: the suggestions leave out what they recognise in it, and whoever
// looks at them reads the rest.
export function FoodTips({
  tips,
  babyName,
  profile,
  onPick,
}: {
  tips: FoodTip[];
  babyName: string;
  // babies.allergies: free text; null or blank when the family wrote nothing.
  profile: string | null;
  onPick: (id: string) => void;
}) {
  return (
    <section className="flex flex-col gap-2.5">
      <h2 className="mx-1 text-xl leading-[26px] font-bold text-ink">
        Tuần này nên thử
      </h2>
      <ListGroup>
        {tips.map((tip) => (
          <ListRow
            key={tip.id}
            label={tip.name}
            detail={`${tip.reason} · ${babyName} chưa thử`}
            onClick={() => onPick(tip.id)}
          />
        ))}
      </ListGroup>
      <p className={NOTE}>{WEANING.newFoodNote}</p>
      {tips.some((tip) => tip.why === "allergen") && (
        <p className={NOTE}>{WEANING.allergenNote}</p>
      )}
      {profile?.trim() && (
        <p className="px-1 text-[13px] leading-[18px] font-semibold text-warn">
          {`Hồ sơ dị ứng: ${profile.trim()}`}
        </p>
      )}
    </section>
  );
}
