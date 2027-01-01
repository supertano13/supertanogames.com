/** Web NFC c'è solo su Chrome per Android. Sugli altri telefoni il tag apre da solo il link. */
export const leggeNfc = "NDEFReader" in globalThis;
export const segretoDa = (link) => String(link).match(/#nfc=([\w-]{43})$/)?.[1] ?? null;

export async function chiamaNfc(metodo, percorso = "", dati) {
  const r = await fetch(`/api/nfc${percorso}`, { method: metodo, ...(dati && { body: JSON.stringify(dati), headers: { "content-type": "application/json" } }) }).catch(() => null);
  const esito = await r?.json().catch(() => null);
  if (!r?.ok) throw new Error(esito?.errore || (r?.status === 429 ? "Troppi tentativi. Aspetta un minuto." : "Connessione non riuscita. Riprova."));
  return esito;
}

export const spiegaNfc = (e) => ({
  NotAllowedError: "Il browser non ha il permesso di usare l'NFC. Consentilo e riprova.",
  NotSupportedError: "Questo telefono non ha l'NFC.",
  NotReadableError: "L'NFC è spento. Attivalo dalle impostazioni del telefono e riprova.",
  NetworkError: "Il tag si è spostato o non è scrivibile. Riprova tenendolo fermo.",
}[e.name] ?? "Non riesco a usare il tag. Riprova.");

/** Dopo un accesso con la password: chi ha un link fisso lo tiene aggiornato. Se non riesce, si riprova al prossimo accesso. */
export async function aggiornaFisso(password) {
  try { if ((await chiamaNfc("GET")).fisso) await chiamaNfc("PUT", "", { password }); } catch (e) { console.warn(e); }
}

let ascolto;
/** Aspetta i tag e passa il segreto di ognuno, o null se non è un tag di accesso. */
export async function leggiTag(quando) {
  ascolto?.abort(); ascolto = new AbortController();
  const lettore = new NDEFReader();
  lettore.onreading = ({ message }) => quando([...message.records].filter((r) => r.recordType === "url").map((r) => segretoDa(new TextDecoder().decode(r.data))).find(Boolean) ?? null);
  lettore.onreadingerror = () => quando(null);
  await lettore.scan({ signal: ascolto.signal });
}
export const smetti = () => ascolto?.abort();
export const scriviTag = (link) => new NDEFReader().write({ records: [{ recordType: "url", data: link }] });
