import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ART_ICON_MARKUP, ART_ICON_NAMES } from "@/lib/art/iconMarkup";
import { ArtIcon, ArtIconView } from "./ArtIcon";
import { artMark } from "./testTree";

// Spec 2026-12-24 R5.
describe("ArtIcon", () => {
  it("draws a decorative 64 by 64 picture at the given size", () => {
    const html = renderToStaticMarkup(<ArtIcon name="feed" size={38} />);
    expect(html).toMatch(/^<svg /);
    expect(html).toContain('viewBox="0 0 64 64"');
    expect(html).toContain('width="38"');
    expect(html).toContain('height="38"');
    expect(html).toContain('aria-hidden="true"');
    expect(html).not.toContain("__ID__");
  });

  it("gives two icons on one page ids of their own", () => {
    const html = renderToStaticMarkup(
      <>
        <ArtIcon name="feed" size={24} />
        <ArtIcon name="feed" size={24} />
      </>,
    );
    const ids = [...html.matchAll(/ id="([^"]+)"/g)].map((match) => match[1]);
    expect(ids.length).toBeGreaterThan(1);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^[A-Za-z][A-Za-z0-9]*-[a-z]$/);
    // Every reference points at an id that is on the page.
    for (const [, ref] of html.matchAll(/url\(#([^)]+)\)/g))
      expect(ids).toContain(ref);
  });

  it("draws the light markup for the light and dark families", () => {
    const light = ART_ICON_MARKUP.sleep.light.replaceAll("__ID__", "x");
    for (const family of ["light", "dark"] as const)
      expect(
        renderToStaticMarkup(
          <ArtIconView name="sleep" size={36} family={family} id="x" />,
        ),
      ).toContain(light);
  });

  // The other component tests find an icon by this mark.
  it("artMark tells the 21 icons apart and is in the drawn icon", () => {
    const marks = ART_ICON_NAMES.map(artMark);
    expect(new Set(marks).size).toBe(21);
    for (const mark of marks) expect(mark.length).toBeGreaterThan(20);
    for (const name of ART_ICON_NAMES)
      expect(
        renderToStaticMarkup(<ArtIcon name={name} size={24} />),
        name,
      ).toContain(artMark(name));
  });

  it("draws the night markup for Ban đêm", () => {
    const html = renderToStaticMarkup(
      <ArtIconView name="sleep" size={36} family="night" id="x" />,
    );
    expect(html).toContain(
      ART_ICON_MARKUP.sleep.night.replaceAll("__ID__", "x"),
    );
    expect(html).not.toContain(
      ART_ICON_MARKUP.sleep.light.replaceAll("__ID__", "x"),
    );
  });
});
