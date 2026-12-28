import * as cheerio from "cheerio";
import { ROBLOX_GROUP, ROBLOX_USER, WIX } from "./config.mts";
import { codice, type Immagini } from "./immagini.mts";
import { BADGE, essenza, leggiProfilo } from "./profilo.mjs";

export type Game = {
  name: string; url: string; description?: string; image?: string; visits: number;
  playing?: number; updated: string; owner: "gruppo" | "personale";
};
export type Evento = { title: string; description: string; image?: string; url: string };
export type Profilo = ReturnType<typeof leggiProfilo> & { codice: string };

async function get(url: string): Promise<Response> {
  const res = await fetch(url, { signal: AbortSignal.timeout(8000), headers: { accept: "*/*" } });
  if (!res.ok) throw new Error(`${new URL(url).host} ha risposto ${res.status}`);
  return res;
}
const clean = (s: string) => s.replace(/[\u200b\u3164\ufeff]/g, "").replace(/\s+/g, " ").trim();

/** Giochi pubblici con visite, giocatori online e icona, dalle API pubbliche di Roblox. */
export async function getGames(): Promise<Game[]> {
  const api = "https://games.roblox.com";
  const [group, user] = await Promise.all([
    get(`${api}/v2/groups/${ROBLOX_GROUP}/gamesV2?accessFilter=2&limit=50&sortOrder=Desc`).then((r) => r.json()),
    get(`${api}/v2/users/${ROBLOX_USER}/games?limit=50&sortOrder=Desc`).then((r) => r.json()),
  ]);
  const raw = [
    ...group.data.map((g: any) => ({ ...g, owner: "gruppo" })),
    ...user.data.map((g: any) => ({ ...g, owner: "personale" })),
  ].filter((g) => g.rootPlace && g.placeVisits > 0 && !/senza titolo|^!/i.test(g.name)).slice(0, 50);
  if (!raw.length) return [];
  const ids = raw.map((g) => g.id).join(",");
  // Dettagli e icone sono un di più: se mancano, la lista resta valida.
  const extra = (url: string) => get(url).then((r) => r.json()).then((j) => j.data as any[]).catch(() => []);
  const [live, icons] = await Promise.all([
    extra(`${api}/v1/games?universeIds=${ids}`),
    extra(`https://thumbnails.roblox.com/v1/games/icons?universeIds=${ids}&size=256x256&format=Png&isCircular=false`),
  ]);
  return raw
    .map((g) => {
      const l = live.find((x) => x.id === g.id);
      return {
        name: clean(l?.name ?? g.name),
        url: `https://www.roblox.com/it/games/${g.rootPlace.id}`,
        description: g.description ? clean(g.description) : undefined,
        image: icons.find((x) => x.targetId === g.id && x.state === "Completed")?.imageUrl,
        visits: l?.visits ?? g.placeVisits, playing: l?.playing, updated: l?.updated ?? g.updated, owner: g.owner,
      };
    })
    .sort((a, b) => a.owner.localeCompare(b.owner) || b.visits - a.visits);
}

/** Eventi pubblicati con Wix Events sul vecchio sito: si gestiscono ancora da lì. */
export async function getEvents(): Promise<Evento[]> {
  const res = await fetch(`${WIX}/event-pages-sitemap.xml`, { signal: AbortSignal.timeout(8000) });
  if (res.status === 404) return []; // Nessun evento pubblicato.
  if (!res.ok) throw new Error(`Wix ha risposto ${res.status}`);
  const $ = cheerio.load(await res.text(), { xml: true });
  const urls = $("url > loc").map((_, e) => $(e).text().trim()).get()
    .filter((u) => u.startsWith(`${WIX}/event-details/`)).slice(-8).reverse();
  return Promise.all(urls.map(async (url) => {
    const p = cheerio.load(await (await get(url)).text());
    const meta = (n: string) => clean(p(`meta[property="og:${n}"]`).attr("content") ?? "");
    const image = meta("image");
    return { url, title: meta("title").split(" | ")[0] || "Evento", description: meta("description"), image: image.startsWith("https://") ? image : undefined };
  }));
}

const GRADI = Object.keys(BADGE);
/** Più è basso, più il profilo sta in alto: badge nell'ordine di BADGE, poi admin senza badge, poi tutti gli altri. */
const importanza = (p: Profilo) => (p.extra ? (p.extra.badge.length ? Math.min(...p.extra.badge.map((b: string) => GRADI.indexOf(b))) : GRADI.length) : GRADI.length + 1);

type Utente = { id: string; roles?: string[]; userMetadata?: Record<string, unknown>; confirmedAt?: string; createdAt?: string };

/** I nickname degli admin, quindi anche di chi ha un badge: nessun altro può usarli, neanche se il profilo dell'admin è privato. */
export const tutelati = (users: Utente[]) => new Set(users.filter((u) => u.confirmedAt && u.roles?.includes("admin"))
  .map((u) => essenza(leggiProfilo(u.userMetadata, true).nickname)).filter(Boolean));

/** Solo i profili resi pubblici, dal più importante; a pari importanza prima chi si è iscritto prima. Il ruolo "nascosto" in Netlify Identity ne nasconde uno. */
export function pubblici(users: Utente[], immagini = new Map<string, Immagini>()): Profilo[] {
  const riservati = tutelati(users);
  return users
    .filter((u) => u.confirmedAt && !u.roles?.includes("nascosto"))
    .sort((a, b) => (Date.parse(a.createdAt ?? "") || Infinity) - (Date.parse(b.createdAt ?? "") || Infinity) || 0)
    .map((u) => { const c = codice(u.id); return { ...leggiProfilo(u.userMetadata, u.roles?.includes("admin"), immagini.get(c)), codice: c }; })
    .filter((p) => p.pubblico && p.nickname && (p.extra || !riservati.has(essenza(p.nickname))))
    .sort((a, b) => importanza(a) - importanza(b));
}
