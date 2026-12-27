import { createHash } from "node:crypto";
import { getStore } from "@netlify/blobs";
import { MAX_GIF, PEZZO } from "./profilo.mjs";

export const TIPI = ["foto", "banner"] as const;
export type Tipo = (typeof TIPI)[number];
export type Immagini = Partial<Record<Tipo, { url: string; gif: boolean }>>;
export const MIME: Record<string, string> = { png: "image/png", jpg: "image/jpeg", gif: "image/gif" };

export const archivio = () => getStore({ name: "immagini", consistency: "strong" });
/** Codice pubblico di un utente: non permette di risalire al suo id. */
export const codice = (id: string) => createHash("sha256").update(id).digest("hex").slice(0, 32);

/** Riconosce il formato dal contenuto, non dal nome del file. */
export function formato(b: Uint8Array): "png" | "jpg" | "gif" | null {
  const inizia = (...x: number[]) => x.every((v, i) => b[i] === v);
  if (inizia(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return "png";
  if (inizia(0xff, 0xd8, 0xff)) return "jpg";
  if (inizia(0x47, 0x49, 0x46, 0x38) && (b[4] === 0x37 || b[4] === 0x39) && b[5] === 0x61) return "gif";
  return null;
}

/** Immagini per codice utente. Con un codice legge solo le sue. */
export async function elenco(di = ""): Promise<Map<string, Immagini>> {
  const mappa = new Map<string, Immagini>(), a = archivio();
  await Promise.all(TIPI.map(async (tipo) => {
    for (const { key, etag } of (await a.list({ prefix: `${tipo}/${di}` })).blobs) {
      const m = key.match(/^\w+\/([0-9a-f]{32})\.(png|jpg|gif)$/);
      if (!m) continue;
      const v = createHash("sha256").update(etag).digest("hex").slice(0, 10);
      mappa.set(m[1], { ...mappa.get(m[1]), [tipo]: { url: `/immagini/${key}?v=${v}`, gif: m[2] === "gif" } });
    }
  }));
  return mappa;
}

const chiavePezzo = (di: string, tipo: Tipo, i: number) => `pezzi/${di}/${tipo}.${i}`;
export const salvaPezzo = (di: string, tipo: Tipo, i: number, dati: ArrayBuffer) => archivio().set(chiavePezzo(di, tipo, i), dati);
export async function unisciPezzi(di: string, tipo: Tipo, quanti: number): Promise<ArrayBuffer | null> {
  const pezzi = await Promise.all(Array.from({ length: quanti }, (_, i) => archivio().get(chiavePezzo(di, tipo, i), { type: "arrayBuffer" })));
  return pezzi.includes(null as never) ? null : new Blob(pezzi).arrayBuffer();
}
export const togliPezzi = (di: string, tipo: Tipo) =>
  Promise.all(Array.from({ length: Math.ceil(MAX_GIF / PEZZO) }, (_, i) => archivio().delete(chiavePezzo(di, tipo, i))));

export async function togli(di: string, tipi: readonly Tipo[] = TIPI, tranne = "") {
  const a = archivio();
  await Promise.all(tipi.map((t) => togliPezzi(di, t)));
  await Promise.all(tipi.flatMap((t) => Object.keys(MIME).filter((e) => e !== tranne).map((e) => a.delete(`${t}/${di}.${e}`))));
}
