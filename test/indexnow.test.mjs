import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { handler } from "../netlify/functions/deploy-succeeded.mts";

const chiama = async (context) => {
  const inviati = [], vero = globalThis.fetch;
  globalThis.fetch = async (u, o) => { inviati.push([u, JSON.parse(o.body)]); return new Response("", { status: 200 }); };
  try { await handler({ body: JSON.stringify({ payload: { context } }) }); } finally { globalThis.fetch = vero; }
  return inviati;
};

test("IndexNow riceve solo pagine pubbliche e la chiave coincide con il file", async () => {
  const [[url, b]] = await chiama("production");
  assert.equal(url, "https://api.indexnow.org/indexnow");
  assert.equal(await readFile(new URL(`../static/${b.key}.txt`, import.meta.url), "utf8"), b.key);
  assert.ok(b.urlList.includes("https://supertanogames.com/giochi"));
  assert.ok(b.urlList.every((u) => u.startsWith("https://supertanogames.com/") && !/reedem|account|\/api\//.test(u)));
});

test("IndexNow non parte per le anteprime", async () => assert.equal((await chiama("deploy-preview")).length, 0));
