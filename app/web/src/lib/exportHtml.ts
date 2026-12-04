/**
 * A part of the page saved as one standalone HTML file (a report): what is on screen, as it is shown (the language
 * the page is in, the theme, the charts), with the page's styles inlined, so it opens anywhere without the app.
 * Values typed into fields are written in, closed <details> opened, and elements marked data-no-export (close and
 * action buttons) left out; the rest of the controls stay as they look, but do nothing.
 */
import { LANG } from "./i18n";

/** Escapes text for HTML. */
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** The report as a whole document: the page's styles, the root element's attributes (theme, palette), a header with
 * the title and when it was made, then the body. Pure. */
export function reportDocument(o: { title: string; subtitle?: string; css: string; rootAttrs: [string, string][]; body: string; made: Date }): string {
  const attrs = o.rootAttrs.map(([k, v]) => ` ${k}="${esc(v)}"`).join("");
  const when = o.made.toLocaleString(LANG === "de" ? "de-DE" : "en-GB", { dateStyle: "long", timeStyle: "short" });
  const made = LANG === "de" ? `Erstellt am ${when} mit dem Intelligent Digital Twin` : `Made on ${when} with the Intelligent Digital Twin`;
  return `<!DOCTYPE html>
<html${attrs}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(o.title)}</title>
<style>${o.css.replace(/<\/style/gi, "<\\/style")}</style>
<style>
body { overflow: auto; height: auto; padding: 24px; background: var(--bg, #f6f6fb); }
.report__head { max-width: 1100px; margin: 0 auto 12px; }
.report__head h1 { margin: 0 0 4px; font-size: 22px; }
.report .dialog { position: static; max-height: none; overflow: visible; margin: 0 auto; box-shadow: none; }
.report button, .report input { pointer-events: none; }
@media print { body { padding: 0; background: none; } .report .dialog { width: 100%; } }
</style>
</head>
<body>
<header class="report__head"><h1>${esc(o.title)}</h1><div class="muted">${esc([o.subtitle, made].filter(Boolean).join(" · "))}</div></header>
<main class="report">${o.body}</main>
</body>
</html>
`;
}

/** The element as it is on screen, ready for the report: typed values written in, details open, data-no-export out. */
function staticCopy(el: HTMLElement): string {
  const clone = el.cloneNode(true) as HTMLElement;
  const from = el.querySelectorAll<HTMLInputElement>("input, select, textarea");
  clone.querySelectorAll<HTMLInputElement>("input, select, textarea").forEach((c, i) => {
    const o = from[i];
    if (o.type === "checkbox" || o.type === "radio") c.toggleAttribute("checked", o.checked);
    else c.setAttribute("value", o.value);
    c.setAttribute("readonly", "");
  });
  clone.querySelectorAll("details").forEach((d) => d.setAttribute("open", ""));
  clone.querySelectorAll("[data-no-export]").forEach((x) => x.remove());
  return clone.outerHTML;
}

/** Every style rule the page has (a sheet another origin will not let us read is skipped). */
function pageCss(): string {
  return [...document.styleSheets]
    .map((s) => {
      try {
        return [...s.cssRules].map((r) => r.cssText).join("\n");
      } catch {
        return "";
      }
    })
    .join("\n");
}

/** "Kosten und Annahmen: Rechenzentrum A" → "kosten-und-annahmen-rechenzentrum-a" */
export const fileSlug = (s: string) =>
  s
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80) || "report";

/** Saves the element as `<slug of title>-<date>.html` in the browser's downloads. */
export function exportHtml(el: HTMLElement, title: string, subtitle?: string) {
  const made = new Date();
  const root = document.documentElement;
  const html = reportDocument({
    title,
    subtitle,
    css: pageCss(),
    rootAttrs: [...root.attributes].map((a) => [a.name, a.value]),
    body: staticCopy(el),
    made,
  });
  const url = URL.createObjectURL(new Blob([html], { type: "text/html" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `${fileSlug(title)}-${made.toISOString().slice(0, 10)}.html`;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** The dialog a button sits in, saved as a report titled with its heading (the button's onClick). */
export function exportDialog(button: HTMLElement, subtitle?: string) {
  const box = button.closest<HTMLElement>(".dialog");
  if (box) exportHtml(box, box.querySelector("h2")?.textContent ?? "Report", subtitle);
}
