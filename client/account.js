import { getUser, logout, updateUser } from "@netlify/identity";
import { AVATAR, COLORI, GIOCHI, leggiProfilo, nickValido } from "../src/profilo.mjs";

const q = (id) => document.getElementById(id);
const stato = (t, errore = false) => { q("stato").textContent = t; q("stato").classList.toggle("no", errore); };
const esci = () => { try { localStorage.removeItem("connesso"); } catch {} location.href = "/accedi"; };
const scelte = (id, nome, voci, scelta) => {
  q(id).innerHTML = voci.map((v, i) => `<label><input type="radio" name="${nome}" value="${v}" ${v === scelta ? "checked" : ""} aria-label="${nome === "colore" ? `Colore ${i + 1}` : v}"><span ${nome === "colore" ? `style="--c:${v}"` : ""}>${nome === "colore" ? "" : v}</span></label>`).join("");
};
const record = (p) => (p.corri || p.memory ? `Record: Corri Tano ${p.corri || "nessuno"}, memory ${p.memory ? `${p.memory} mosse` : "nessuno"}.` : "Nessun record ancora salvato.");

const utente = await getUser().catch(() => null);
if (!utente) esci();
else {
  const admin = utente.roles?.includes("admin") ?? false;
  const p = leggiProfilo(utente.userMetadata, admin);
  q("nick").value = p.nickname; q("bio").value = p.bio; q("pubblico").checked = p.pubblico; q("record").textContent = record(p.punti);
  scelte("avatar", "avatar", AVATAR, p.avatar); scelte("colori", "colore", COLORI, p.colore);
  q("gioco").replaceChildren(...GIOCHI.map((g) => new Option(g || "Nessuno", g, false, g === p.gioco)));
  q("profilo").hidden = q("azioni").hidden = false; stato(p.nickname ? "" : "Scegli un nickname per completare il profilo.");

  q("profilo").addEventListener("submit", async (e) => {
    e.preventDefault();
    const nickname = q("nick").value.trim(), f = e.target.elements;
    if (!nickValido(nickname, admin)) return stato("Questo nickname non va bene: usa da 3 a 20 lettere o numeri. I nomi dello staff sono riservati.", true);
    stato("Salvataggio…");
    try {
      await updateUser({ data: { nickname, bio: q("bio").value.trim(), avatar: f.avatar.value, colore: f.colore.value, gioco: q("gioco").value, pubblico: q("pubblico").checked } });
      stato(q("pubblico").checked ? "Salvato. Il profilo comparirà nella pagina Profili entro un minuto." : "Salvato. Il profilo è privato.");
    } catch (err) { console.warn(err); stato("Salvataggio non riuscito. Riprova.", true); }
    scrollTo({ top: 0 });
  });
  q("esci").addEventListener("click", async () => { await logout().catch(() => {}); esci(); });
  q("elimina").addEventListener("click", async () => {
    if (!confirm("Eliminare per sempre l'account e i record?")) return;
    const r = await fetch("/api/elimina-account", { method: "POST" }).catch(() => null);
    if (!r?.ok) return stato("Eliminazione non riuscita. Riprova o scrivi a info@supertanogames.com.", true);
    await logout().catch(() => {}); esci();
  });
}
