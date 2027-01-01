import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import site from "../netlify/functions/site.mts";
import profiliFn from "../netlify/functions/profili.mts";
import elimina from "../netlify/functions/elimina-account.mts";
import { pubblici, tutelati } from "../src/data.mts";
import { profili } from "../src/render.mts";
import { leggiProfilo, linkValido, nickValido } from "../src/profilo.mjs";
import { codice, formato } from "../src/immagini.mts";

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
test("barra finale: un solo indirizzo per pagina", async () => {
  const { r } = await get("/giochi/");
  assert.equal(r.status, 301); assert.equal(r.headers.get("location"), "/giochi");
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
    u("Volpe", { bio: "<img onerror=x>", avatar: "<b>", colore: "red;x" }), u("Privato", { pubblico: false }), u("Vero", { pubblico: "true" }),
    u("Nascosto", {}, { roles: ["nascosto"] }), u("NonConf", {}, { confirmedAt: undefined }), u("Super_Tano13"), u("supertano13", {}, { roles: ["admin"] }), u("Baro", { punti: { corri: 1e9 } }), u("<script>"),
  ]);
  assert.deepEqual(l.map((p) => p.nickname), ["supertano13", "Volpe", "Baro"]);
  assert.ok(!("punti" in l[2]));
  const h = profili(l);
  for (const s of ["id-segreto", "a@b.it", "Mario", "<img onerror", "red;x"]) assert.ok(!h.includes(s), s);
});
test("opzioni admin: ignorate per gli altri, ripulite per gli admin", () => {
  const extra = { font: "pixel", cornice: '"><script>', badge: ["staff", "falso"], link: [{ testo: "<b>Sito", url: "https://a.it/?x=\"" }, { testo: "No", url: "javascript:alert(1)" }] };
  const media = { foto: { url: "/immagini/foto/x.gif", gif: true }, banner: { url: "/immagini/banner/x.png", gif: false } };
  const no = leggiProfilo({ nickname: "Volpe", extra, foto: "https://male.test/x" }, false, media);
  assert.deepEqual([no.extra, no.foto, no.banner], [null, "", ""]);
  const si = leggiProfilo({ nickname: "supertano13", extra }, true, media);
  assert.equal(si.extra.font, "pixel"); assert.equal(si.extra.cornice, "nessuna"); assert.deepEqual(si.extra.badge, ["staff"]); assert.equal(si.extra.link.length, 1);
  for (const x of [null, 5, "x", { badge: 1, link: [null] }]) assert.ok(leggiProfilo({ extra: x }, true).extra);
  const h = profili(pubblici([{ id: "u1", confirmedAt: "x", roles: ["admin"], userMetadata: { nickname: "supertano13", pubblico: true, extra } }], new Map([[codice("u1"), media]])));
  assert.match(h, /foto\/x\.gif/); assert.match(h, /🛡️ Staff/); assert.ok(!h.includes("<b>Sito") && !h.includes("javascript:"));
  for (const u of ["http://a.it", "data:text/html,x", "https://a:b@c.it", "x"]) assert.equal(linkValido(u), "");
});
test("formato riconosciuto dal contenuto", () => {
  assert.equal(formato(Buffer.from("GIF89a")), "gif"); assert.equal(formato(Buffer.from([0xff, 0xd8, 0xff, 0xe0])), "jpg");
  assert.equal(formato(Buffer.from("<svg onload=x>")), null); assert.equal(formato(new Uint8Array()), null);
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
test("gioca: solo i giochi del vecchio sito, senza servizi esterni", async () => {
  const { readFile } = await import("node:fs/promises");
  const { PAGES } = await import("../src/pages.mjs");
  const h = PAGES.find((p) => p.path === "/gioca").main;
  const file = [...h.matchAll(/data-gioco="([^"?]+)/g)].map((m) => m[1]);
  assert.deepEqual([...new Set(file)], ["/giochi-web/space-dodge.html", "/giochi-web/pacman.html", "/giochi-web/t-rex.html"]);
  for (const f of new Set(file)) assert.doesNotMatch(await readFile(`static${f}`, "utf8"), /src="(https?:)?\/\/|facebook|twitter|jquery/i);
});

test("profili in ordine di importanza, poi di iscrizione", () => {
  const u = (id, nickname, giorno, badge) => ({ id, confirmedAt: "x", createdAt: giorno && `2026-12-${String(giorno).padStart(2, "0")}T10:00:00Z`, roles: badge ? ["admin"] : [], userMetadata: { nickname, pubblico: true, extra: { badge: badge ?? ["fondatore"] } } });
  const l = pubblici([u("1", "Senza data"), u("2", "Nuovo", 20), u("3", "Vecchio", 10), u("4", "Admin", 1, []), u("5", "Vip", 1, ["vip"]), u("6", "Staff due", 9, ["staff"]), u("7", "Staff uno", 5, ["staff", "vip"]), u("8", "Capo", 27, ["staff", "fondatore"])]);
  assert.deepEqual(l.map((p) => p.nickname), ["Capo", "Staff uno", "Staff due", "Vip", "Admin", "Vecchio", "Nuovo", "Senza data"]);
});

test("i nickname degli admin sono tutelati, imitazioni comprese", () => {
  const u = (id, nickname, roles = [], pubblico = true) => ({ id, confirmedAt: "x", roles, userMetadata: { nickname, pubblico } });
  const l = pubblici([u("1", "Sometimes", ["admin"]), u("2", "sometimes"), u("3", "S0me_Tímes"), u("4", "Riservato", ["admin"], false), u("5", "R1servato"), u("6", "Volpe"), u("7", "volpe")]);
  assert.deepEqual(l.map((p) => p.nickname), ["Sometimes", "Volpe", "volpe"]);
  assert.equal(tutelati([u("1", "Volpe"), u("2", "", ["admin"])]).size, 0);
  for (const n of ["Supertan0", "Adm1n", "Súper Tano", "$taff", "Supertano¹³"]) assert.ok(!nickValido(n), n);
  for (const n of ["Luca", "Giulia 2010", "Volpe_13", "Лена"]) assert.ok(nickValido(n), n);
});

test("colore tema: per tutti, solo colori validi", () => {
  const una = (tema) => pubblici([{ id: "1", confirmedAt: "x", userMetadata: { nickname: "Volpe", pubblico: true, tema } }]);
  assert.match(profili(una("#FFC71F")), /class="carta profilo tema" style="--tema:#ffc71f;--su:#000"/);
  assert.match(profili(una("#7a3cff")), /--su:#fff/);
  for (const t of [undefined, "", "red", "#fff", '#ffffff;x:"', ["#ffffff", 1], {}]) assert.equal(una(t)[0].tema, "");
});
