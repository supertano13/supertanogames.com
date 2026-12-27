import { NAME } from "../../src/config.mts";
import { getGames, getPage, getPages, titleOf } from "../../src/data.mts";
import { blocksToMd, home, info, jsonData, llms, page, sitemap, type Info } from "../../src/render.mts";

const TYPES = { html: "text/html", md: "text/markdown", json: "application/json", xml: "application/xml" };

/** Dati freschi ogni 2 minuti; se una fonte è giù si riprova dopo 20 secondi. */
function reply(body: string, type: keyof typeof TYPES, complete = true, status = 200) {
  return new Response(body, {
    status,
    headers: {
      "content-type": `${TYPES[type]}; charset=utf-8`,
      "cache-control": "public, max-age=0, must-revalidate",
      "netlify-cdn-cache-control": complete
        ? "public, durable, s-maxage=120, stale-while-revalidate=180"
        : "public, s-maxage=20",
      "netlify-vary": "query=_",
      "x-content-type-options": "nosniff",
    },
  });
}

const orNull = <T,>(p: Promise<T>, name: string) =>
  p.catch((e) => { console.error(`${name}:`, e.message); return null; });

async function load(): Promise<Info> {
  const [games, all] = await Promise.all([orNull(getGames(), "Roblox"), orNull(getPages(), "Wix")]);
  const isEvent = (p: { slug: string }) => p.slug.startsWith("event-details/");
  return {
    games, now: new Date(),
    events: all && all.filter(isEvent), pages: all && all.filter((p) => !isEvent(p)),
  };
}

export default async (req: Request) => {
  const path = new URL(req.url).pathname;

  if (path.startsWith("/pagine/")) {
    const slug = path.slice(8).replace(/\/$/, "");
    try {
      const blocks = await getPage(slug);
      if (blocks) return reply(page({ slug, title: titleOf(slug) }, blocks), "html");
      return reply("<!DOCTYPE html><title>Pagina non trovata</title><h1>Pagina non trovata</h1><a href=\"/info\">Informazioni</a>", "html", false, 404);
    } catch (e) {
      console.error("Wix:", (e as Error).message);
      return reply("<!DOCTYPE html><title>Riprova tra poco</title><h1>Riprova tra poco</h1>", "html", false, 503);
    }
  }

  const i = await load();
  const ok = i.games !== null && i.pages !== null;
  switch (path) {
    case "/": return reply(home(i), "html", ok);
    case "/llms.txt": return reply(llms(i), "md", ok);
    case "/info.json": return reply(JSON.stringify(jsonData(i), null, 2), "json", ok);
    case "/sitemap.xml":
      return i.pages ? reply(sitemap([...i.pages, ...i.events!]), "xml") : reply("", "xml", false, 503);
    case "/llms-full.txt": {
      let complete = ok;
      const parts = await Promise.all([...(i.pages ?? []), ...(i.events ?? [])].map(async (p) => {
        const blocks = await getPage(p.slug).catch(() => { complete = false; return null; });
        return blocks?.length ? `## Pagina: ${p.title}\n\n${blocksToMd(blocks)}` : "";
      }));
      return reply([llms(i), `# ${NAME}: testo delle pagine`, ...parts.filter(Boolean)].join("\n\n"), "md", complete);
    }
    default: return reply(info(i), "html", ok);
  }
};

export const config = {
  path: ["/", "/info", "/info.json", "/llms.txt", "/llms-full.txt", "/sitemap.xml", "/pagine/*"],
  method: ["GET", "HEAD"],
};
