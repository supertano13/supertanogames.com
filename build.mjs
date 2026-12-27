// Crea la cartella dist: file statici, pagine fisse e script del browser.
import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { build } from "esbuild";
import { intro, layout } from "./src/layout.mjs";
import { PAGES } from "./src/pages.mjs";

await rm("dist", { recursive: true, force: true });
await cp("static", "dist", { recursive: true });
for (const p of PAGES) {
  const main = p.main ?? (await readFile(`pages/${p.file}.html`, "utf8"));
  await writeFile(`dist/${p.path === "/" ? "index" : p.path.slice(1)}.html`, layout({ ...p, main }));
}
await writeFile("dist/404.html", layout({ title: "Pagina non trovata", description: "Pagina non trovata", path: "/404", noindex: true,
  main: `<main id="main">${intro("Pagina non trovata", "Il link è sbagliato o la pagina non c'è più.")}<div class="wrap corpo"><a class="btn black" href="/">Torna alla home</a></div></main>` }));
await mkdir("dist/js", { recursive: true });
await build({ entryPoints: ["client/accedi.js", "client/account.js", "client/gioca.js", "client/profili.js"], outdir: "dist/js", bundle: true, splitting: true, format: "esm", minify: true, target: "es2022", platform: "browser" });
console.log(`${PAGES.length} pagine create`);
