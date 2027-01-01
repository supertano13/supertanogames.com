import { acceptInvite, getSettings, getUser, handleAuthCallback, login, oauthLogin, requestPasswordRecovery, signup, updateUser } from "@netlify/identity";
import { nickValido } from "../src/profilo.mjs";
import { AVVISO, libero } from "./nickname.js";
import { aggiornaFisso, chiamaNfc, leggeNfc, leggiTag, segretoDa, smetti, spiegaNfc } from "./nfc.js";

const q = (id) => document.getElementById(id);
const TESTI = { accedi: "Accedi", registrati: "Crea il profilo", dimenticata: "Invia il link", nuova: "Salva la password" };
let modo = "accedi", invito = null;

const stato = (t, errore = false) => { q("stato").textContent = t; q("stato").classList.toggle("no", errore); };
function cambia(m) {
  modo = m; stato("");
  document.querySelectorAll("[data-solo]").forEach((e) => {
    const si = e.dataset.solo.split(" ").includes(m);
    e.hidden = !si; e.querySelector("input").required = si;
  });
  document.querySelectorAll("[data-modo]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.modo === m));
  q("linguette").hidden = m === "nuova"; q("persa").hidden = q("tag").hidden = m !== "accedi";
  q("pass").autocomplete = m === "accedi" ? "current-password" : "new-password";
  q("vai").textContent = TESTI[m];
}
function entra() { try { localStorage.setItem("connesso", "1"); } catch {} location.href = "/account"; }

function spiega(err) {
  const e = { status: err.status ?? err.cause?.status };
  if (e.status === 429) return "Troppi tentativi. Aspetta 15 minuti e controlla anche la posta indesiderata.";
  if (modo === "accedi" && [400, 401].includes(e.status)) return "Email o password non corretta, oppure email ancora da confermare.";
  if (modo === "registrati" && [400, 422].includes(e.status)) return "Registrazione non riuscita. Forse questa email ha già un account.";
  if (e.status === 403) return "Le registrazioni sono chiuse in questo momento.";
  return "Qualcosa non ha funzionato. Riprova tra poco.";
}

document.querySelectorAll("[data-modo]").forEach((b) => b.addEventListener("click", () => cambia(b.dataset.modo)));
q("persa").addEventListener("click", () => cambia("dimenticata"));
q("google").addEventListener("click", () => {
  if (modo === "registrati" && !q("eta").checked) return stato("Prima conferma l'età e l'informativa.", true);
  oauthLogin("google");
});
q("modulo").addEventListener("submit", async (e) => {
  e.preventDefault();
  const mail = q("mail").value.trim(), pass = q("pass").value, nick = q("nick").value.trim();
  if (modo === "registrati" && !nickValido(nick)) return stato("Questo nickname non va bene: usa da 3 a 20 lettere o numeri. I nomi dello staff sono riservati.", true);
  q("vai").disabled = true; stato("Un momento…");
  try {
    if (modo === "accedi") { await login(mail, pass); await aggiornaFisso(pass); return entra(); }
    if (modo === "registrati") {
      if (!(await libero(nick))) return stato(AVVISO, true);
      const u = await signup(mail, pass, { nickname: nick });
      if (u.confirmedAt) return entra();
      cambia("accedi"); stato("Ti abbiamo mandato un'email: apri il link per confermare l'account.");
    } else if (modo === "dimenticata") {
      await requestPasswordRecovery(mail);
      stato("Se l'account esiste, riceverai un'email con il link.");
    } else {
      if (invito) await acceptInvite(invito, pass); else { await updateUser({ password: pass }); await aggiornaFisso(pass); }
      return entra();
    }
  } catch (err) { console.warn(err); stato(spiega(err), true); } finally { q("vai").disabled = false; }
});

/** Il segreto sparisce subito dalla barra degli indirizzi. */
function segretoAperto() {
  const s = segretoDa(location.href);
  if (s) history.replaceState(null, "", location.pathname);
  return s;
}
async function conTag(segreto) {
  smetti(); q("tag").disabled = true; stato("Tag riconosciuto, un momento…");
  try { await chiamaNfc("POST", "/accedi", { segreto }); entra(); }
  catch (err) { stato(err.message, true); } finally { q("tag").disabled = false; }
}
q("tag").addEventListener("click", async () => {
  if (!leggeNfc) return stato("Avvicina il tag al retro di un telefono con NFC, con lo schermo acceso: il sito si apre e ti fa entrare.");
  try {
    await leggiTag((segreto) => (segreto ? conTag(segreto) : stato("Questo non è un tag di accesso. Puoi crearlo dal tuo profilo.", true)));
    stato("Avvicina il tag al retro del telefono.");
  } catch (err) { console.warn(err); stato(spiegaNfc(err), true); }
});
addEventListener("hashchange", () => { const s = segretoAperto(); if (s) conTag(s); });

cambia("accedi");
const daTag = segretoAperto();
try {
  const impostazioni = await getSettings();
  q("google").hidden = !impostazioni.providers.google;
  if (impostazioni.disableSignup) document.querySelector("[data-modo=registrati]").hidden = true;
  const esito = await handleAuthCallback();
  if (esito?.type === "invite") { invito = esito.token; cambia("nuova"); stato("Benvenuto! Scegli una password."); }
  else if (esito?.type === "recovery") { cambia("nuova"); stato("Scegli una nuova password."); }
  else if (esito?.user || (await getUser())) entra();
  else if (daTag) await conTag(daTag);
} catch (err) {
  console.warn(err);
  if (location.hash.includes("token")) stato("Questo link è scaduto o già usato. Chiedine uno nuovo.", true);
  else { q("modulo").hidden = q("linguette").hidden = q("persa").hidden = q("tag").hidden = true; stato("I profili apriranno a breve."); }
}
