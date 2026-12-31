import { describe, expect, it } from "vitest";
import {
  clampView,
  fitBox,
  MAX_SCALE,
  TAP_PX,
  ZOOM_START,
  zoomStep,
  type Box,
  type View,
  type ZoomEvent,
  type ZoomState,
} from "./zoom";

// A tall screen; V is a square photo that fills its width, D one that fills it whole.
const SCREEN: Box = { width: 400, height: 800 };
const V: Box = { width: 400, height: 400 };
const D: Box = { width: 400, height: 800 };

type Step = [kind: ZoomEvent["kind"], id: number, x: number, y: number];
const at = (scale: number, x = 0, y = 0): ZoomState => ({
  ...ZOOM_START,
  view: { scale, x, y },
});
const play = (image: Box, start: ZoomState, ...steps: Step[]): ZoomState =>
  steps.reduce(
    (state, [kind, id, x, y]) =>
      zoomStep(state, { kind, id, x, y }, image, SCREEN),
    start,
  );
const expectView = (view: View, scale: number, x: number, y: number) => {
  expect(view.scale).toBeCloseTo(scale, 9);
  expect(view.x).toBeCloseTo(x, 9);
  expect(view.y).toBeCloseTo(y, 9);
};

// Spec 2026-12-31 R70–R75, T22.
describe("the full-screen view of a photo", () => {
  it("C/C1: a photo is shown whole and as large as fits, a small one too", () => {
    expect(fitBox({ width: 1000, height: 1000 }, SCREEN)).toEqual(V);
    expect(fitBox({ width: 1000, height: 2000 }, SCREEN)).toEqual(D);
    expect(fitBox({ width: 200, height: 100 }, SCREEN)).toEqual({
      width: 400,
      height: 200,
    });
  });

  it("C/C2: two fingers twice as far apart make it twice as large", () => {
    const { view } = play(
      V,
      ZOOM_START,
      ["down", 1, -50, 0],
      ["down", 2, 50, 0],
      ["move", 1, -100, 0],
      ["move", 2, 100, 0],
    );
    expectView(view, 2, 0, 0);
  });

  it("C/C3: what lies between the fingers stays between them", () => {
    const { view } = play(
      V,
      ZOOM_START,
      ["down", 1, 50, 0],
      ["down", 2, 150, 0],
      ["move", 1, 0, 0],
      ["move", 2, 200, 0],
    );
    // The point 100 px right of the middle is drawn at −100 + 100 × 2.
    expectView(view, 2, -100, 0);
  });

  it("C/C4: never larger than 4 times, never smaller than the start", () => {
    expect(MAX_SCALE).toBe(4);
    const wider = play(
      V,
      at(2),
      ["down", 1, -25, 0],
      ["down", 2, 25, 0],
      ["move", 1, -100, 0],
      ["move", 2, 100, 0],
    );
    expect(wider.view.scale).toBe(4);
    const closer = play(
      V,
      at(2, 120),
      ["down", 1, -100, 0],
      ["down", 2, 100, 0],
      ["move", 1, -25, 0],
      ["move", 2, 25, 0],
    );
    expect(closer.view).toEqual({ scale: 1, x: 0, y: 0 });
  });

  it("C/C5: one finger moves a large photo, up to its edge; the side that fits stays in the middle", () => {
    const first = play(V, at(2), ["down", 1, 0, 0], ["move", 1, -150, 60]);
    expect(first.view).toEqual({ scale: 2, x: -150, y: 0 });
    const second = play(V, first, ["move", 1, -300, 60]);
    expect(second.view).toEqual({ scale: 2, x: -200, y: 0 });
  });

  it("C/C6: both sides stop at the edge of the screen; at the start nothing moves", () => {
    const far: Step[] = [
      ["down", 1, 0, 0],
      ["move", 1, -900, -900],
    ];
    expect(play(D, at(2), ...far).view).toEqual({ scale: 2, x: -200, y: -400 });
    expect(play(V, ZOOM_START, ...far).view).toEqual(ZOOM_START.view);
    expect(clampView({ scale: 1, x: 30, y: -30 }, V, SCREEN)).toEqual({
      scale: 1,
      x: 0,
      y: 0,
    });
  });

  it("C/C7: a finger that moves 9 px and lifts is a tap, 10 px is not", () => {
    expect(TAP_PX).toBe(10);
    const tap = (...moves: [number, number][]) =>
      play(
        V,
        ZOOM_START,
        ["down", 1, 20, 20],
        ...moves.map(([x, y]): Step => ["move", 1, 20 + x, 20 + y]),
        ["up", 1, 20, 20],
      ).tap;
    expect(tap()).toBe(true);
    expect(tap([9, 0])).toBe(true);
    expect(tap([6, 8])).toBe(false);
    // Counted from where the finger came down, not from its last place…
    expect(tap([4, 0], [8, 0], [12, 0])).toBe(false);
    // …and one that went away and came back is no tap either.
    expect(tap([30, 0], [0, 0])).toBe(false);
  });

  it("C/C8: the lift after a pinch is no tap; the next finger starts anew", () => {
    const pinched = play(
      V,
      ZOOM_START,
      ["down", 1, -50, 0],
      ["down", 2, 50, 0],
      ["move", 1, -100, 0],
      ["up", 1, -100, 0],
      ["move", 2, 55, 0],
      ["up", 2, 55, 0],
    );
    expect(pinched.tap).toBe(false);
    expect(pinched.fingers.size).toBe(0);
    // Two fingers that only touch the screen are no tap either.
    const touched = play(
      V,
      ZOOM_START,
      ["down", 1, -50, 0],
      ["down", 2, 50, 0],
      ["up", 1, -50, 0],
      ["up", 2, 50, 0],
    );
    expect(touched.tap).toBe(false);
    const next = play(V, pinched, ["down", 3, 0, 0], ["up", 3, 0, 0]);
    expect(next.tap).toBe(true);
    expect(next.view).toEqual(pinched.view);
  });

  it("C/C9: the finger left after a pinch goes on moving it, without a jump", () => {
    const start = at(2);
    const held = play(
      V,
      start,
      ["down", 1, -50, 0],
      ["down", 2, 50, 0],
      ["up", 1, -50, 0],
    );
    expect(held.view).toEqual(start.view);
    expect(play(V, held, ["move", 2, 80, 0]).view).toEqual({
      scale: 2,
      x: 30,
      y: 0,
    });
  });

  it("C/C10: every view starts whole and in the middle; a mouse that only passes over does nothing", () => {
    expect(ZOOM_START.view).toEqual({ scale: 1, x: 0, y: 0 });
    expect(ZOOM_START.fingers.size).toBe(0);
    expect(play(V, ZOOM_START, ["move", 1, 40, 40], ["up", 1, 40, 40])).toEqual(
      ZOOM_START,
    );
  });
});
