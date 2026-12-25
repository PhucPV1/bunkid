import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CONDITIONS } from "@/lib/content/conditions";
import { ICON_PATHS } from "@/lib/ui/icons";
import { ConditionsScreen } from "./ConditionsScreen";

describe("ConditionsScreen", () => {
  it("a header back to Chăm sóc, triage and 115 buttons, and one glass article per condition", () => {
    const html = renderToStaticMarkup(<ConditionsScreen />);
    expect(html).toMatch(/<a[^>]*href="\/tien-ich"[^>]*>.*Chăm sóc<\/a>/);
    expect(html).not.toContain('href="/suc-khoe"');
    expect(html).toContain(`>${CONDITIONS.title}</h1>`);
    // Spec 2026-12-24 (lần 2) R39: triage comes back to this page.
    expect(html).toContain('href="/trieu-chung?tu=benh"');
    // Spec 2026-12-24 (lần 2) R42: the button and the sentence above it.
    expect(html).toMatch(
      /<a [^>]*href="\/trieu-chung\?tu=benh"[^>]*>Kiểm tra triệu chứng<\/a>/,
    );
    expect(html).toContain(
      "Khi bé có dấu hiệu lạ, dùng Kiểm tra triệu chứng hoặc hỏi bác sĩ.</p>",
    );
    expect(html).toContain('href="tel:115"');
    expect(html).toContain("bg-danger-solid");
    expect(html.match(/<details[^>]*class="group glass/g)).toHaveLength(
      CONDITIONS.articles.length,
    );
    expect(html).toContain(`d="${ICON_PATHS.chevronRight}"`);
    expect(html).toContain(">Khi nào đi khám ngay</h3>");
    expect(html).not.toContain("rounded-2xl border");
    expect(html).not.toContain("bg-alarm");
  });
});
