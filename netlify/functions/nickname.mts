import { tutelati } from "../../src/data.mts";
import { essenza } from "../../src/profilo.mjs";
import { utenti } from "../../src/utenti.mts";

/** /api/nickname?nome=: dice solo se il nickname è di un admin, senza dire di chi. */
export default async (req: Request) => {
  const nome = new URL(req.url).searchParams.get("nome") ?? "";
  if (!nome || nome.length > 40) return Response.json({ errore: "Nome non valido" }, { status: 400 });
  try {
    return Response.json({ libero: !tutelati(await utenti()).has(essenza(nome)) }, { headers: { "cache-control": "no-store" } });
  } catch (e) {
    console.error("Nickname:", (e as Error).message);
    return Response.json({ errore: "Riprova" }, { status: 503 });
  }
};
export const config = { path: "/api/nickname", method: "GET", rateLimit: { windowSize: 60, windowLimit: 30, aggregateBy: ["ip", "domain"] } };
