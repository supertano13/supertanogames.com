import { getEvents, getGames } from "../../src/data.mts";
import { eventi, giochi, info, jsonData, llms, sitemap } from "../../src/render.mts";

const TYPES = { html: "text/html", md: "text/markdown", json: "application/json", xml: "application/xml" };

/** Dati freschi ogni 2 minuti; se una fonte è giù si riprova dopo 20 secondi. */
function reply(body: string, type: keyof typeof TYPES, complete = true) {
  return new Response(body, {
    headers: {
      "content-type": `${TYPES[type]}; charset=utf-8`,
      "cache-control": "public, max-age=0, must-revalidate",
      "netlify-cdn-cache-control": complete ? "public, durable, s-maxage=120, stale-while-revalidate=180" : "public, s-maxage=20",
      "netlify-vary": "query=_",
      "x-content-type-options": "nosniff",
    },
  });
}
const orNull = <T,>(p: Promise<T>, name: string) => p.catch((e) => { console.error(`${name}:`, e.message); return null; });

export default async (req: Request) => {
  const url = new URL(req.url), path = url.pathname, now = new Date();
  // Un solo indirizzo per pagina: /giochi/ porta a /giochi.
  if (path.length > 1 && path.endsWith("/")) return new Response(null, { status: 301, headers: { location: path.replace(/^\/+|\/+$/g, "").replace(/^/, "/") + url.search } });
  if (path === "/sitemap.xml") return reply(sitemap(), "xml");
  if (path === "/giochi") { const g = await orNull(getGames(), "Roblox"); return reply(giochi(g, now), "html", g !== null); }
  if (path === "/eventi") { const e = await orNull(getEvents(), "Eventi"); return reply(eventi(e), "html", e !== null); }
  const [games, events] = await Promise.all([orNull(getGames(), "Roblox"), orNull(getEvents(), "Eventi")]);
  const i = { games, events, now }, ok = games !== null && events !== null;
  if (path === "/llms.txt") return reply(llms(i), "md", ok);
  if (path === "/info.json") return reply(JSON.stringify(jsonData(i), null, 2), "json", ok);
  return reply(info(i), "html", ok);
};

export const config = { path: ["/giochi", "/eventi", "/info", "/info.json", "/llms.txt", "/sitemap.xml"], method: ["GET", "HEAD"] };
