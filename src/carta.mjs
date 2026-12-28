import { esc } from "./layout.mjs";
import { BADGE } from "./profilo.mjs";

export const volto = (p, piccolo = false) => {
  const c = `volto${piccolo ? " mini" : ""}${!piccolo && p.extra ? ` cornice-${p.extra.cornice}` : ""}`;
  return p.foto ? `<span class="${c}"><img src="${esc(p.foto)}" alt=""></span>` : `<span class="${c}" style="--c:${p.colore}" aria-hidden="true">${p.avatar}</span>`;
};

/** Contenuto della carta di un profilo: lo stesso nella pagina pubblica e nell'anteprima. */
export function carta(p) {
  const e = p.extra;
  return `${p.banner ? `<img class="banner" src="${esc(p.banner)}" alt="">` : ""}${volto(p)}
<h3 class="${e ? `font-${e.font} nome-${e.nome}` : ""}" data-nome="${esc(p.nickname)}">${esc(p.nickname)}</h3>
${e?.badge.length ? `<ul class="badge" aria-label="Badge">${e.badge.map((b) => `<li>${BADGE[b]}</li>`).join("")}</ul>` : ""}
${p.bio ? `<p>${esc(p.bio)}</p>` : ""}${p.gioco ? `<p>Gioco preferito: ${esc(p.gioco)}</p>` : ""}
${e?.link.length ? `<p class="collegamenti">${e.link.map((l) => `<a href="${esc(l.url)}" rel="noopener nofollow ugc" target="_blank">${esc(l.testo)}</a>`).join("")}</p>` : ""}`;
}
/** Testo nero o bianco, quello che si legge meglio sul colore scelto. */
function testoSu(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.179 ? "#000" : "#fff";
}
export const stileCarta = (p) => (p.tema ? `--tema:${p.tema};--su:${testoSu(p.tema)}` : "");
export const classeCarta = (p) => `carta profilo${p.tema ? " tema" : ""}${p.extra ? ` sfondo-${p.extra.sfondo} effetto-${p.extra.carta}` : ""}`;
