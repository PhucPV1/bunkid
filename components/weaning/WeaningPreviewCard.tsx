import { WeaningCardFrame } from "./WeaningCard";

// Spec 2026-12-30 R85: the card "Ăn dặm" of the Lớn lên page in the thirty
// days before the phase opens by age: how many days are left, and the way to
// the reading page. No hook.
export function WeaningPreviewCard({ daysLeft }: { daysLeft: number }) {
  return (
    <WeaningCardFrame
      line={`Mở phần ghi bữa sau ${daysLeft} ngày nữa`}
      foot="Xem dấu hiệu sẵn sàng và lộ trình."
    />
  );
}
