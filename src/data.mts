import * as cheerio from "cheerio";
import { EXCLUDED, ROBLOX_GROUP, ROBLOX_USER, TITLES, WIX } from "./config.mts";

export type Block = { tag: string; text: string; href?: string };
export type PageRef = { slug: string; title: string; updated?: string };
export type Game = {
  name: string; url: string; description?: string; visits: number;
  playing?: number; updated: string; owner: "gruppo" | "personale";
};

async function get(url: string): Promise<Response> {
  const res = await fetch(url, { signal: AbortSignal.timeout(9000), headers: { accept: "*/*" } });
  if (!res.ok) throw new Error(`${new URL(url).host} ha risposto ${res.status}`);
  return res;
}

export const isPublic = (slug: string) =>
  /^[a-z0-9][a-z0-9\-/]*$/i.test(slug) && !EXCLUDED.some((r) => r.test(slug));

export const titleOf = (slug: string) => {
  if (TITLES[slug]) return TITLES[slug];
  const last = slug.split("/").pop()!.replace(/-/g, " ");
  const title = last.charAt(0).toUpperCase() + last.slice(1);
  return slug.startsWith("event-details/") ? `Evento: ${title}` : title;
};

/** Elenco delle pagine, letto ogni volta dalle sitemap di Wix. */
export async function getPages(): Promise<PageRef[]> {
  const xml = await Promise.all([
    get(`${WIX}/pages-sitemap.xml`).then((r) => r.text()),
    // La sitemap eventi manca quando non ci sono eventi.
    get(`${WIX}/event-pages-sitemap.xml`).then((r) => r.text()).catch(() => ""),
  ]);
  const pages = new Map<string, PageRef>();
  for (const doc of xml) {
    const $ = cheerio.load(doc, { xml: true });
    $("url").each((_, el) => {
      const loc = $(el).children("loc").text().trim();
      if (!loc.startsWith(`${WIX}/`)) return;
      const slug = loc.slice(WIX.length + 1);
      if (isPublic(slug)) pages.set(slug, { slug, title: titleOf(slug), updated: $(el).children("lastmod").text().trim() || undefined });
    });
  }
  const order = Object.keys(TITLES);
  const rank = (s: string) => (order.indexOf(s) + 1 || order.length + 1);
  return [...pages.values()].sort((a, b) => rank(a.slug) - rank(b.slug) || a.slug.localeCompare(b.slug));
}

const clean = (s: string) => s.replace(/[\u200b\u3164\ufeff]/g, "").replace(/\s+/g, " ").trim();

/** Testo pubblico di una pagina Wix. null = pagina protetta o senza contenuto. */
export function extract(html: string): Block[] | null {
  const $ = cheerio.load(html);
  $("script,style,noscript,svg,iframe,template,form,button").remove();
  const main = $("#PAGES_CONTAINER");
  if (!main.length || /inserisci la password/i.test(main.text())) return null;
  const blocks: Block[] = [];
  const add = (b: Block) => {
    if (!/[\p{L}\p{N}]/u.test(b.text)) return;
    if (!blocks.some((x) => x.text === b.text && x.href === b.href)) blocks.push(b);
  };
  main.find("h1,h2,h3,h4,h5,h6,p,li,a[href]").each((_, el) => {
    const $el = $(el);
    if (el.tagName === "a" && $el.closest("h1,h2,h3,h4,h5,h6,p").length) return;
    if (el.tagName === "li" && $el.find("h1,h2,h3,h4,h5,h6,p,a").length) return;
    const link = el.tagName === "a" ? $el : $el.find("a[href]").first();
    const href = link.attr("href");
    add({ tag: el.tagName, text: clean($el.text()), ...(href && /^https?:\/\//.test(href) ? { href } : {}) });
  });
  return blocks;
}

export async function getPage(slug: string): Promise<Block[] | null> {
  if (!isPublic(slug)) return null;
  const res = await fetch(`${WIX}/${slug}`, { signal: AbortSignal.timeout(9000) });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Wix ha risposto ${res.status}`);
  return extract(await res.text());
}

/** Giochi pubblici con visite e giocatori online, dalle API pubbliche di Roblox. */
export async function getGames(): Promise<Game[]> {
  const api = "https://games.roblox.com";
  const [group, user] = await Promise.all([
    get(`${api}/v2/groups/${ROBLOX_GROUP}/gamesV2?accessFilter=2&limit=50&sortOrder=Desc`).then((r) => r.json()),
    get(`${api}/v2/users/${ROBLOX_USER}/games?limit=50&sortOrder=Desc`).then((r) => r.json()),
  ]);
  const raw = [
    ...group.data.map((g: any) => ({ ...g, owner: "gruppo" })),
    ...user.data.map((g: any) => ({ ...g, owner: "personale" })),
  ].filter((g) => g.rootPlace && g.placeVisits > 0 && !/senza titolo|^!/i.test(g.name));
  const live = new Map<number, any>();
  try {
    const ids = raw.map((g) => g.id).slice(0, 50).join(",");
    if (ids) for (const g of (await (await get(`${api}/v1/games?universeIds=${ids}`)).json()).data) live.set(g.id, g);
  } catch { /* Senza questi dati restano comunque le visite. */ }
  return raw
    .map((g) => ({
      name: clean(live.get(g.id)?.name ?? g.name),
      url: `https://www.roblox.com/it/games/${g.rootPlace.id}`,
      description: g.description ? clean(g.description) : undefined,
      visits: live.get(g.id)?.visits ?? g.placeVisits,
      playing: live.get(g.id)?.playing,
      updated: live.get(g.id)?.updated ?? g.updated,
      owner: g.owner,
    }))
    .sort((a, b) => a.owner.localeCompare(b.owner) || b.visits - a.visits);
}
