import { describe, it, expect } from "vitest";
import { markdownToHtml } from "./exportUtils";

describe("markdownToHtml", () => {
  it("escapes HTML so pasted markup cannot inject", () => {
    expect(markdownToHtml("<script>alert(1)</script>")).not.toContain("<script>");
    expect(markdownToHtml("<script>alert(1)</script>")).toContain("&lt;script&gt;");
  });

  it("renders fenced code blocks as escaped pre/code", () => {
    const html = markdownToHtml("before\n```\nconst a = '<b>';\n```\nafter");
    expect(html).toContain("<pre><code>");
    expect(html).toContain("const a = '&lt;b&gt;';");
  });

  it("converts headings, bold and inline code", () => {
    const html = markdownToHtml("## Title\n\nThis is **bold** and `code` here");
    expect(html).toContain("<h2>Title</h2>");
    expect(html).toContain("<strong>bold</strong>");
    expect(html).toContain("<code>code</code>");
  });

  it("converts unordered and ordered lists", () => {
    const html = markdownToHtml("- one\n- two");
    expect(html).toContain("<ul><li>one</li><li>two</li></ul>");
    expect(markdownToHtml("1. first\n2. second")).toContain("<ol><li>first</li><li>second</li></ol>");
  });
});
