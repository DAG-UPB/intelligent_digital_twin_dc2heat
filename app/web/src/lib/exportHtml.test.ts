import { describe, expect, it } from "vitest";
import { fileSlug, reportDocument } from "./exportHtml";

describe("reportDocument", () => {
  const doc = reportDocument({
    title: 'Costs <&> "A"',
    subtitle: "Site 1",
    css: ".x{color:red}</style><script>",
    rootAttrs: [["data-theme", "dark"]],
    body: "<div class=\"dialog\">body</div>",
    made: new Date(2026, 11, 4, 10, 0),
  });

  it("is a whole document with the page's styles, theme and body", () => {
    expect(doc.startsWith("<!DOCTYPE html>")).toBe(true);
    expect(doc).toContain('<html data-theme="dark">');
    expect(doc).toContain(".x{color:red}");
    expect(doc).toContain('<main class="report"><div class="dialog">body</div></main>');
  });

  it("escapes the title and cannot close its style element early", () => {
    expect(doc).toContain("<title>Costs &lt;&amp;&gt; &quot;A&quot;</title>");
    expect(doc).not.toContain("</style><script>");
  });
});

describe("fileSlug", () => {
  it("makes a plain file name", () => {
    expect(fileSlug("Kosten und Annahmen: Wärme Süd")).toBe("kosten-und-annahmen-warme-sud");
    expect(fileSlug("???")).toBe("report");
  });
});
