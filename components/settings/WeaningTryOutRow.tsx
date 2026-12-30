"use client";

import { useSyncExternalStore } from "react";
import { ListRow } from "@/components/ui/ListGroup";
import { Switch } from "@/components/ui/Switch";
import { setTryOut, tryOutStore } from "@/lib/data/weaningTryOut";
import { ageDays } from "@/lib/rules/time";
import { showsTryOutRow } from "@/lib/rules/weaning";

const LABEL = "Xem thử Ăn dặm trên máy này";

export function WeaningTryOutRowView({
  on,
  onChange,
}: {
  on: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <ListRow
      label={LABEL}
      detail="Tự hiện cho cả nhà khi bé đủ 6 tháng"
      icon="bowl"
      iconColor="cat-solids"
      trailing={<Switch checked={on} label={LABEL} onChange={onChange} />}
    />
  );
}

// Spec 2026-12-30 R5: the owner opens Ăn dặm on this device before the baby is
// six months old. Draws nothing for anyone else, and nothing once the phase is
// open by age.
export function WeaningTryOutRow({ dob, role }: { dob: string; role: string }) {
  const on = useSyncExternalStore(
    tryOutStore.subscribe,
    tryOutStore.getSnapshot,
    tryOutStore.getServerSnapshot,
  );
  const shown = showsTryOutRow({
    ageDays: ageDays(dob, new Date()),
    owner: role === "owner",
  });
  if (!shown) return null;
  return <WeaningTryOutRowView on={on} onChange={setTryOut} />;
}
