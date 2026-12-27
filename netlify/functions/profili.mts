import { admin } from "@netlify/identity";
import { pubblici } from "../../src/data.mts";
import { elenco } from "../../src/immagini.mts";
import { profili } from "../../src/render.mts";

export default async () => {
  let lista = null;
  try {
    const utenti = [];
    for (let page = 1; page <= 10; page++) {
      const pagina = await admin.listUsers({ page, perPage: 100 });
      utenti.push(...pagina);
      if (pagina.length < 100) break;
    }
    // Se l'archivio non risponde i profili restano visibili, con l'emoji al posto della foto.
    const immagini = await elenco().catch((e) => { console.error("Immagini:", e.message); return undefined; });
    lista = pubblici(utenti, immagini);
  } catch (e) { console.error("Profili:", (e as Error).message); }
  return new Response(profili(lista), {
    headers: { "content-type": "text/html; charset=utf-8", "cache-control": "public, max-age=0, must-revalidate",
      "netlify-cdn-cache-control": "public, s-maxage=30", "netlify-vary": "query=_" },
  });
};
export const config = { path: "/profili", method: ["GET", "HEAD"] };
