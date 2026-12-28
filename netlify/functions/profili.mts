import { pubblici } from "../../src/data.mts";
import { elenco } from "../../src/immagini.mts";
import { profili } from "../../src/render.mts";
import { utenti } from "../../src/utenti.mts";

export default async () => {
  let lista = null;
  try {
    const tutti = await utenti();
    // Se l'archivio non risponde i profili restano visibili, con l'emoji al posto della foto.
    const immagini = await elenco().catch((e) => { console.error("Immagini:", e.message); return undefined; });
    lista = pubblici(tutti, immagini);
  } catch (e) { console.error("Profili:", (e as Error).message); }
  return new Response(profili(lista), {
    headers: { "content-type": "text/html; charset=utf-8", "cache-control": "public, max-age=0, must-revalidate",
      "netlify-cdn-cache-control": "public, s-maxage=30", "netlify-vary": "query=_" },
  });
};
export const config = { path: "/profili", method: ["GET", "HEAD"] };
