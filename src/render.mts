import { DESCRIPTION, EMAIL, NAME, PROJECTS, SITE, SOCIAL, WIX } from "./config.mts";
import type { Block, Game, PageRef } from "./data.mts";

/** null = fonte non raggiungibile in questo momento. */
export type Info = { games: Game[] | null; pages: PageRef[] | null; events: PageRef[] | null; now: Date };

export const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const md = (s: string) => s.replace(/([\[\]])/g, "\\$1");
const DOWN = "Dato non disponibile in questo momento.";

export const when = (d: Date) =>
  new Intl.DateTimeFormat("it-IT", { dateStyle: "long", timeStyle: "short", timeZone: "Europe/Rome" }).format(d) + " (ora italiana)";
const day = (s: string) => s.slice(0, 10);

const stats = (g: Game) =>
  [g.playing === undefined ? "" : `${g.playing} giocatori online ora`, `${g.visits} visite`, `aggiornato il ${day(g.updated)}`]
    .filter(Boolean).join(", ");

export function llms(i: Info): string {
  const list = <T,>(items: T[] | null, f: (x: T) => string, empty: string) =>
    items === null ? DOWN : items.length ? items.map(f).join("\n") : empty;
  return `# ${NAME}

> ${DESCRIPTION}

Dati letti dal vivo il ${when(i.now)}. La cache dura al massimo pochi minuti: per dati freschi rileggi questo indirizzo.

## Giochi Roblox

${list(i.games, (g) => `- [${md(g.name)}](${g.url}): ${stats(g)}${g.description ? `. ${g.description}` : ""}`, "Nessun gioco pubblico.")}

## Eventi

${list(i.events, (e) => `- [${md(e.title)}](${SITE}/pagine/${e.slug})`, "Nessun evento pubblicato.")}

## Pagine del sito

${list(i.pages, (p) => `- [${md(p.title)}](${SITE}/pagine/${p.slug})`, "Nessuna pagina.")}

## Altri progetti

${PROJECTS.map((p) => `- [${p.name}](${p.url}): ${p.text}`).join("\n")}

## Contatti e social

- Email: ${EMAIL}
${SOCIAL.map((s) => `- [${s.name}](${s.url})`).join("\n")}

## Formati

- [Testo completo di tutte le pagine](${SITE}/llms-full.txt)
- [Dati in JSON](${SITE}/info.json)
- [Sitemap](${SITE}/sitemap.xml)
`;
}

export const blocksToMd = (blocks: Block[]) =>
  blocks.map((b) => {
    const text = b.href ? `[${md(b.text)}](${b.href})` : b.text;
    if (/^h[1-6]$/.test(b.tag)) return `### ${text}`;
    return b.tag === "li" ? `- ${text}` : text;
  }).join("\n\n");

export const jsonData = (i: Info) => ({
  name: NAME, description: DESCRIPTION, url: SITE, email: EMAIL,
  generatedAt: i.now.toISOString(),
  games: i.games, events: i.events?.map(ref) ?? null, pages: i.pages?.map(ref) ?? null,
  projects: PROJECTS, social: SOCIAL,
});
const ref = (p: PageRef) => ({ title: p.title, url: `${SITE}/pagine/${p.slug}`, updated: p.updated });

export function sitemap(pages: PageRef[]): string {
  const url = (loc: string, mod?: string) => `  <url><loc>${esc(loc)}</loc>${mod ? `<lastmod>${esc(mod)}</lastmod>` : ""}</url>`;
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${[url(`${SITE}/`), url(`${SITE}/info`), ...pages.map((p) => url(`${SITE}/pagine/${p.slug}`, p.updated))].join("\n")}
</urlset>
`;
}

const ld = (i: Info) => ({
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "Organization", "@id": `${SITE}/#org`, name: "T Interactive Studios", alternateName: ["Supertano¹³", "supertano13"],
      url: SITE, logo: `${SITE}/favicon.png`, email: EMAIL, sameAs: SOCIAL.map((s) => s.url) },
    { "@type": "WebSite", "@id": `${SITE}/#website`, name: NAME, description: DESCRIPTION, url: `${SITE}/`, inLanguage: "it",
      publisher: { "@id": `${SITE}/#org` } },
    ...(i.games ?? []).filter((g) => g.owner === "gruppo").map((g) => ({
      "@type": "VideoGame", name: g.name, url: g.url, description: g.description, gamePlatform: "Roblox",
      dateModified: g.updated, author: { "@id": `${SITE}/#org` },
      interactionStatistic: { "@type": "InteractionCounter", interactionType: "https://schema.org/PlayAction", userInteractionCount: g.visits },
    })),
  ],
});

function shell(o: { title: string; description: string; path: string; head?: string; body: string }): string {
  return `<!DOCTYPE html>
<html lang="it">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(o.title)}</title>
<meta name="description" content="${esc(o.description)}">
<link rel="canonical" href="${SITE}${esc(o.path)}">
<link rel="alternate" type="text/markdown" title="Versione per AI" href="/llms.txt">
<link rel="alternate" type="application/json" title="Dati in tempo reale" href="/info.json">
<link rel="icon" type="image/png" href="/favicon.png">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(NAME)}">
<meta property="og:title" content="${esc(o.title)}">
<meta property="og:description" content="${esc(o.description)}">
<meta property="og:url" content="${SITE}${esc(o.path)}">
${o.head ?? ""}</head>
<body>
${o.body}
</body>
</html>
`;
}

const READABLE = `<style>
body{font:1rem/1.6 system-ui,sans-serif;max-width:44rem;margin:0 auto;padding:1.5rem 1rem 4rem;color:#1b1b1f;background:#fff}
a{color:#0b57d0}h1,h2,h3{line-height:1.25}li{margin:.4rem 0;overflow-wrap:anywhere}
@media(prefers-color-scheme:dark){body{color:#ececf1;background:#141418}a{color:#9cc2ff}}
</style>
`;

function infoHtml(i: Info): string {
  const link = (u: string, t: string) => `<a href="${esc(u)}">${esc(t)}</a>`;
  const list = <T,>(items: T[] | null, f: (x: T) => string, empty: string) =>
    items === null ? `<p>${DOWN}</p>` : items.length ? `<ul>${items.map((x) => `<li>${f(x)}</li>`).join("\n")}</ul>` : `<p>${empty}</p>`;
  return `<main>
<h1>${esc(NAME)}</h1>
<p>${esc(DESCRIPTION)}</p>
<p>Dati aggiornati il <time datetime="${i.now.toISOString()}">${when(i.now)}</time>.</p>
<h2>Giochi Roblox</h2>
${list(i.games, (g) => `${link(g.url, g.name)}: ${esc(stats(g))}${g.description ? `. ${esc(g.description)}` : ""}`, "Nessun gioco pubblico.")}
<h2>Eventi</h2>
${list(i.events, (e) => link(`/pagine/${e.slug}`, e.title), "Nessun evento pubblicato.")}
<h2>Pagine</h2>
${list(i.pages, (p) => link(`/pagine/${p.slug}`, p.title), "Nessuna pagina.")}
<h2>Altri progetti</h2>
${list(PROJECTS, (p) => `${link(p.url, p.name)}: ${esc(p.text)}`, "")}
<h2>Contatti e social</h2>
<ul><li>${link(`mailto:${EMAIL}`, EMAIL)}</li>
${SOCIAL.map((s) => `<li>${link(s.url, s.name)}</li>`).join("\n")}</ul>
</main>`;
}

const jsonLd = (i: Info) => `<script type="application/ld+json">${JSON.stringify(ld(i)).replace(/</g, "\\u003c")}</script>\n`;

/** Home: i visitatori vedono il sito Wix a tutto schermo, come prima; sotto c'è lo stesso contenuto in HTML. */
export const home = (i: Info) => shell({
  title: NAME, description: DESCRIPTION, path: "/",
  head: `${jsonLd(i)}<style>html,body{margin:0;height:100%;overflow:hidden}iframe{position:fixed;inset:0;width:100vw;height:100vh;border:0;background:#fff}</style>\n`,
  body: `<iframe src="${WIX}/" title="supertano13" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"></iframe>
<div inert>${infoHtml(i)}</div>`,
});

export const info = (i: Info) => shell({
  title: `Informazioni in tempo reale | ${NAME}`, description: DESCRIPTION, path: "/info",
  head: jsonLd(i) + READABLE, body: infoHtml(i) + `\n<p><a href="/">Apri il sito</a></p>`,
});

export function page(p: PageRef, blocks: Block[]): string {
  const text = blocks.map((b) => b.text).join(" ");
  const html = blocks.map((b) => {
    const tag = /^h[1-6]$/.test(b.tag) ? "h2" : "p";
    return `<${tag}>${b.href ? `<a href="${esc(b.href)}">${esc(b.text)}</a>` : esc(b.text)}</${tag}>`;
  }).join("\n");
  return shell({
    title: `${p.title} | ${NAME}`, description: (text.slice(0, 155) || DESCRIPTION).trim(), path: `/pagine/${p.slug}`, head: READABLE,
    body: `<main>
<h1>${esc(p.title)}</h1>
${html || "<p>Questa pagina contiene soprattutto elementi interattivi o immagini.</p>"}
</main>
<p><a href="${esc(`${WIX}/${p.slug}`)}">Apri la pagina originale</a> · <a href="/info">Tutte le informazioni</a></p>`,
  });
}
