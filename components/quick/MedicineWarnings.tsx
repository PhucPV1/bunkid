// Spec 2026-12-24 (lần 2) R5: the dose warnings of a medicine form, in the
// sheet's footer so they stay in view. They never block "Lưu".
export function MedicineWarnings({ warnings }: { warnings: string[] }) {
  return (
    <>
      {warnings.map((warning) => (
        <p
          key={warning}
          role="status"
          className="rounded-[16px] bg-warn-soft p-3 text-[15px] text-warn-ink"
        >
          {warning}
        </p>
      ))}
    </>
  );
}
