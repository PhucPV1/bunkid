"use client";

import { type Ref, useEffect, useRef, useState } from "react";
import { useArtFamily } from "@/lib/hooks/useArtFamily";
import { setStatusBarOverride } from "@/lib/hooks/useTheme";
import {
  type DayPeriod,
  type ScenePose,
  sceneBarColor,
  sceneSrc,
  sceneVisible,
} from "@/lib/rules/art";

// Spec 2026-12-24 R17: the bottom of the scene melts into the page, whatever
// the theme's page colour. Spec 2026-12-24 (lần 2) R21: the fade takes the
// bottom quarter, where the status card lies over the scene.
const FADE = "linear-gradient(to bottom, black 75%, transparent 100%)";

// The block always keeps the scene's 390:244 shape, so nothing under it moves
// when the picture arrives, fails or changes. `src` null draws no picture.
export function HomeSceneView({
  src,
  onError,
  frameRef,
}: {
  src: string | null;
  onError: (src: string) => void;
  frameRef?: Ref<HTMLDivElement>;
}) {
  return (
    <div
      ref={frameRef}
      data-scene
      aria-hidden="true"
      className="pointer-events-none -mx-4 -mt-[calc(env(safe-area-inset-top)+16px)] aspect-[390/244] print:hidden"
    >
      {src && (
        <img
          src={src}
          alt=""
          width={390}
          height={244}
          decoding="async"
          onError={() => onError(src)}
          className="block size-full animate-[kb-fade-in_200ms_ease-out]"
          style={{ WebkitMaskImage: FADE, maskImage: FADE }}
        />
      )}
    </div>
  );
}

// Spec R17, R18 and R100. `show` is false while the logs load: the pose is
// not known yet, and a picture that flips from awake to asleep is worse than
// a short wait.
export function HomeScene({
  pose,
  period,
  show,
}: {
  pose: ScenePose;
  period: DayPeriod;
  show: boolean;
}) {
  const family = useArtFamily();
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const src = sceneSrc(pose, period, family);
  const shown = show && sceneVisible(src, failedSrc);
  // The installed app is laid out under the status bar, so the picture
  // cannot reach the top of the screen. While it shows at the top of the
  // page, the bar takes the colour of its sky and the two read as one; once
  // more than half of it is scrolled away, the bar goes back to the theme.
  const frame = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(true);
  useEffect(() => {
    const node = frame.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry.intersectionRatio >= 0.5),
      { threshold: 0.5 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  const barColor = sceneBarColor(family, period, shown, inView);
  useEffect(() => {
    if (barColor === null) return;
    setStatusBarOverride(barColor);
    return () => setStatusBarOverride(null);
  }, [barColor]);
  return (
    <HomeSceneView
      frameRef={frame}
      src={shown ? src : null}
      onError={setFailedSrc}
    />
  );
}
