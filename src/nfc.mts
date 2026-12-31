import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { getStore } from "@netlify/blobs";
import { codice } from "./immagini.mts";

// Accesso con un tag NFC. Il tag contiene un segreto casuale che il sito non conserva: qui restano
// solo la sua impronta e le credenziali cifrate con quel segreto, illeggibili senza il tag.
type Tag = { di: string; iv: string; dati: string; sigillo: string };

const archivio = () => getStore({ name: "nfc", consistency: "strong" });
const impronta = (uso: string, segreto: string) => createHash("sha256").update(`${uso}|${segreto}`).digest();
const nomeTag = (segreto: string) => impronta("nfc-nome", segreto).toString("hex");

export const segretoValido = (s: unknown): s is string => typeof s === "string" && /^[\w-]{43}$/.test(s);

/** Ogni utente ha un solo tag: crearne uno nuovo disattiva il precedente. Restituisce il segreto da scrivere. */
export async function creaTag(id: string, email: string, password: string) {
  const segreto = randomBytes(32).toString("base64url"), iv = randomBytes(12), di = codice(id);
  const c = createCipheriv("aes-256-gcm", impronta("nfc-chiave", segreto), iv).setAAD(Buffer.from(di));
  const dati = Buffer.concat([c.update(JSON.stringify({ email, password }), "utf8"), c.final()]);
  const tag: Tag = { di, iv: iv.toString("base64"), dati: dati.toString("base64"), sigillo: c.getAuthTag().toString("base64") };
  await togliTag(id);
  await archivio().setJSON(`tag/${nomeTag(segreto)}`, tag);
  await archivio().set(`utente/${di}`, nomeTag(segreto));
  return segreto;
}

/** Le credenziali aperte dal tag, oppure null se il tag è sconosciuto o disattivato. */
export async function apriTag(segreto: string): Promise<{ email: string; password: string } | null> {
  const nome = nomeTag(segreto), tag = (await archivio().get(`tag/${nome}`, { type: "json" })) as Tag | null;
  if (!tag || (await archivio().get(`utente/${tag.di}`)) !== nome) return null;
  const d = createDecipheriv("aes-256-gcm", impronta("nfc-chiave", segreto), Buffer.from(tag.iv, "base64"))
    .setAAD(Buffer.from(tag.di)).setAuthTag(Buffer.from(tag.sigillo, "base64"));
  return JSON.parse(Buffer.concat([d.update(Buffer.from(tag.dati, "base64")), d.final()]).toString("utf8"));
}

export const haTag = async (id: string) => Boolean(await archivio().get(`utente/${codice(id)}`));

export async function togliTag(id: string) {
  const chi = `utente/${codice(id)}`, nome = await archivio().get(chi);
  await archivio().delete(chi);
  if (nome) await archivio().delete(`tag/${nome}`);
}
