// Spec 2026-12-31 R70–R75: the fingers on a photo that fills the screen. Every
// point and shift is in CSS px from the middle of the screen.
export type Box = { width: number; height: number };
export type View = { scale: number; x: number; y: number }; // x, y: where the middle of the picture is
type Point = { x: number; y: number };

export const MAX_SCALE = 4;
export const TAP_PX = 10;

// Spec R70: whole, and as large as fits.
export function fitBox(natural: Box, screen: Box): Box {
  const scale = Math.min(
    screen.width / natural.width,
    screen.height / natural.height,
  );
  return { width: natural.width * scale, height: natural.height * scale };
}

// Spec R71, R72: between 1 and 4 times. No gap opens at an edge of the screen,
// and a side that is not longer than the screen stays in the middle.
export function clampView(view: View, image: Box, screen: Box): View {
  const scale = clamp(view.scale, 1, MAX_SCALE);
  const within = (shift: number, side: number, room: number) => {
    const most = (side * scale - room) / 2;
    return most > 0 ? clamp(shift, -most, most) : 0;
  };
  return {
    scale,
    x: within(view.x, image.width, screen.width),
    y: within(view.y, image.height, screen.height),
  };
}

const clamp = (value: number, least: number, most: number) =>
  Math.min(most, Math.max(least, value));

export type ZoomState = {
  view: View;
  // Where each finger is. While `tap` holds, the finger stays where it came down.
  fingers: ReadonlyMap<number, Point>;
  tap: boolean; // R73: all that happened since the first finger came down is one tap
};

export const ZOOM_START: ZoomState = {
  view: { scale: 1, x: 0, y: 0 },
  fingers: new Map(),
  tap: false,
};

export type ZoomEvent = {
  kind: "down" | "move" | "up";
  id: number;
  x: number;
  y: number;
};

export function zoomStep(
  state: ZoomState,
  event: ZoomEvent,
  image: Box,
  screen: Box,
): ZoomState {
  const { kind, id, x, y } = event;
  if (kind === "down") {
    const fingers = new Map(state.fingers).set(id, { x, y });
    return { ...state, fingers, tap: fingers.size === 1 };
  }
  const from = state.fingers.get(id);
  if (!from) return state; // a mouse that passes over
  const fingers = new Map(state.fingers);
  if (kind === "up") {
    fingers.delete(id);
    return { ...state, fingers };
  }
  if (state.tap && Math.hypot(x - from.x, y - from.y) < TAP_PX) return state;
  fingers.set(id, { x, y });
  const before = grip(state.fingers);
  const after = grip(fingers);
  const { view } = state;
  // One finger has no spread: it only moves the picture.
  const scale =
    before.spread > 0 && after.spread > 0
      ? clamp((view.scale * after.spread) / before.spread, 1, MAX_SCALE)
      : view.scale;
  const grown = scale / view.scale;
  return {
    view: clampView(
      {
        scale,
        // What was drawn in the middle of the fingers stays there.
        x: after.x - (before.x - view.x) * grown,
        y: after.y - (before.y - view.y) * grown,
      },
      image,
      screen,
    ),
    fingers,
    tap: false,
  };
}

// The middle of the fingers, and how far they are from it on average.
function grip(fingers: ReadonlyMap<number, Point>): Point & { spread: number } {
  const points = [...fingers.values()];
  const mean = (values: number[]) =>
    values.reduce((sum, value) => sum + value, 0) / values.length;
  const x = mean(points.map((point) => point.x));
  const y = mean(points.map((point) => point.y));
  return {
    x,
    y,
    spread: mean(points.map((point) => Math.hypot(point.x - x, point.y - y))),
  };
}
