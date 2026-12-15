import { cx } from "@/lib/ui/cx";

// The app's own icon (the bun on the logo gradient), used as the baby's avatar.
export function AppIcon({
  size,
  className,
}: {
  size: number;
  className?: string;
}) {
  return (
    <img
      src="/icons/icon.svg"
      alt=""
      aria-hidden="true"
      width={size}
      height={size}
      className={cx(
        "shrink-0 rounded-[22%] in-data-[theme=night]:opacity-60",
        className,
      )}
    />
  );
}
