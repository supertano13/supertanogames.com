// Regole del profilo, usate sia dal browser sia dal server.
export const AVATAR = ["😎", "🤘", "🦊", "🐼", "🐸", "👾", "🤖", "🚀", "🎧", "⚡", "🐲", "🍕"];
export const COLORI = ["#0066f5", "#d92332", "#ffc71f", "#08784a", "#7a3cff", "#10131f"];
/** Colori pronti per il tema della carta. L'utente può anche sceglierne uno suo. */
export const TEMI = ["#0066f5", "#00a6c8", "#08784a", "#ffc71f", "#ff7a1a", "#d92332", "#e83e9c", "#7a3cff"];
export const temaValido = (v) => (/^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : "");
export const GIOCHI = ["", "The Last Shift: Facility 09", "Diventa Huggy Wuggy", "Troll tower dei cloni", "Escape of Teddy", "Trova il detonatore", "Parkoure 2D"];

// Opzioni riservate agli admin. La prima voce è sempre quella predefinita.
export const FONT = { outfit: "Normale", fredoka: "Morbido", playfair: "Elegante", pixel: "Pixel", fumetto: "Fumetto", pennarello: "Pennarello" };
export const CORNICI = { nessuna: "Nessuna", neon: "Neon", arcobaleno: "Arcobaleno", fuoco: "Fuoco" };
export const EFFETTI_NOME = { nessuno: "Nessuno", arcobaleno: "Arcobaleno", bagliore: "Bagliore", glitch: "Glitch" };
export const EFFETTI_CARTA = { nessuno: "Nessuno", riflesso: "Riflesso", stelle: "Stelle", pulsazione: "Pulsazione" };
export const SFONDI = { chiaro: "Chiaro", notte: "Notte", tramonto: "Tramonto", oceano: "Oceano", lava: "Lava", foresta: "Foresta" };
/** In ordine di importanza: decide anche l'ordine nella pagina Profili. */
export const BADGE = { fondatore: "👑 Fondatore", staff: "🛡️ Staff", sviluppatore: "💻 Sviluppatore", grafico: "🎨 Grafico", musicista: "🎵 Musicista", tester: "🐞 Tester", streamer: "🎥 Streamer", vip: "💎 VIP" };
export const MAX_LINK = 4;

export const MB = 1024 * 1024;
export const MAX_IMMAGINE = 3 * MB, MAX_GIF = 10 * MB;
/** Netlify accetta circa 4,5 MB per richiesta: i file più grandi viaggiano a pezzi. */
export const PEZZO = 3 * MB;

const NICK = /^[\p{L}\p{N}][\p{L}\p{N}_. -]{1,18}[\p{L}\p{N}]$/u;
const RISERVATI = /supertano|admin|moderator|staff|tinteractive/i;

const SIMILI = { 0: "o", 1: "i", l: "i", 3: "e", 4: "a", 5: "s", 7: "t", 8: "b", а: "a", е: "e", о: "o", р: "p", с: "c", у: "y", х: "x", і: "i", ѕ: "s", к: "k", м: "m", т: "t", н: "h", в: "b", α: "a", ο: "o", ε: "e", ι: "i", τ: "t" };
/** Riduce un nickname all'essenziale: "S0me.Tímes" e "Sometimes" diventano uguali. */
export const essenza = (n) => String(n).normalize("NFKD").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "").replace(/./gu, (c) => SIMILI[c] ?? c);

export const nickValido = (n, admin = false) => NICK.test(n) && (admin || !RISERVATI.test(essenza(n)));
const uno = (lista, v) => (lista.includes(v) ? v : lista[0]);
const riga = (v, max) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, max);

/** Accetta solo indirizzi https senza credenziali. Restituisce "" se non va bene. */
export function linkValido(v) {
  try {
    const u = new URL(String(v).trim());
    return u.protocol === "https:" && !u.username && !u.password && u.href.length <= 120 ? u.href : "";
  } catch { return ""; }
}

function leggiExtra(e = {}) {
  e = e && typeof e === "object" ? e : {};
  const lista = (v) => (Array.isArray(v) ? v : []);
  return {
    font: uno(Object.keys(FONT), e.font), cornice: uno(Object.keys(CORNICI), e.cornice),
    nome: uno(Object.keys(EFFETTI_NOME), e.nome), carta: uno(Object.keys(EFFETTI_CARTA), e.carta), sfondo: uno(Object.keys(SFONDI), e.sfondo),
    badge: Object.keys(BADGE).filter((b) => lista(e.badge).includes(b)),
    link: lista(e.link).slice(0, MAX_LINK).map((l) => ({ testo: riga(l?.testo, 24), url: linkValido(l?.url) })).filter((l) => l.testo && l.url),
  };
}

/** Trasforma i dati salvati dall'utente in un profilo sicuro. Non include mai email, id o nome vero.
 *  Le immagini arrivano solo dal server, mai dai dati dell'utente. */
export function leggiProfilo(meta = {}, admin = false, immagini = {}) {
  const nick = String(meta.nickname ?? "").trim();
  const { foto, banner } = immagini;
  return {
    nickname: nickValido(nick, admin) ? nick : "",
    bio: riga(meta.bio, 140),
    avatar: uno(AVATAR, meta.avatar), colore: uno(COLORI, meta.colore), gioco: uno(GIOCHI, meta.gioco), tema: temaValido(meta.tema),
    pubblico: meta.pubblico === true,
    foto: foto && (admin || !foto.gif) ? foto.url : "",
    banner: admin && banner ? banner.url : "",
    extra: admin ? leggiExtra(meta.extra) : null,
  };
}
