import { admin, getUser, verifyRequestOrigin } from "@netlify/identity";
import { codice, togli } from "../../src/immagini.mts";
import { togliTag } from "../../src/nfc.mts";

/** Elimina solo l'account di chi fa la richiesta, con le sue immagini e il tag NFC. */
export default async (req: Request) => {
  try { verifyRequestOrigin(req); } catch { return new Response("Origine non valida", { status: 403 }); }
  const user = await getUser();
  if (!user) return new Response("Accedi prima", { status: 401 });
  await togli(codice(user.id));
  await togliTag(user.id);
  await admin.deleteUser(user.id);
  return new Response(null, { status: 204 });
};
export const config = { path: "/api/elimina-account", method: "POST" };
