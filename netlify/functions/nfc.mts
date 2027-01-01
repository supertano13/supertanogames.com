import { getUser, login, verifyRequestOrigin } from "@netlify/identity";
import { aggiornaFisso, apriTag, creaTag, eFisso, fissoPronto, haFisso, haTag, segretoValido, togliTag } from "../../src/nfc.mts";

const json = (dati: unknown, status = 200) => Response.json(dati, { status, headers: { "cache-control": "private, no-store" } });
const errore = (messaggio: string, status: number) => json({ errore: messaggio }, status);

/** Prova email e password. Se vanno bene Identity crea i cookie di accesso, altrimenti dice cosa rispondere. */
async function entra(email: string, password: string, sbagliate: string) {
  try { await login(email, password); return null; }
  catch (e) {
    const status = (e as { status?: number }).status;
    if (status === 400 || status === 401) return errore(sbagliate, 401);
    if (status === 429) return errore("Troppi tentativi. Aspetta qualche minuto.", 429);
    console.error("NFC:", (e as Error).message);
    return errore("Qualcosa non ha funzionato. Riprova tra poco.", 503);
  }
}

/** POST /api/nfc/accedi entra con il tag. /api/nfc: GET dice se c'è un tag, POST lo crea,
 * PUT mette la password attuale nel link fisso, DELETE disattiva. */
export default async (req: Request) => {
  if (req.method !== "GET") try { verifyRequestOrigin(req); } catch { return errore("Origine non valida", 403); }
  const corpo = ["POST", "PUT"].includes(req.method) ? await req.json().catch(() => null) : null;

  if (new URL(req.url).pathname === "/api/nfc/accedi") {
    if (req.method !== "POST") return errore("Metodo non valido", 405);
    const chi = segretoValido(corpo?.segreto) ? await apriTag(corpo.segreto) : null;
    if (!chi) return errore("Questo tag non è valido o è stato disattivato.", 404);
    return (await entra(chi.email, chi.password, eFisso(corpo.segreto)
      ? "La password è cambiata. Entra una volta con quella nuova: il tag si aggiorna da solo."
      : "Email o password sono cambiate. Entra con quelle nuove e ricrea il tag dal profilo.")) ?? json({ ok: true });
  }

  const user = await getUser();
  if (!user) return errore("Accedi prima", 401);
  if (req.method === "GET") return json({ attivo: await haTag(user.id), fisso: await haFisso(user.id), pronto: await fissoPronto(user.id) });
  if (req.method === "DELETE") { await togliTag(user.id); return json({ attivo: false, fisso: false }); }
  if (!["POST", "PUT"].includes(req.method)) return errore("Metodo non valido", 405);
  if (typeof corpo?.password !== "string" || !corpo.password || !user.email) return errore("Scrivi la tua password.", 400);
  const no = await entra(user.email, corpo.password, "Password non corretta. Se entri con Google, creane prima una con «Password dimenticata».");
  if (no) return no;
  const fisso = await aggiornaFisso(user.id, user.email, corpo.password);
  if (req.method === "PUT") return json({ fisso });
  const segreto = await creaTag(user.id, user.email, corpo.password);
  return json({ attivo: true, fisso, link: `${new URL(req.url).origin}/accedi#nfc=${segreto}` });
};
export const config = { path: ["/api/nfc", "/api/nfc/accedi"], rateLimit: { windowSize: 60, windowLimit: 20, aggregateBy: ["ip", "domain"] } };
