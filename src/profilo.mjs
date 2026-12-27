// Regole del profilo, usate sia dal browser sia dal server.
export const AVATAR = ["😎", "🤘", "🦊", "🐼", "🐸", "👾", "🤖", "🚀", "🎧", "⚡", "🐲", "🍕"];
export const COLORI = ["#0066f5", "#d92332", "#ffc71f", "#08784a", "#7a3cff", "#10131f"];
export const GIOCHI = ["", "The Last Shift: Facility 09", "Diventa Huggy Wuggy", "Troll tower dei cloni", "Escape of Teddy", "Trova il detonatore", "Parkoure 2D"];
const NICK = /^[\p{L}\p{N}][\p{L}\p{N}_. -]{1,18}[\p{L}\p{N}]$/u;
const RISERVATI = /supertano|admin|moderator|staff|tinteractive/i;

export const nickValido = (n, admin = false) => NICK.test(n) && (admin || !RISERVATI.test(n.replace(/[_. -]/g, "")));
const intero = (v, max) => (Number.isInteger(v) && v > 0 && v <= max ? v : 0);
const uno = (lista, v) => (lista.includes(v) ? v : lista[0]);

/** Trasforma i dati salvati dall'utente in un profilo sicuro. Non include mai email, id o nome vero. */
export function leggiProfilo(meta = {}, admin = false) {
  const nick = String(meta.nickname ?? "").trim();
  return {
    nickname: nickValido(nick, admin) ? nick : "",
    bio: String(meta.bio ?? "").replace(/\s+/g, " ").trim().slice(0, 140),
    avatar: uno(AVATAR, meta.avatar), colore: uno(COLORI, meta.colore), gioco: uno(GIOCHI, meta.gioco),
    pubblico: meta.pubblico === true,
    punti: { corri: intero(meta.punti?.corri, 99999), memory: meta.punti?.memory >= 6 ? intero(meta.punti.memory, 999) : 0 },
  };
}
