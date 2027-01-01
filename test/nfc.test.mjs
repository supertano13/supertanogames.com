// Prova l'accesso con il tag NFC con un archivio locale e un server Identity simulato.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { BlobsServer } from "@netlify/blobs/server";
import { setEnvironmentContext } from "@netlify/blobs";
import api from "../netlify/functions/nfc.mts";
import elimina from "../netlify/functions/elimina-account.mts";
import { chiavePubblica, FISSO, haTag, nomeDi } from "../src/nfc.mts";
import { codice } from "../src/immagini.mts";
import { segretoDa } from "../client/nfc.js";

const S = "https://supertanogames.com", PASS = "password-giusta";
let server, dir, password = PASS, cookies;
const vero = globalThis.fetch;
before(async () => {
  dir = await mkdtemp(join(tmpdir(), "blob-"));
  server = new BlobsServer({ directory: dir, token: "t" });
  const { port } = await server.start();
  setEnvironmentContext({ edgeURL: `http://localhost:${port}`, uncachedEdgeURL: `http://localhost:${port}`, token: "t", siteID: "s", deployID: "d" });
  globalThis.fetch = async (u, o) => {
    const url = String(u?.url ?? u);
    if (!url.includes("/.netlify/identity")) return vero(u, o);
    if (url.endsWith("/token")) {
      const p = new URLSearchParams(o.body);
      return p.get("password") === password ? Response.json({ access_token: `jwt-${p.get("username")}`, refresh_token: "r" }) : Response.json({ error_description: "No" }, { status: 400 });
    }
    if (url.includes("/admin/users/")) return new Response(null, { status: 200 });
    return Response.json({ id: "u1", email: "a@b.it", app_metadata: {}, user_metadata: {} });
  };
});
after(async () => { globalThis.fetch = vero; await server.stop(); await rm(dir, { recursive: true }); });

function come(id) {
  cookies = new Map();
  globalThis.Netlify = { context: { url: S, cookies: { get: (n) => cookies.get(n), set: (c) => cookies.set(c.name, c.value), delete: (n) => cookies.delete(n) } } };
  globalThis.netlifyIdentityContext = { url: `${S}/.netlify/identity`, token: undefined, ...(id && { user: { sub: id, email: "a@b.it", app_metadata: {}, user_metadata: {} } }) };
}
const chiama = async (method, percorso = "", dati, origin = S) => {
  const r = await api(new Request(`${S}/api/nfc${percorso}`, { method, body: dati && JSON.stringify(dati), headers: { origin } }));
  return { status: r.status, ...(await r.json()) };
};
const crea = async () => { come("u1"); return segretoDa((await chiama("POST", "", { password: PASS })).link); };
const usa = (segreto) => { come(null); return chiama("POST", "/accedi", { segreto }); };

test("crea il tag solo per chi è entrato e conferma la password", async () => {
  come(null); assert.equal((await chiama("POST", "", { password: PASS })).status, 401); assert.equal((await chiama("GET")).status, 401);
  come("u1");
  assert.equal((await chiama("POST", "", { password: PASS }, "https://male.test")).status, 403);
  assert.equal((await chiama("POST", "", {})).status, 400);
  assert.equal((await chiama("POST", "", { password: "sbagliata" })).status, 401);
  assert.equal((await chiama("GET")).attivo, false);
  const r = await chiama("POST", "", { password: PASS });
  assert.match(r.link, /^https:\/\/supertanogames\.com\/accedi#nfc=[\w-]{43}$/);
  assert.ok(r.link.length < 130, "deve stare in un NTAG213");
  assert.equal((await chiama("GET")).attivo, true);
});
test("il tag fa entrare", async () => {
  const s = await crea();
  assert.equal((await usa(s)).status, 200); assert.equal(cookies.get("nf_jwt"), "jwt-a@b.it");
  come(null); assert.equal((await chiama("POST", "/accedi", { segreto: s }, "https://male.test")).status, 403); assert.equal(cookies.size, 0);
  assert.equal((await chiama("GET", "/accedi")).status, 405);
});
test("tag sconosciuti, vecchi o disattivati non fanno entrare", async () => {
  const primo = await crea(), secondo = await crea();
  for (const s of [primo, "a".repeat(43), "../utente/x", "", null, 5, { a: 1 }]) { assert.equal((await usa(s)).status, 404, String(s)); assert.equal(cookies.size, 0); }
  assert.equal((await usa(secondo)).status, 200);
  come("u1"); assert.equal((await chiama("DELETE")).attivo, false);
  assert.equal((await usa(secondo)).status, 404);
});
test("se la password cambia il tag smette di funzionare", async () => {
  const s = await crea(); password = "nuova";
  try { const r = await usa(s); assert.equal(r.status, 401); assert.match(r.errore, /cambiate/); assert.equal(cookies.size, 0); } finally { password = PASS; }
});
test("nell'archivio non ci sono password, email o segreto leggibili", async () => {
  const s = await crea();
  const file = (await readdir(dir, { recursive: true, withFileTypes: true })).filter((f) => f.isFile());
  assert.ok(file.length >= 2);
  for (const f of file) { const t = f.name + (await readFile(join(f.parentPath, f.name), "utf8")); for (const x of [PASS, "a@b.it", s]) assert.ok(!t.includes(x)); }
});
test("eliminare l'account toglie il tag", async () => {
  const s = await crea();
  globalThis.netlifyIdentityContext.token = "operatore";
  await elimina(new Request(`${S}/api/elimina-account`, { method: "POST", headers: { origin: S } })).catch(() => {});
  assert.equal(await haTag("u1"), false); assert.equal((await usa(s)).status, 404);
});
test("il segreto si legge solo dai link di accesso", () => {
  const s = "A-_".repeat(14) + "b";
  assert.equal(segretoDa(`${S}/accedi#nfc=${s}`), s);
  for (const l of [S, `${S}/accedi#nfc=corto`, `${S}/accedi#nfc=${s}x`, undefined]) assert.equal(segretoDa(l), null);
});

const FX = "F".repeat(43);
/** Un utente nuovo con il link fisso, al posto di quello vero. */
const conFisso = (id) => { Object.assign(FISSO, { di: codice(id), nome: nomeDi(FX), chiave: chiavePubblica(FX) }); };
test("il link fisso resta valido se cambia la password o si crea un altro tag", async () => {
  conFisso("u1"); come("u1");
  assert.equal((await usa(FX)).status, 404, "prima di entrare con la password non c'è niente da aprire");
  come("u1"); let g = await chiama("GET"); assert.equal(g.fisso, true); assert.equal(g.pronto, false);
  assert.equal((await chiama("PUT", "", { password: "sbagliata" })).status, 401);
  assert.equal((await chiama("PUT", "", { password: PASS }, "https://male.test")).status, 403);
  assert.equal((await chiama("PUT", "", { password: PASS })).fisso, true); assert.equal((await chiama("GET")).pronto, true);
  assert.equal((await usa(FX)).status, 200); assert.equal(cookies.get("nf_jwt"), "jwt-a@b.it");
  const a = await crea(), b = await crea();
  assert.equal((await usa(a)).status, 404); assert.equal((await usa(b)).status, 200); assert.equal((await usa(FX)).status, 200);
  password = "nuova";
  try {
    const r = await usa(FX); assert.equal(r.status, 401); assert.match(r.errore, /si aggiorna da solo/);
    come("u1"); await chiama("PUT", "", { password });
    assert.equal((await usa(FX)).status, 200); assert.equal((await usa(b)).status, 401);
  } finally { password = PASS; }
});
test("il link fisso vale solo per il suo utente", async () => {
  come("u2"); const g = await chiama("GET"); assert.equal(g.fisso, false); assert.equal(g.pronto, false);
  assert.equal((await chiama("PUT", "", { password: PASS })).fisso, false);
});
test("se si disattiva, il link fisso non torna da solo", async () => {
  come("u1"); await chiama("PUT", "", { password: PASS }); assert.equal((await usa(FX)).status, 200);
  come("u1"); await chiama("DELETE"); assert.equal((await usa(FX)).status, 404);
  come("u1"); assert.equal((await chiama("PUT", "", { password: PASS })).fisso, false); await crea(); assert.equal((await usa(FX)).status, 404);
});
test("nel codice pubblico non c'è il link fisso", async () => {
  const t = await readFile(new URL("../src/nfc.mts", import.meta.url), "utf8");
  const [, nome] = t.match(/nome: "([0-9a-f]{64})"/); assert.doesNotMatch(t, /#nfc=[\w-]{43}/); assert.equal(nome.length, 64);
});
