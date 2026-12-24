import { Skeleton } from "@/components/ui/Skeleton";

// The loading shapes of the home page (spec 2026-12-24 R26), at its sizes so
// little moves when the data lands (spec 2026-12-24 lần 2, R27 and R33): the
// status card (199 px, its height with a running timer), the main button, the
// Bấm giờ and Ghi nhanh rows of five 58 px tiles under their labels, then
// "24 giờ qua" and "Gần đây", each a 44 px title row over its stat tiles or
// list rows. The blocks are 10 px apart, like the page's.
export function HomeSkeleton() {
  return (
    <div aria-busy="true" className="flex flex-col gap-2.5">
      <Skeleton className="h-[199px] rounded-[32px]" />
      <Skeleton className="h-14 rounded-full" />
      {[0, 1].map((row) => (
        <div key={row} className="flex flex-col gap-2">
          <Skeleton className="mx-1 h-[18px] w-24 rounded-full" />
          <div className="grid grid-cols-5 gap-1">
            {/* 78 px: the tile, its gap and the one-line label under it. */}
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className="flex h-[78px] justify-center">
                <Skeleton className="size-[58px] rounded-[20px]" />
              </div>
            ))}
          </div>
        </div>
      ))}
      <div className="flex flex-col gap-2.5">
        <div className="flex h-11 items-center px-1">
          <Skeleton className="h-[22px] w-28 rounded-full" />
        </div>
        <div className="grid grid-cols-3 gap-2.5">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-24 rounded-[24px]" />
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-2.5">
        <div className="flex h-11 items-center px-1">
          <Skeleton className="h-[22px] w-24 rounded-full" />
        </div>
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-[60px]" />
        ))}
      </div>
    </div>
  );
}
