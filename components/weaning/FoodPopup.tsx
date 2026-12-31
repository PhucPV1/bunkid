import { Button } from "@/components/ui/Button";
import { Popup } from "@/components/ui/Popup";
import type { FoodFacts } from "@/lib/rules/triedFoods";

// Spec 2026-12-30 R54: the popup of one food of the page Bé đã thử: what is
// known of it, then what can be done about it above the popup's own "Đã hiểu".
// A button whose callback is null is not drawn.
export function FoodPopup({
  name,
  facts,
  onReaction,
  onEdit,
  onClose,
}: {
  name: string;
  facts: FoodFacts;
  onReaction: (() => void) | null;
  onEdit: (() => void) | null;
  onClose: () => void;
}) {
  return (
    <Popup title={name} onClose={onClose}>
      {facts.lines.map((line) => (
        <p key={line}>{line}</p>
      ))}
      {facts.note !== null && <p className="mt-1.5">{facts.note}</p>}
      {(onReaction || onEdit) && (
        <div className="mt-4 flex flex-col gap-2">
          {onReaction && (
            <Button block onClick={() => onReaction()}>
              Ghi phản ứng
            </Button>
          )}
          {onEdit && (
            <Button variant="secondary" block onClick={() => onEdit()}>
              Sửa món
            </Button>
          )}
        </div>
      )}
    </Popup>
  );
}
