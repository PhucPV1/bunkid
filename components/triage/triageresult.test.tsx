import type { ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { hostElements } from "@/components/ui/testTree";
import { CONDITIONS } from "@/lib/content/conditions";
import { TRIAGE } from "@/lib/content/triage";
import { RESULT_TITLE, type TriageResult as Result } from "@/lib/rules/triage";
import { FEVER_UNMEASURED } from "@/lib/rules/triageSteps";
import { TriageResult } from "./TriageResult";

// The parts are all there, in this order.
const order = (html: string, parts: string[]) => {
  const at = parts.map((part) => html.indexOf(part));
  expect(at, parts.join(" | ")).not.toContain(-1);
  expect(
    [...at].sort((a, b) => a - b),
    parts.join(" | "),
  ).toEqual(at);
};
// The conclusion card, whole: from its opening tag to the tag that closes it.
const alertCard = (html: string) => {
  const from = html.indexOf('<div role="alert"');
  let depth = 0;
  for (const tag of html.slice(from).matchAll(/<div\b|<\/div>/g)) {
    depth += tag[0] === "</div>" ? -1 : 1;
    if (depth === 0) return html.slice(from, from + tag.index + 6);
  }
  throw new Error("no card");
};

const show = (props: Partial<ComponentProps<typeof TriageResult>> = {}) =>
  renderToStaticMarkup(
    <TriageResult
      result={{ level: "green", findings: [] }}
      ageDays={200}
      contacts={[]}
      onRestart={() => {}}
      {...props}
    />,
  );
const RED: Result = {
  level: "red",
  findings: [{ level: "red", text: "Bé khó thở" }],
};

// Spec 2026-12-24 (lần 2) R60, R52 (T16): what the step-by-step check adds
// to the conclusion card.
describe("TriageResult: what was not asked, and a fever with no reading", () => {
  it("the groups not asked: one line right under the title, then Trả lời nốt, then the findings", () => {
    const onAnswerRest = vi.fn();
    const props = {
      result: RED,
      unasked: "Chưa hỏi: Da, Khác.",
      onAnswerRest,
    };
    order(alertCard(show(props)), [
      `>${RESULT_TITLE.red}</p>`,
      ">Chưa hỏi: Da, Khác.</p>",
      ">Trả lời nốt</button>",
      ">Bé khó thở</li>",
    ]);
    const [rest, other] = hostElements(
      TriageResult({
        ageDays: 200,
        contacts: [],
        onRestart: () => {},
        ...props,
      }),
      "button",
    );
    expect(other).toBeUndefined();
    expect(rest.props.children).toBe("Trả lời nốt");
    expect(rest.props.type).toBe("button");
    // An outline in the card's own ink: the pair each card already reads in.
    const names = String(rest.props.className).split(" ");
    for (const name of ["min-h-11", "border", "border-current"])
      expect(names).toContain(name);
    expect(names.filter((name) => /^(bg|text)-(?!\[)/.test(name))).toEqual([]);
    (rest.props.onClick as () => void)();
    expect(onAnswerRest).toHaveBeenCalledOnce();
    // In the yellow and the green card too.
    for (const level of ["yellow", "green"] as const)
      order(alertCard(show({ ...props, result: { level, findings: [] } })), [
        `>${RESULT_TITLE[level]}</p>`,
        ">Chưa hỏi: Da, Khác.</p>",
        ">Trả lời nốt</button>",
      ]);
  });

  it("nothing left to ask: no line and no button", () => {
    for (const unasked of [null, undefined, ""]) {
      const html = show({ result: RED, unasked });
      expect(html).not.toContain("Chưa hỏi");
      expect(html).not.toContain("Trả lời nốt");
    }
  });

  it("a fever with no reading: the sentence right under the findings, inside the card", () => {
    order(alertCard(show({ result: RED, feverUnmeasured: true })), [
      ">Bé khó thở</li></ul>",
      `>${FEVER_UNMEASURED}</p>`,
    ]);
    // With no findings it follows the title.
    const green = alertCard(show({ feverUnmeasured: true }));
    order(green, [`>${RESULT_TITLE.green}</p>`, `>${FEVER_UNMEASURED}</p>`]);
    expect(green).not.toContain("<ul");
    expect(show({ result: RED })).not.toContain(FEVER_UNMEASURED);
    expect(show()).not.toContain(FEVER_UNMEASURED);
  });
});

describe("TriageResult", () => {
  const TEL = 'href="tel:115"';

  // Spec 2026-12-24 (lần 2) R61.
  it("red: a soft danger card without emoji, with the red 64 px 115 button under the findings", () => {
    const html = show({ result: RED });
    expect(html).toContain(
      '<div role="alert" class="flex flex-col gap-2 rounded-[28px] p-4 bg-danger-soft text-danger-ink">',
    );
    expect(html).not.toMatch(/🔴|🟡|🟢/);
    const card = alertCard(html);
    order(card, [
      `>${RESULT_TITLE.red}</p>`,
      ">Bé khó thở</li>",
      '<a href="tel:115" class="flex min-h-16 ',
      ">Gọi cấp cứu 115</span>",
    ]);
    expect(card).toMatch(
      /<a href="tel:115" class="[^"]*\bbg-danger-solid\b[^"]*\btext-on-danger\b[^"]*">/,
    );
    expect(card.split(TEL)).toHaveLength(2);
    // The call list still ends the page with its own pill.
    expect(html.split(TEL)).toHaveLength(3);
    expect(html).toContain(">Cấp cứu 115</span>");
    expect(html).toMatch(/min-h-\[50px\][^>]*>Làm lại<\/button>/);
  });

  it("red: the 115 button is the last thing in the card, after everything else it may hold", () => {
    order(
      alertCard(
        show({
          result: RED,
          unasked: "Chưa hỏi: Da, Khác.",
          feverUnmeasured: true,
        }),
      ),
      [
        `>${RESULT_TITLE.red}</p>`,
        ">Chưa hỏi: Da, Khác.</p>",
        ">Trả lời nốt</button>",
        ">Bé khó thở</li>",
        `>${FEVER_UNMEASURED}</p>`,
        ">Gọi cấp cứu 115</span></a></div></div>",
      ],
    );
  });

  it("yellow and green: the soft cards they had, and no 115 button in them", () => {
    for (const level of ["yellow", "green"] as const) {
      const html = show({ result: { level, findings: [] } });
      expect(alertCard(html)).not.toContain(TEL);
      expect(html).not.toContain("Gọi cấp cứu 115");
      expect(html.split(TEL)).toHaveLength(2);
    }
    expect(show({ result: { level: "yellow", findings: [] } })).toContain(
      "rounded-[28px] p-4 bg-warn-soft text-warn-ink",
    );
    expect(show()).toContain("rounded-[28px] p-4 bg-good-soft text-good-ink");
  });

  it("red: first aid blocks, then the way there, then the possible conditions", () => {
    const seizure = TRIAGE.firstAid.find((b) => b.code === "seizure");
    const sot = CONDITIONS.articles.find((a) => a.code === "sot");
    if (!seizure || !sot) throw new Error("content");
    const html = show({
      result: {
        level: "red",
        findings: [{ level: "red", text: "Bé co giật" }],
      },
      firstAid: [seizure],
      suggestions: [
        { article: sot, matched: ["Sốt hoặc sờ thấy nóng"], score: 1 },
      ],
    });
    const aid = html.indexOf(`>${seizure.title}</h2>`);
    const way = html.indexOf(">Trên đường đi</h2>");
    const tabs = html.indexOf('role="tablist"');
    expect(aid).toBeGreaterThan(-1);
    expect(way).toBeGreaterThan(aid);
    expect(tabs).toBeGreaterThan(way);
    expect(html).toContain("border-2");
    expect(html).toContain("border-danger-solid");
    expect(html).toContain(`<li>${seizure.steps[0]}</li>`);
    expect(html).toContain(`<li>${TRIAGE.whileGoing[0]}</li>`);
    expect(html).not.toContain("Chăm bé tại nhà");
  });

  it("yellow without first aid: Trong lúc chờ đi khám uses the general home care", () => {
    const html = show({ result: { level: "yellow", findings: [] } });
    expect(html).toContain(">Trong lúc chờ đi khám</h2>");
    expect(html).toContain(`<li>${TRIAGE.homeCare[0]}</li>`);
  });

  it("green: Làm ngay tại nhà with the fever block; Chăm bé tại nhà only without suggestions", () => {
    const fever = TRIAGE.firstAid.find((b) => b.code === "fever");
    const sot = CONDITIONS.articles.find((a) => a.code === "sot");
    if (!fever || !sot) throw new Error("content");
    const withData = show({
      firstAid: [fever],
      suggestions: [
        { article: sot, matched: ["Sốt hoặc sờ thấy nóng"], score: 1 },
      ],
    });
    expect(withData).toContain(">Làm ngay tại nhà</h2>");
    expect(withData).toContain(`>${fever.title}</h3>`);
    expect(withData).not.toContain("Chăm bé tại nhà");
    const bare = show();
    expect(bare).toContain(">Chăm bé tại nhà</h2>");
    expect(bare).not.toContain("Làm ngay tại nhà");
    expect(bare).not.toContain('role="tablist"');
  });
});
