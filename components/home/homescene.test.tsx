import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { findElements } from "@/components/ui/testTree";
import { HomeScene, HomeSceneView } from "./HomeScene";

const SRC = "/art/scenes/sleep-toi-light.svg";
// Spec 2026-12-24 (lần 2) R21: the scene is 390 by 244 and its bottom quarter
// fades out; the status card starts where the fade starts.
const FADE = "linear-gradient(to bottom, black 75%, transparent 100%)";

// Spec 2026-12-24 R17, R18, R100, R107, R108.
describe("HomeSceneView", () => {
  it("is a decorative block of the scene's shape that reaches the top of the screen and is not printed", () => {
    const html = renderToStaticMarkup(
      <HomeSceneView src={SRC} onError={() => {}} />,
    );
    // React hoists a preload <link> for the picture ahead of the block.
    expect(html).toContain('<div data-scene="true" aria-hidden="true" class="');
    const block =
      /<div data-scene="true"[^>]*class="([^"]*)"/.exec(html)?.[1] ?? "";
    expect(block).toContain("aspect-[390/244]");
    expect(block).toContain("-mx-4");
    expect(block).toContain("-mt-[calc(env(safe-area-inset-top)+16px)]");
    expect(block).toContain("print:hidden");
    expect(block).toContain("pointer-events-none");
    // Reduced transparency hides [data-backdrop] only; the scene stays.
    expect(html).not.toContain("data-backdrop");
  });

  it("draws the picture with an empty alt, its size, and a bottom that fades out", () => {
    const html = renderToStaticMarkup(
      <HomeSceneView src={SRC} onError={() => {}} />,
    );
    expect(html.match(/<img /g)).toHaveLength(1);
    expect(html).toContain(`src="${SRC}"`);
    expect(html).toContain('alt=""');
    expect(html).toContain('width="390"');
    expect(html).toContain('height="244"');
    expect(html).not.toContain("340");
    // Both spellings (spec §3.2): the prefixed one for iOS 16.3, then the
    // plain one.
    expect(html).toContain(`-webkit-mask-image:${FADE};mask-image:${FADE}`);
    expect(html).toContain("animate-[kb-fade-in_200ms_ease-out]");
  });

  it("keeps the block, without a picture, when there is no source", () => {
    const html = renderToStaticMarkup(
      <HomeSceneView src={null} onError={() => {}} />,
    );
    expect(html).toContain("aspect-[390/244]");
    expect(html).not.toContain("<img");
  });

  it("reports the source that failed to load", () => {
    const onError = vi.fn();
    const [img] = findElements(
      HomeSceneView({ src: SRC, onError }),
      (el) => el.type === "img",
    );
    (img.props.onError as () => void)();
    expect(onError).toHaveBeenCalledWith(SRC);
  });
});

describe("HomeScene", () => {
  it("draws the scene of the pose and the period, in the light family on the server", () => {
    const html = renderToStaticMarkup(
      <HomeScene pose="sleep" period="toi" show />,
    );
    expect(html).toContain(`src="${SRC}"`);
    expect(
      renderToStaticMarkup(<HomeScene pose="awake" period="trua" show />),
    ).toContain('src="/art/scenes/awake-trua-light.svg"');
  });

  it("draws no picture while the logs load", () => {
    const html = renderToStaticMarkup(
      <HomeScene pose="awake" period="trua" show={false} />,
    );
    expect(html).toContain("aspect-[390/244]");
    expect(html).not.toContain("<img");
  });
});
