import { THEMES } from "./tokens";

// The numbers of --photo-* in app/globals.css. foot: at the bottom edge; middle: SHADE_MIDDLE_PX above it.
export const SHADE_MIDDLE_PX = 74;
export const PHOTO_SHADE = {
  day: {
    ink: "#FFFFFF",
    colour: "20 12 18",
    foot: 0.8,
    middle: 0.58,
    dim: 0.6,
  },
  night: {
    ink: THEMES.night.ink,
    colour: "10 7 5",
    foot: 0.94,
    middle: 0.8,
    dim: 0.88,
  },
} as const;
