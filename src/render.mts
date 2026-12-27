import { DESCRIPTION, EMAIL, NAME, PROJECTS, SITE, SOCIAL } from "./config.mts";
import type { Evento, Game, Profilo } from "./data.mts";
import { carta, classeCarta, volto } from "./carta.mjs";
import { esc, intro, layout } from "./layout.mjs";
import { PAGES } from "./pages.mjs";

/** null = fonte non raggiungibile in questo momento. */
export type Info = { games: Game[] | null; events: Evento[] | null; now: Date };

const S = ` | ${NAME}`;
const LIVE = [
  { path: "/giochi", title: "Giochi" + S, description: "Tutti i giochi Roblox di supertano13, con visite e giocatori online in tempo reale." },
  { path: "/eventi", title: "Eventi" + S, description: "Gli eventi della community di supertano13." },
  { path: "/profili", title: "Profili e classifica" + S, description: "I profili pubblici della community e la classifica dei mini giochi." },
  { path: "/info", title: "Informazioni in tempo reale" + S, description: DESCRIPTION },
];
const seo = (path: string) => LIVE.find((p) => p.path === path)!;
const pagine = [...PAGES.filter((p: any) => !p.noindex), ...LIVE] as { path: string; title: string; description: string }[];

const DOWN = "Dato non disponibile in questo momento.";
const md = (s: string) => s.replace(/([\[\]])/g, "\\$1");
const nomePagina = (t: string) => t.split(" | ")[0];
export const when = (d: Date) =>
  new Intl.DateTimeFormat("it-IT", { dateStyle: "long", timeStyle: "short", timeZone: "Europe/Rome" }).format(d) + " (ora italiana)";
const giorno = (s: string) => new Intl.DateTimeFormat("it-IT", { dateStyle: "long", timeZone: "Europe/Rome" }).format(new Date(s));
const online = (n: number) => (n === 1 ? "1 giocatore online" : `${n} giocatori online`);
const visite = (n: number) => (n === 1 ? "1 visita" : `${n.toLocaleString("it-IT")} visite`);
const stats = (g: Game) => [g.playing === undefined ? "" : online(g.playing), visite(g.visits), `aggiornato il ${giorno(g.updated)}`].filter(Boolean).join(", ");

export function llms(i: Info): string {
  const list = <T,>(items: T[] | null, f: (x: T) => string, empty: string) =>
    items === null ? DOWN : items.length ? items.map(f).join("\n") : empty;
  return `# ${NAME} (supertano13)

> ${DESCRIPTION}

Dati letti dal vivo il ${when(i.now)}. La cache dura pochi minuti: per dati freschi rileggi questo indirizzo.

## Giochi Roblox

${list(i.games, (g) => `- [${md(g.name)}](${g.url}): ${stats(g)}${g.description ? `. ${g.description}` : ""}`, "Nessun gioco pubblico.")}

## Eventi

${list(i.events, (e) => `- [${md(e.title)}](${e.url})${e.description ? `: ${e.description}` : ""}`, "Nessun evento pubblicato.")}

## Pagine del sito

${pagine.map((p) => `- [${nomePagina(p.title)}](${SITE}${p.path}): ${p.description}`).join("\n")}

## Altri progetti

${PROJECTS.map((p) => `- [${p.name}](${p.url}): ${p.text}`).join("\n")}

## Contatti e social

- Email: ${EMAIL}
${SOCIAL.map((s) => `- [${s.name}](${s.url})`).join("\n")}

## Formati

- [Dati in JSON](${SITE}/info.json)
- [Sitemap](${SITE}/sitemap.xml)
`;
}

export const jsonData = (i: Info) => ({
  name: NAME, alternateName: "supertano13", description: DESCRIPTION, url: SITE, email: EMAIL, generatedAt: i.now.toISOString(),
  games: i.games, events: i.events, projects: PROJECTS, social: SOCIAL,
  pages: pagine.map((p) => ({ title: nomePagina(p.title), description: p.description, url: SITE + p.path })),
});

export const sitemap = () => `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pagine.map((p) => `  <url><loc>${SITE}${p.path}</loc></url>`).join("\n")}
</urlset>
`;

const jsonLd = (graph: object[]) =>
  `<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(/</g, "\\u003c")}</script>\n`;
const org = { "@type": "Organization", "@id": `${SITE}/#org`, name: NAME, alternateName: ["Supertano¹³", "supertano13"], url: SITE, logo: `${SITE}/img/favicon.png`, email: EMAIL, sameAs: SOCIAL.map((s) => s.url) };
const gamesLd = (games: Game[] | null) => (games ?? []).filter((g) => g.owner === "gruppo").map((g) => ({
  "@type": "VideoGame", name: g.name, url: g.url, description: g.description, image: g.image, gamePlatform: "Roblox", dateModified: g.updated,
  author: { "@id": `${SITE}/#org` },
  interactionStatistic: { "@type": "InteractionCounter", interactionType: "https://schema.org/PlayAction", userInteractionCount: g.visits },
}));

const pagina = (path: string, titolo: string, testo: string, corpo: string, extra: object = {}) =>
  layout({ ...seo(path), ...extra, main: `<main id="main">\n${intro(titolo, testo)}\n<div class="wrap corpo">\n${corpo}\n</div>\n</main>` } as any);
const aggiornato = (d: Date) => `<p class="nota" style="margin-top:28px">Dati aggiornati il <time datetime="${d.toISOString()}">${when(d)}</time>.</p>`;
const riprova = `<p>${DOWN} Riprova tra poco.</p>`;

export function giochi(games: Game[] | null, now: Date): string {
  const carta = (g: Game) => `<li class="carta">${g.image ? `<img src="${esc(g.image)}" alt="" width="256" height="256" loading="lazy">` : ""}
<h3>${esc(g.name)}</h3>${g.playing === undefined ? "" : `<p class="online">${online(g.playing)}</p>`}
<p>${visite(g.visits)}. Aggiornato il ${giorno(g.updated)}.</p>${g.description ? `<p>${esc(g.description)}</p>` : ""}
<a class="btn black" href="${esc(g.url)}">Gioca su Roblox</a></li>`;
  const gruppo = (o: Game["owner"], t: string) => {
    const l = games!.filter((g) => g.owner === o);
    return l.length ? `<section><h2>${t}</h2><ul class="lista">${l.map(carta).join("\n")}</ul></section>` : "";
  };
  return pagina("/giochi", "Giochi", `Visite e giocatori online arrivano da Roblox. Parkoure 2D si trova in <a href="/scarica">Scarica</a>.`,
    games ? gruppo("gruppo", "I giochi dello studio") + gruppo("personale", "Esperimenti e primi giochi") + aggiornato(now) : riprova,
    { head: jsonLd([org, ...gamesLd(games)]) });
}

export function eventi(events: Evento[] | null): string {
  const corpo = events === null ? riprova : events.length
    ? `<ul class="lista eventi">${events.map((e) => `<li class="carta">${e.image ? `<img src="${esc(e.image)}" alt="" loading="lazy">` : ""}<h3>${esc(e.title)}</h3><p>${esc(e.description)}</p><a class="btn black" href="${esc(e.url)}">Dettagli e iscrizione</a></li>`).join("\n")}</ul>`
    : `<p>Nessun evento in programma. Li annunciamo sul <a href="https://discord.gg/9peNtKxvCc">server Discord</a>.</p>`;
  return pagina("/eventi", "Eventi", `Gli appuntamenti della community. L'iscrizione si fa sul vecchio sito.`, corpo);
}

export function profili(p: Profilo[] | null): string {
  const top = (k: "corri" | "memory", ordine: number, unita: string) => {
    const l = (p ?? []).filter((x) => x.punti[k]).sort((a, b) => ordine * (a.punti[k] - b.punti[k])).slice(0, 10);
    return l.length ? `<ol class="classifica">${l.map((x) => `<li>${volto(x, true)}<span>${esc(x.nickname)}</span><b>${x.punti[k]} ${unita}</b></li>`).join("")}</ol>` : `<p>Ancora nessun record. <a href="/gioca">Fai il primo</a>.</p>`;
  };
  const lista = p === null ? "<p>I profili non sono disponibili in questo momento.</p>" : p.length
    ? `<ul class="lista">${p.map((x) => `<li class="${classeCarta(x)}" data-codice="${x.codice}">${carta(x)}</li>`).join("\n")}</ul>`
    : "<p>Ancora nessun profilo pubblico. Il primo può essere il tuo.</p>";
  return pagina("/profili", "Profili", "Qui compare solo chi ha scelto di essere pubblico.", `<section><h2>Community</h2>${lista}
<p style="margin-top:28px"><a class="btn black" href="/account">Il mio profilo</a></p>
<p class="nota" style="margin-top:16px">Una foto o un testo non va bene? <a href="/contattaci">Segnalacelo</a> e lo togliamo.</p></section>
<section id="classifica"><h2>Classifica</h2><div class="duecol" style="margin-top:28px"><div><h3>Corri Tano</h3>${top("corri", -1, "punti")}</div><div><h3>Memory</h3>${top("memory", 1, "mosse")}</div></div></section>`,
    { noindex: true, modules: ["/js/profili.js"] });
}

export function info(i: Info): string {
  const link = (u: string, t: string) => `<a href="${esc(u)}">${esc(t)}</a>`;
  const list = <T,>(items: T[] | null, f: (x: T) => string, empty: string) =>
    items === null ? `<p>${DOWN}</p>` : items.length ? `<ul>${items.map((x) => `<li>${f(x)}</li>`).join("\n")}</ul>` : `<p>${empty}</p>`;
  return pagina("/info", "Dati in tempo reale", esc(DESCRIPTION), `<div class="testo">
<h2>Giochi Roblox</h2>${list(i.games, (g) => `${link(g.url, g.name)}: ${esc(stats(g))}`, "Nessun gioco pubblico.")}
<h2>Eventi</h2>${list(i.events, (e) => `${link(e.url, e.title)}: ${esc(e.description)}`, "Nessun evento pubblicato.")}
<h2>Pagine</h2>${list(pagine, (p) => `${link(p.path, nomePagina(p.title))}: ${esc(p.description)}`, "")}
<h2>Altri progetti</h2>${list(PROJECTS, (p) => `${link(p.url, p.name)}: ${esc(p.text)}`, "")}
<h2>Per le AI e gli sviluppatori</h2><p>${link("/llms.txt", "llms.txt")}, ${link("/info.json", "info.json")}, ${link("/sitemap.xml", "sitemap.xml")}</p></div>${aggiornato(i.now)}`,
    { head: jsonLd([org, { "@type": "WebSite", "@id": `${SITE}/#website`, name: NAME, description: DESCRIPTION, url: `${SITE}/`, inLanguage: "it", publisher: { "@id": org["@id"] } }, ...gamesLd(i.games)]) });
}
