import type { ReactNode } from "react";

// Spec 2026-12-24 R17–R19: the geometry of the home page. The scene comes
// first and reaches the top of the screen; the header lies over its top; the
// column carries the gap between the blocks (10 px: spec 2026-12-24 lần 2,
// R33) and its first block starts at 75% of the scene's height (R22: the
// scene is 32 px wider than the column and 244/390 as tall as wide, so 25%
// of its height is 15.6% of its width). On paper the scene is not there
// (spec R108), so the header and the column go back into the normal flow.
export function HomeFrame({
  scene,
  header,
  children,
}: {
  scene: ReactNode;
  header: ReactNode;
  children: ReactNode;
}) {
  return (
    <main className="relative mx-auto flex max-w-md flex-col p-4">
      {scene}
      <div className="absolute inset-x-4 top-4 z-10 print:static">{header}</div>
      <div className="relative -mt-[calc((100%+32px)*0.156)] flex flex-col gap-2.5 print:mt-0">
        {children}
      </div>
    </main>
  );
}
