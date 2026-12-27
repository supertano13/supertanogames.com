// Prova l'API delle immagini con un archivio locale e un server Identity simulato.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { BlobsServer } from "@netlify/blobs/server";
import { setEnvironmentContext } from "@netlify/blobs";
import api from "../netlify/functions/immagini.mts";
import { archivio, codice, elenco } from "../src/immagini.mts";

const S = "https://supertanogames.com", PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.from("dati")]), GIF = Buffer.from("GIF89a-dati");
let server, dir;
before(async () => {
  dir = await mkdtemp(join(tmpdir(), "blob-"));
  server = new BlobsServer({ directory: dir, token: "t" });
  const { port } = await server.start();
  setEnvironmentContext({ edgeURL: `http://localhost:${port}`, uncachedEdgeURL: `http://localhost:${port}`, token: "t", siteID: "s", deployID: "d" });
});
after(async () => { await server.stop(); await rm(dir, { recursive: true }); });
const come = (id, ...roles) => { globalThis.netlifyIdentityContext = id ? { user: { sub: id, email: "a@b.it", app_metadata: { roles }, user_metadata: {} } } : undefined; };
const chiama = (method, q, body, origin = S) => api(new Request(`${S}/api/immagini${q}`, { method, body, headers: { origin } }));

test("permessi e controlli", async () => {
  come(null); assert.equal((await chiama("POST", "?tipo=foto", PNG)).status, 401);
  come("u1");
  assert.equal((await chiama("POST", "?tipo=foto", PNG, "https://male.test")).status, 403);
  assert.equal((await chiama("POST", "?tipo=altro", PNG)).status, 400);
  assert.equal((await chiama("POST", "?tipo=banner", PNG)).status, 403);
  assert.equal((await chiama("POST", "?tipo=foto", GIF)).status, 403);
  assert.equal((await chiama("POST", "?tipo=foto", Buffer.concat([PNG, Buffer.from("acTL")]))).status, 403);
  assert.equal((await chiama("POST", "?tipo=foto", "<svg>")).status, 415);
  assert.equal((await chiama("POST", "?tipo=foto", Buffer.concat([PNG, Buffer.alloc(3 * 1024 * 1024)]))).status, 413);
});
test("caricare, vedere, sostituire e togliere", async () => {
  come("u1");
  const { foto, admin } = await (await chiama("POST", "?tipo=foto", PNG)).json();
  assert.equal(admin, false); assert.ok(!foto.url.includes("u1"));
  const r = await api(new Request(S + foto.url));
  assert.equal(r.headers.get("content-type"), "image/png"); assert.deepEqual(Buffer.from(await r.arrayBuffer()), PNG);
  await chiama("POST", "?tipo=foto", Buffer.from([0xff, 0xd8, 0xff, 1]));
  assert.equal((await api(new Request(S + foto.url))).status, 404);
  come("capo", "admin");
  const c = await (await chiama("POST", "?tipo=banner", GIF)).json(); assert.ok(c.admin && c.banner.gif && !c.foto);
  assert.equal((await elenco()).size, 2);
  come("u2"); assert.equal((await chiama("DELETE", `?tipo=foto&di=${codice("u1")}`)).status, 403);
  come("capo", "admin"); assert.equal((await chiama("DELETE", `?tipo=foto&di=${codice("u1")}`)).status, 200);
  assert.deepEqual([...(await elenco()).keys()], [codice("capo")]);
  assert.equal((await api(new Request(`${S}/immagini/foto/x.png`))).status, 404);
});
test("GIF fino a 10 MB, a pezzi e solo per gli admin", async () => {
  const P = 3 * 1024 * 1024, g = Buffer.alloc(10 * 1024 * 1024, 7); GIF.copy(g);
  const manda = (i, tipo = "foto", d = g, byte = g.length) => chiama("POST", `?tipo=${tipo}&pezzo=${i}&byte=${byte}`, d.subarray(i * P, (i + 1) * P));
  come("u1"); assert.equal((await manda(0)).status, 403);
  come("capo", "admin");
  assert.equal((await manda(0, "foto", g, g.length + 1)).status, 413);
  assert.equal((await manda(4)).status, 400);
  assert.equal((await manda(0, "foto", Buffer.concat([PNG, g]))).status, 415);
  assert.equal((await manda(3)).status, 409);
  for (let i = 0; i < 3; i++) assert.deepEqual(await (await manda(i)).json(), { ricevuto: i });
  const { foto } = await (await manda(3)).json(); assert.ok(foto.gif);
  const r = await api(new Request(S + foto.url)); assert.ok(Buffer.from(await r.arrayBuffer()).equals(g));
  assert.equal((await archivio().list({ prefix: "pezzi/" })).blobs.length, 0);
});
