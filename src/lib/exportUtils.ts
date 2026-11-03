// Shared export helpers for AI responses: clipboard, Markdown download and PDF via print.

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Minimal, dependency-free Markdown → HTML for exports. */
export const markdownToHtml = (md: string): string => {
  const blocks = md.split(/```/);
  return blocks
    .map((part, i) => {
      if (i % 2 === 1) {
        const nl = part.indexOf("\n");
        const code = nl > -1 ? part.slice(nl + 1).replace(/\n$/, "") : part;
        return `<pre><code>${escapeHtml(code)}</code></pre>`;
      }
      return part
        .split(/\n{2,}/)
        .map((para) => {
          const trimmed = para.trim();
          if (!trimmed) return "";
          if (/^#{1,6}\s/.test(trimmed)) {
            const level = trimmed.match(/^#+/)![0].length;
            return `<h${level}>${inline(trimmed.replace(/^#+\s*/, ""))}</h${level}>`;
          }
          if (/^(\-|\*|\d+\.)\s/m.test(trimmed) && trimmed.split("\n").every((l) => /^(\s*)(\-|\*|\d+\.)\s/.test(l) || !l.trim())) {
            const ordered = /^\d+\./.test(trimmed.trim());
            const items = trimmed.split("\n").filter((l) => l.trim()).map((l) => `<li>${inline(l.replace(/^\s*(\-|\*|\d+\.)\s*/, ""))}</li>`).join("");
            return ordered ? `<ol>${items}</ol>` : `<ul>${items}</ul>`;
          }
          return `<p>${inline(trimmed).replace(/\n/g, "<br/>")}</p>`;
        })
        .join("");
    })
    .join("");
};

const inline = (s: string): string =>
  escapeHtml(s)
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/\*([^*]+)\*/g, "<em>$1</em>")
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2">$1</a>');

export const downloadMarkdown = (content: string, filename = "nexses-response.md") => {
  const blob = new Blob([content], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
};

export const exportPdf = (content: string, title = "Nexses Response") => {
  const win = window.open("", "_blank", "width=820,height=900");
  if (!win) return false;
  win.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${escapeHtml(title)}</title>
<style>
  body { font-family: ui-sans-serif, system-ui, sans-serif; color: #111; max-width: 720px; margin: 40px auto; line-height: 1.6; padding: 0 24px; }
  h1,h2,h3,h4 { margin: 1.2em 0 0.4em; }
  pre { background: #f4f4f5; border: 1px solid #e4e4e7; border-radius: 8px; padding: 12px; overflow-x: auto; font-size: 13px; }
  code { font-family: ui-monospace, monospace; }
  p code, li code { background: #f4f4f5; padding: 1px 5px; border-radius: 4px; font-size: 13px; }
  blockquote { border-left: 3px solid #ccc; margin: 0; padding-left: 12px; color: #444; }
  a { color: #1d4ed8; }
  footer { margin-top: 40px; font-size: 12px; color: #888; border-top: 1px solid #eee; padding-top: 8px; }
</style></head><body>
${markdownToHtml(content)}
<footer>Exported from Nexses AI</footer>
</body></html>`);
  win.document.close();
  win.focus();
  win.print();
  return true;
};
