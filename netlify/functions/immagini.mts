import { getUser, verifyRequestOrigin } from "@netlify/identity";
import { archivio, codice, elenco, formato, MAX_BYTE, MIME, TIPI, togli, type Tipo } from "../../src/immagini.mts";

const privato = { "cache-control": "private, no-store" };
const json = (dati: unknown, status = 200) => Response.json(dati, { status, headers: privato });
const errore = (messaggio: string, status: number) => json({ errore: messaggio }, status);

async function mostra(path: string) {
  const m = path.match(/^\/immagini\/((?:foto|banner)\/[0-9a-f]{32}\.(png|jpg|gif))$/);
  const dati = m && (await archivio().get(m[1], { type: "arrayBuffer" }));
  if (!m || !dati) return new Response("Immagine non trovata", { status: 404, headers: privato });
  return new Response(dati, { headers: {
    "content-type": MIME[m[2]], "x-content-type-options": "nosniff", "content-security-policy": "default-src 'none'",
    "cache-control": "public, max-age=600", "netlify-cdn-cache-control": "public, s-maxage=600", "netlify-vary": "query=v",
  } });
}

/** /api/immagini: GET le proprie, POST ?tipo= ne carica una, DELETE ?tipo= la toglie (un admin anche ad altri, con &di=). */
export default async (req: Request) => {
  const url = new URL(req.url);
  if (url.pathname.startsWith("/immagini/")) return req.method === "GET" || req.method === "HEAD" ? mostra(url.pathname) : errore("Metodo non valido", 405);

  if (req.method !== "GET") try { verifyRequestOrigin(req); } catch { return errore("Origine non valida", 403); }
  const user = await getUser();
  if (!user) return errore("Accedi prima", 401);
  const admin = user.roles?.includes("admin") ?? false, mio = codice(user.id);
  const stato = async () => json({ admin, ...(await elenco(mio)).get(mio) });
  if (req.method === "GET") return stato();

  const tipo = url.searchParams.get("tipo") as Tipo;
  if (!TIPI.includes(tipo)) return errore("Tipo non valido", 400);
  if (req.method === "DELETE") {
    const di = url.searchParams.get("di") ?? mio;
    if (di !== mio && !admin) return errore("Non puoi farlo", 403);
    if (!/^[0-9a-f]{32}$/.test(di)) return errore("Profilo non valido", 400);
    await togli(di, [tipo]);
    return stato();
  }
  if (req.method !== "POST") return errore("Metodo non valido", 405);
  if (tipo === "banner" && !admin) return errore("Il banner è riservato agli admin.", 403);
  if (Number(req.headers.get("content-length")) > MAX_BYTE) return errore("L'immagine supera i 3 MB.", 413);
  const dati = await req.arrayBuffer();
  if (dati.byteLength > MAX_BYTE) return errore("L'immagine supera i 3 MB.", 413);
  const tipoFile = formato(new Uint8Array(dati));
  if (!tipoFile) return errore("Usa un file PNG o JPG.", 415);
  const animata = tipoFile === "gif" || (tipoFile === "png" && Buffer.from(dati).includes("acTL"));
  if (animata && !admin) return errore("Le immagini animate sono riservate agli admin.", 403);
  await archivio().set(`${tipo}/${mio}.${tipoFile}`, dati);
  await togli(mio, [tipo], tipoFile);
  return stato();
};
export const config = { path: ["/api/immagini", "/immagini/*"] };
