import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import site from "../netlify/functions/site.mts";

const W = "https://supertano013.wixsite.com/supertano13";
const wixPage = (b) => `<html><header id="SITE_HEADER"><p>MENU</p></header><main id="PAGES_CONTAINER">${b}</main><p>+123-456-789</p></html>`;
const game = (id, name, v = 10) => ({ id, name, description: "Una <b>torre</b>", rootPlace: { id: id * 10 }, updated: "2026-12-25T14:00:27Z", placeVisits: v });
let routes;
beforeEach(() => {
  routes = {
    [`${W}/pages-sitemap.xml`]: `<urlset>${["home", "contattaci", "blank/timer-attuali", "prova", "anni-d-oro", "pagina-nuova", "lavora-con-noi-vecchio"].map((s) => `<url><loc>${W}/${s}</loc><lastmod>2026-12-26</lastmod></url>`).join("")}<url><loc>${W}</loc></url></urlset>`,
    [`${W}/event-pages-sitemap.xml`]: `<urlset><url><loc>${W}/event-details/500-visite</loc><lastmod>2026-05-22</lastmod></url></urlset>`,
    [`${W}/contattaci`]: wixPage(`<h1>SU DI NOI</h1><button><p>Mario Rossi</p></button><h2><a href="https://example.com/a">Vai &amp; gioca</a></h2>`),
    [`${W}/home`]: wixPage("<h1>Benvenuto</h1>"),
    [`${W}/pagina-nuova`]: wixPage("<p>Inserisci la password qui sotto.</p>"),
    [`${W}/event-details/500-visite`]: wixPage("<p>500 visite</p>"),
  };
  globalThis.fetch = async (u) => {
    u = String(u);
    if (u.includes("/gamesV2")) return routes.roblox ?? Response.json({ data: [game(1, "Troll [tower]", 400)] });
    if (u.includes("/users/")) return Response.json({ data: [game(2, "Gioco senza titolo"), game(3, "airplane")] });
    if (u.includes("/v1/games")) return Response.json({ data: [{ id: 1, name: "Troll [tower]", playing: 7, visits: 418, updated: "2026-12-26T00:00:00Z" }] });
    return u in routes ? new Response(routes[u]) : new Response("", { status: 404 });
  };
});
const get = async (p) => { const r = await site(new Request("https://supertanogames.com" + p)); return { r, t: await r.text() }; };

test("home: iframe originale più contenuto e JSON-LD validi", async () => {
  const { r, t } = await get("/");
  assert.equal(r.status, 200);
  assert.match(t, /<iframe src="https:\/\/supertano013\.wixsite\.com\/supertano13\/"/);
  assert.match(t, /7 giocatori online ora, 418 visite/);
  assert.ok(!t.includes("<b>torre"));
  const ld = JSON.parse(t.match(/ld\+json">(.*?)<\/script>/)[1]);
  assert.equal(ld["@graph"][2].name, "Troll [tower]");
});
test("llms.txt: solo pagine pubbliche", async () => {
  const { r, t } = await get("/llms.txt");
  assert.match(r.headers.get("content-type"), /text\/markdown/);
  assert.match(t, /pagine\/contattaci/); assert.match(t, /pagine\/pagina-nuova/); assert.match(t, /Evento: 500 visite/);
  for (const s of ["blank", "prova", "anni-d-oro", "lavora-con-noi", "senza titolo"]) assert.ok(!t.includes(s), s);
});
test("pagine: testo, niente nomi dei membri né dati finti", async () => {
  const { r, t } = await get("/pagine/contattaci");
  assert.equal(r.status, 200);
  assert.match(t, /SU DI NOI/); assert.match(t, /Vai &amp; gioca/);
  for (const s of ["Mario Rossi", "MENU", "+123"]) assert.ok(!t.includes(s), s);
});
test("pagine private o inesistenti: 404", async () => {
  for (const s of ["blank", "anni-d-oro", "pagina-nuova", "nope", "a..b", "http://evil.test"]) assert.equal((await get("/pagine/" + s)).r.status, 404, s);
});
test("sitemap, json e testo completo", async () => {
  const s = (await get("/sitemap.xml")).t;
  assert.match(s, /pagine\/event-details\/500-visite/); assert.ok(!s.includes("wixsite"));
  const j = JSON.parse((await get("/info.json")).t);
  assert.equal(j.games[0].playing, 7); assert.ok(Date.parse(j.generatedAt));
  assert.match((await get("/llms-full.txt")).t, /Benvenuto/);
});
test("fonti giù: il sito resta visibile e la cache è breve", async () => {
  globalThis.fetch = async () => { throw new Error("giù"); };
  const { r, t } = await get("/");
  assert.equal(r.status, 200); assert.match(t, /<iframe/); assert.match(t, /Dato non disponibile/);
  assert.equal(r.headers.get("netlify-cdn-cache-control"), "public, s-maxage=20");
  assert.equal((await get("/sitemap.xml")).r.status, 503);
  assert.equal((await get("/pagine/contattaci")).r.status, 503);
});
