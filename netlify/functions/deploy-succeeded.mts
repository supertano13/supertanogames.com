import { SITE } from "../../src/config.mts";
import { sitemap } from "../../src/render.mts";

/** Chiave IndexNow: è pubblica per natura, il file static/<chiave>.txt prova che il sito è nostro. */
const KEY = "a6d22f45ff3618098c20bb2f1271d03d";

/** Netlify la chiama dopo ogni pubblicazione: avvisa Bing e gli altri motori di IndexNow. */
export const handler = async (event: { body: string | null }) => {
  const { payload } = JSON.parse(event.body || "{}");
  if (payload?.context !== "production") return { statusCode: 200, body: "saltato" };
  const urlList = [...sitemap().matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
  const r = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "content-type": "application/json; charset=utf-8" },
    body: JSON.stringify({ host: new URL(SITE).host, key: KEY, keyLocation: `${SITE}/${KEY}.txt`, urlList }),
    signal: AbortSignal.timeout(8000),
  });
  console.log(`IndexNow: ${urlList.length} indirizzi, risposta ${r.status}`, r.ok ? "" : (await r.text()).slice(0, 300));
  return { statusCode: 200, body: "ok" };
};
