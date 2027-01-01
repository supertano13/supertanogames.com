import { createCipheriv, createDecipheriv, createHash, createPrivateKey, createPublicKey, diffieHellman, generateKeyPairSync, randomBytes, type KeyObject } from "node:crypto";
import { getStore } from "@netlify/blobs";
import { codice } from "./immagini.mts";

// Accesso con un tag NFC. Il tag contiene un segreto casuale che il sito non conserva: qui restano
// solo la sua impronta e le credenziali cifrate con quel segreto, illeggibili senza il tag.
type Tag = { di: string; iv: string; dati: string; sigillo: string; eph?: string };
type Credenziali = { email: string; password: string };

/**
 * Il link fisso di Supertano13: resta valido anche se cambia la password o crea un altro tag.
 * `nome` è l'impronta del segreto e `chiave` serve solo a cifrare: da qui non si ricava il link.
 */
export const FISSO = {
  di: "7ab6c8bdc0884f1692eafb038ae9111c",
  nome: "758b75f5daa4850cf4b713d8832b0db72081eefce8119eee8b13eccd4c252fc6",
  chiave: "5RunXx9WJURJzIgWRTpTpRbOKivhIT3UwgFRm16snkk",
};

const archivio = () => getStore({ name: "nfc", consistency: "strong" });
const impronta = (uso: string, segreto: string) => createHash("sha256").update(`${uso}|${segreto}`).digest();
const nomeTag = (segreto: string) => impronta("nfc-nome", segreto).toString("hex");
const b64 = (s: string) => Buffer.from(s, "base64");

export const segretoValido = (s: unknown): s is string => typeof s === "string" && /^[\w-]{43}$/.test(s);

function cifra(chiave: Buffer, di: string, chi: Credenziali): Tag {
  const iv = randomBytes(12), c = createCipheriv("aes-256-gcm", chiave, iv).setAAD(Buffer.from(di));
  const dati = Buffer.concat([c.update(JSON.stringify({ email: chi.email, password: chi.password }), "utf8"), c.final()]);
  return { di, iv: iv.toString("base64"), dati: dati.toString("base64"), sigillo: c.getAuthTag().toString("base64") };
}
function decifra(chiave: Buffer, tag: Tag): Credenziali {
  const d = createDecipheriv("aes-256-gcm", chiave, b64(tag.iv)).setAAD(Buffer.from(tag.di)).setAuthTag(b64(tag.sigillo));
  return JSON.parse(Buffer.concat([d.update(b64(tag.dati)), d.final()]).toString("utf8"));
}

// Link fisso: chiunque può cifrare con la chiave pubblica, solo chi ha il segreto può decifrare (X25519).
const pubblica = (x: string) => createPublicKey({ key: { kty: "OKP", crv: "X25519", x }, format: "jwk" });
const privata = (segreto: string) =>
  createPrivateKey({ key: Buffer.concat([Buffer.from("302e020100300506032b656e04220420", "hex"), impronta("nfc-x25519", segreto)]), format: "der", type: "pkcs8" });
const inJwk = (k: KeyObject) => k.export({ format: "jwk" }).x as string;
const comune = (privateKey: KeyObject, publicKey: KeyObject, eph: string) =>
  createHash("sha256").update("nfc-fisso").update(diffieHellman({ privateKey, publicKey })).update(eph).digest();
export const chiavePubblica = (segreto: string) => inJwk(createPublicKey(privata(segreto)));
export const nomeDi = nomeTag;

const spento = () => `spento/${FISSO.nome}`;
/** Vero se l'utente ha un link fisso e non l'ha disattivato. */
export const haFisso = async (id: string) => codice(id) === FISSO.di && (await archivio().get(spento())) === null;

/** Vero quando il link fisso contiene già le credenziali e quindi fa entrare. */
export const fissoPronto = async (id: string) => (await haFisso(id)) && (await archivio().get(`tag/${FISSO.nome}`)) !== null;

/** Mette nel link fisso le credenziali attuali. Non fa nulla per gli altri utenti o se il link è disattivato. */
export async function aggiornaFisso(id: string, email: string, password: string) {
  if (!(await haFisso(id))) return false;
  const { privateKey, publicKey } = generateKeyPairSync("x25519"), eph = inJwk(publicKey);
  const tag = cifra(comune(privateKey, pubblica(FISSO.chiave), eph), FISSO.di, { email, password });
  await archivio().setJSON(`tag/${FISSO.nome}`, { ...tag, eph });
  return true;
}

/** Ogni utente ha un solo tag, oltre al link fisso: crearne uno nuovo disattiva il precedente. Restituisce il segreto da scrivere. */
export async function creaTag(id: string, email: string, password: string) {
  const segreto = randomBytes(32).toString("base64url"), di = codice(id);
  const tag = cifra(impronta("nfc-chiave", segreto), di, { email, password });
  await togliNormale(di);
  await archivio().setJSON(`tag/${nomeTag(segreto)}`, tag);
  await archivio().set(`utente/${di}`, nomeTag(segreto));
  return segreto;
}

export const eFisso = (segreto: string) => nomeTag(segreto) === FISSO.nome;

/** Le credenziali aperte dal tag, oppure null se il tag è sconosciuto o disattivato. */
export async function apriTag(segreto: string): Promise<Credenziali | null> {
  const nome = nomeTag(segreto), tag = (await archivio().get(`tag/${nome}`, { type: "json" })) as Tag | null;
  if (!tag) return null;
  if (nome === FISSO.nome) return tag.eph && tag.di === FISSO.di ? decifra(comune(privata(segreto), pubblica(tag.eph), tag.eph), tag) : null;
  if ((await archivio().get(`utente/${tag.di}`)) !== nome) return null;
  return decifra(impronta("nfc-chiave", segreto), tag);
}

export const haTag = async (id: string) => Boolean(await archivio().get(`utente/${codice(id)}`));

async function togliNormale(di: string) {
  const chi = `utente/${di}`, nome = await archivio().get(chi);
  await archivio().delete(chi);
  if (nome) await archivio().delete(`tag/${nome}`);
}

/** Disattiva tutto, anche il link fisso: serve se il tag viene perso, quindi non si riattiva da solo. */
export async function togliTag(id: string) {
  const di = codice(id);
  await togliNormale(di);
  if (di !== FISSO.di) return;
  await archivio().set(spento(), "1");
  await archivio().delete(`tag/${FISSO.nome}`);
}
