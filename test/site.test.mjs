import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import site from "../netlify/functions/site.mts";
import profiliFn from "../netlify/functions/profili.mts";
import elimina from "../netlify/functions/elimina-account.mts";
import { pubblici } from "../src/data.mts";
import { profili } from "../src/render.mts";
import { nickValido } from "../src/profilo.mjs";

const W = "https://supertano013.wixsite.com/supertano13", EV = `${W}/event-details/500-visite`;
const game = (id, name, v = 10) => ({ id, name, description: "Una <b>torre</b>", rootPlace: { id: id * 10 }, updated: "2026-12-25T14:00:27Z", placeVisits: v });
let rotte;
beforeEach(() => {
  rotte = {
    [`${W}/event-pages-sitemap.xml`]: `<urlset xmlns:image="x"><url><loc>${EV}</loc><image:image><image:loc>https://a/b.png</image:loc></image:image></url></urlset>`,
    [EV]: `<head><meta property="og:title" content="500 visite | Supertano"><meta property="og:description" content="Giocate &amp; <script>"><meta property="og:image" content="https://static.wixstatic.com/a.png"></head>`,
  };
  globalThis.fetch = async (u) => {
    u = String(u);
    if (u.includes("/gamesV2")) return Response.json({ data: [game(1, "Troll [tower]", 400)] });
    if (u.includes("/users/")) return Response.json({ data: [game(2, "Gioco senza titolo"), game(3, "airplane")] });
    if (u.includes("/v1/games?")) return Response.json({ data: [{ id: 1, name: "Troll [tower]", playing: 1, visits: 1418, updated: "2026-12-26T00:00:00Z" }] });
    if (u.includes("thumbnails")) return Response.json({ data: [{ targetId: 1, state: "Completed", imageUrl: "https://tr.rbxcdn.com/x.png" }] });
    return u in rotte ? new Response(rotte[u]) : new Response("", { status: 404 });
  };
});
const get = async (p) => { const r = await site(new Request("https://supertanogames.com" + p)); return { r, t: await r.text() }; };

test("giochi: dati dal vivo, testo sicuro e JSON-LD valido", async () => {
  const { r, t } = await get("/giochi");
  assert.equal(r.status, 200);
  assert.match(t, /1 giocatore online/); assert.match(t, /1418 visite|1\.418 visite/); assert.match(t, /tr\.rbxcdn\.com/); assert.match(t, /airplane/);
  assert.ok(!t.includes("<b>torre") && !t.includes("senza titolo"));
  assert.equal(JSON.parse(t.match(/ld\+json">(.*?)<\/script>/)[1])["@graph"][1].name, "Troll [tower]");
});
test("eventi letti da Wix; nessun evento non è un errore", async () => {
  const { t } = await get("/eventi");
  assert.match(t, /<h3>500 visite<\/h3>/); assert.match(t, /Giocate &amp; &lt;script&gt;/);
  rotte = {}; assert.match((await get("/eventi")).t, /Nessun evento in programma/);
});
test("versioni per le AI", async () => {
  const l = await get("/llms.txt");
  assert.match(l.r.headers.get("content-type"), /text\/markdown/);
  for (const p of ["/giochi", "/contattaci", "/gioca", "/accedi"]) assert.match(l.t, new RegExp(`supertanogames.com${p}\\)`));
  assert.ok(!l.t.includes("/account)"));
  assert.equal(JSON.parse((await get("/info.json")).t).events[0].title, "500 visite");
  assert.match((await get("/sitemap.xml")).t, /<loc>https:\/\/supertanogames.com\/live<\/loc>/);
});
test("fonti giù: pagine visibili e cache breve", async () => {
  globalThis.fetch = async () => { throw new Error("giù"); };
  for (const p of ["/giochi", "/eventi", "/info", "/llms.txt"]) {
    const { r, t } = await get(p);
    assert.equal(r.status, 200); assert.match(t, /non disponibile/); assert.equal(r.headers.get("netlify-cdn-cache-control"), "public, s-maxage=20");
  }
});
test("profili: solo pubblici, confermati, non nascosti, senza dati personali", () => {
  const u = (nickname, x = {}, y = {}) => ({ id: "id-segreto", email: "a@b.it", name: "Mario Rossi", confirmedAt: "x", userMetadata: { nickname, pubblico: true, full_name: "Mario Rossi", ...x }, ...y });
  const l = pubblici([
    u("Volpe", { bio: "<img onerror=x>", avatar: "<b>", colore: "red;x", punti: { corri: 120, memory: 9 } }), u("Privato", { pubblico: false }), u("Vero", { pubblico: "true" }),
    u("Nascosto", {}, { roles: ["nascosto"] }), u("NonConf", {}, { confirmedAt: undefined }), u("Super_Tano13"), u("supertano13", {}, { roles: ["admin"] }), u("Baro", { punti: { corri: 1e9, memory: -1 } }), u("<script>"),
  ]);
  assert.deepEqual(l.map((p) => p.nickname), ["Volpe", "supertano13", "Baro"]);
  assert.deepEqual(l[2].punti, { corri: 0, memory: 0 });
  const h = profili(l);
  for (const s of ["id-segreto", "a@b.it", "Mario", "<img onerror", "red;x"]) assert.ok(!h.includes(s), s);
  assert.match(h, /120 punti/);
});
test("nickname", () => {
  for (const n of ["Tano", "Niccolò 07", "a_b"]) assert.ok(nickValido(n), n);
  for (const n of ["ab", " abc", "x".repeat(21), "Admin1", "s.u.p.e.r.tano", "a<b"]) assert.ok(!nickValido(n), n);
});
test("senza Identity: profili visibile, eliminazione rifiutata", async () => {
  const r = await profiliFn(); assert.equal(r.status, 200); assert.match(await r.text(), /non sono disponibili/);
  const e = await elimina(new Request("https://supertanogames.com/api/elimina-account", { method: "POST", headers: { origin: "https://male.test" } }));
  assert.equal(e.status, 403);
});
test("nessun link interno rotto", () => {
  const vive = ["/giochi", "/eventi", "/profili", "/info", "/llms.txt"];
  for (const f of readdirSync("dist").filter((x) => x.endsWith(".html"))) {
    for (const [, u] of readFileSync(`dist/${f}`, "utf8").matchAll(/(?:href|src)="(\/[^"#?]*)/g))
      assert.ok(u === "/" || vive.includes(u) || existsSync(`dist${u}`) || existsSync(`dist${u}.html`), `${f}: ${u}`);
  }
});
