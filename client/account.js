import { getUser, logout, updateUser } from "@netlify/identity";
import { carta, classeCarta, stileCarta } from "../src/carta.mjs";
import { AVATAR, BADGE, COLORI, CORNICI, EFFETTI_CARTA, EFFETTI_NOME, FONT, GIOCHI, leggiProfilo, linkValido, MAX_GIF, MAX_IMMAGINE, MAX_LINK, PEZZO, nickValido, SFONDI, TEMI } from "../src/profilo.mjs";
import { AVVISO, libero } from "./nickname.js";
import { chiamaNfc, leggeNfc, scriviTag, spiegaNfc } from "./nfc.js";

const q = (id) => document.getElementById(id);
const stato = (t, errore = false) => { if (errore) scrollTo({ top: 0 }); q("stato").textContent = t; q("stato").classList.toggle("no", errore); };
const esci = () => { try { localStorage.removeItem("connesso"); } catch {} location.href = "/accedi"; };
const scelte = (id, nome, voci, scelta) => {
  q(id).innerHTML = voci.map((v, i) => `<label><input type="radio" name="${nome}" value="${v}" ${v === scelta ? "checked" : ""} aria-label="${nome === "colore" ? `Colore ${i + 1}` : v}"><span ${nome === "colore" ? `style="--c:${v}"` : ""}>${nome === "colore" ? "" : v}</span></label>`).join("");
};

/** Ridimensiona la foto nel browser: così diventa leggera e perde i dati nascosti, come la posizione. */
async function prepara(file, tipo) {
  if (file.type === "image/gif") return file;
  const img = await createImageBitmap(file), [w, h] = tipo === "foto" ? [512, 512] : [1200, 400];
  const s = Math.max(w / img.width, h / img.height), tela = document.createElement("canvas");
  tela.width = w; tela.height = h;
  tela.getContext("2d").drawImage(img, (w - img.width * s) / 2, (h - img.height * s) / 2, img.width * s, img.height * s);
  return new Promise((ok, no) => tela.toBlob((b) => (b ? ok(b) : no(new Error("conversione"))), file.type === "image/png" ? "image/png" : "image/jpeg", 0.88));
}

const utente = await getUser().catch(() => null);
if (!utente) esci();
else {
  // Il ruolo e le immagini li dice il server, così un nuovo admin non deve rientrare.
  let io = await fetch("/api/immagini").then((r) => (r.ok ? r.json() : null)).catch(() => null);
  const admin = io?.admin ?? utente.roles?.includes("admin") ?? false;
  const p = leggiProfilo(utente.userMetadata, admin, io ?? {});
  q("nick").value = p.nickname; q("bio").value = p.bio; q("pubblico").checked = p.pubblico;
  scelte("avatar", "avatar", AVATAR, p.avatar); scelte("colori", "colore", COLORI, p.colore);
  const suo = p.tema && !TEMI.includes(p.tema);
  q("temi").innerHTML = [["", "Nessun tema"], ...TEMI.map((t, i) => [t, `Tema ${i + 1}`]), ["altro", "Colore a scelta"]].map(([v, nome]) =>
    `<label><input type="radio" name="tema" value="${v}" ${v === (suo ? "altro" : p.tema) ? "checked" : ""} aria-label="${nome}"><span ${v.startsWith("#") ? `style="--c:${v}"` : ""}>${v === "" ? "🚫" : v === "altro" ? "🎨" : ""}</span></label>`).join("")
    + `<input type="color" id="tema-suo" value="${suo ? p.tema : "#ff5ea8"}" aria-label="Scegli il colore del tema" ${suo ? "" : "hidden"}>`;
  q("gioco").replaceChildren(...GIOCHI.map((g) => new Option(g || "Nessuno", g, false, g === p.gioco)));

  const f = q("profilo").elements, ELENCHI = { font: FONT, nome: EFFETTI_NOME, cornice: CORNICI, carta: EFFETTI_CARTA, sfondo: SFONDI };
  if (admin) {
    document.querySelectorAll("[data-admin]").forEach((e) => { e.hidden = false; });
    q("regole").textContent = "PNG, JPG o GIF. Le GIF possono arrivare a 10 MB.";
    document.querySelector("[data-tipo=foto]").accept += ",.gif,image/gif";
    for (const [k, voci] of Object.entries(ELENCHI)) q(`x-${k}`).replaceChildren(...Object.entries(voci).map(([v, t]) => new Option(t, v, false, v === p.extra[k])));
    q("x-badge").innerHTML = Object.entries(BADGE).map(([v, t]) => `<label><input type="checkbox" value="${v}" ${p.extra.badge.includes(v) ? "checked" : ""}><span>${t}</span></label>`).join("");
    q("x-link").innerHTML = Array.from({ length: MAX_LINK }, (_, i) => `<div class="two"><label class="name">Testo ${i + 1}<input data-testo maxlength="24"></label><label class="name">Indirizzo ${i + 1}<input data-url type="url" maxlength="120" placeholder="https://"></label></div>`).join("");
    p.extra.link.forEach((l, i) => { const r = q("x-link").children[i]; r.querySelector("[data-testo]").value = l.testo; r.querySelector("[data-url]").value = l.url; });
  }
  const righeLink = () => [...q("x-link").children].map((r) => ({ testo: r.querySelector("[data-testo]").value.trim(), url: r.querySelector("[data-url]").value.trim() }));
  const dati = () => ({
    nickname: q("nick").value.trim(), bio: q("bio").value.trim(), avatar: f.avatar.value, colore: f.colore.value, tema: f.tema.value === "altro" ? q("tema-suo").value : f.tema.value, gioco: q("gioco").value, pubblico: q("pubblico").checked,
    ...(admin && { extra: { ...Object.fromEntries(Object.keys(ELENCHI).map((k) => [k, q(`x-${k}`).value])), badge: [...q("x-badge").querySelectorAll(":checked")].map((i) => i.value), link: righeLink().filter((l) => l.testo && linkValido(l.url)) } }),
  });
  const anteprima = () => {
    const x = leggiProfilo(dati(), admin, io ?? {}); x.nickname ||= "Il tuo nickname";
    q("carta").className = classeCarta(x); q("carta").style.cssText = stileCarta(x); q("carta").innerHTML = carta(x);
    q("tema-suo").hidden = f.tema.value !== "altro";
    for (const t of ["foto", "banner"]) document.querySelector(`[data-togli=${t}]`).hidden = !io?.[t];
  };
  q("profilo").addEventListener("input", anteprima);

  const statoFoto = (t, errore = false) => { q("stato-foto").textContent = t; q("stato-foto").classList.toggle("no", errore); };
  async function immagine(metodo, tipo, body, extra = "") {
    const r = await fetch(`/api/immagini?tipo=${tipo}${extra}`, { method: metodo, body });
    const esito = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(esito.errore || "Non è andata a buon fine. Riprova.");
    if ("ricevuto" in esito) return;
    io = esito; anteprima();
  }
  async function carica(tipo, file) {
    if (file.size <= PEZZO) return immagine("POST", tipo, file);
    for (let i = 0; i * PEZZO < file.size; i++) {
      statoFoto(`Caricamento… ${Math.round((i * PEZZO * 100) / file.size)}%`);
      await immagine("POST", tipo, file.slice(i * PEZZO, (i + 1) * PEZZO, file.type), `&pezzo=${i}&byte=${file.size}`);
    }
  }
  document.querySelectorAll("[data-tipo]").forEach((campo) => campo.addEventListener("change", async () => {
    const file = campo.files[0], tipo = campo.dataset.tipo; campo.value = "";
    if (!file) return;
    if (!["image/png", "image/jpeg", ...(admin ? ["image/gif"] : [])].includes(file.type)) return statoFoto(`Formato non valido: usa ${admin ? "PNG, JPG o GIF" : "PNG o JPG"}.`, true);
    statoFoto("Caricamento…");
    let pronto;
    try { pronto = await prepara(file, tipo); } catch { return statoFoto("Non riesco ad aprire questa immagine. Provane un'altra.", true); }
    const gif = pronto.type === "image/gif";
    if (pronto.size > (gif ? MAX_GIF : MAX_IMMAGINE)) return statoFoto(gif ? "La GIF supera i 10 MB." : "L'immagine supera i 3 MB.", true);
    campo.disabled = true;
    try { await carica(tipo, pronto); statoFoto(tipo === "foto" ? "Foto salvata." : "Banner salvato."); }
    catch (e) { statoFoto(e instanceof TypeError ? "Connessione non riuscita. Riprova." : e.message, true); }
    finally { campo.disabled = false; }
  }));
  document.querySelectorAll("[data-togli]").forEach((b) => b.addEventListener("click", async () => {
    try { await immagine("DELETE", b.dataset.togli); statoFoto(b.dataset.togli === "foto" ? "Foto tolta." : "Banner tolto."); }
    catch (e) { statoFoto(e instanceof TypeError ? "Connessione non riuscita. Riprova." : e.message, true); }
  }));

  anteprima();
  q("profilo").hidden = q("azioni").hidden = q("anteprima").hidden = q("immagini").hidden = false; stato(p.nickname ? "" : "Scegli un nickname per completare il profilo.");

  if (!admin && p.nickname) libero(p.nickname).then((si) => { if (!si) stato(`${AVVISO} Intanto il tuo profilo non compare nella pagina Profili.`, true); });

  q("profilo").addEventListener("submit", async (e) => {
    e.preventDefault();
    const nuovi = dati();
    if (!nickValido(nuovi.nickname, admin)) return stato("Questo nickname non va bene: usa da 3 a 20 lettere o numeri. I nomi dello staff sono riservati.", true);
    if (admin && righeLink().some((l) => (l.testo || l.url) && !(l.testo && linkValido(l.url)))) return stato("Controlla i collegamenti: servono un testo e un indirizzo che inizia con https://.", true);
    stato("Salvataggio…");
    try {
      if (!admin && !(await libero(nuovi.nickname))) return stato(AVVISO, true);
      await updateUser({ data: nuovi });
      stato(q("pubblico").checked ? "Salvato. Il profilo comparirà nella pagina Profili entro un minuto." : "Salvato. Il profilo è privato.");
    } catch (err) { console.warn(err); stato("Salvataggio non riuscito. Riprova.", true); }
    scrollTo({ top: 0 });
  });
  const statoNfc = (t, errore = false) => { q("stato-nfc").textContent = t; q("stato-nfc").classList.toggle("no", errore); };
  let fisso = false, pronto = false;
  const tagAttivo = (si) => { q("nfc-fisso").hidden = !fisso; q("nfc-fisso").textContent = pronto ? "Il tuo link fisso è attivo. Resta valido anche se cambi password o crei un altro tag." : "Per attivare il tuo link fisso, esci ed entra una volta con email e password."; q("nfc-togli").hidden = !si && !fisso; q("nfc-crea").textContent = si ? "Crea un nuovo tag" : "Crea il tag"; };
  let link = "";
  chiamaNfc("GET").then((r) => { ({ fisso, pronto } = r); tagAttivo(r.attivo); q("nfc").hidden = false; }).catch((e) => console.warn(e));
  q("nfc-modulo").addEventListener("submit", async (e) => {
    e.preventDefault(); q("nfc-crea").disabled = true; statoNfc("Un momento…");
    try {
      ({ link, fisso } = await chiamaNfc("POST", "", { password: q("nfc-pass").value })); pronto = fisso;
      q("nfc-pass").value = ""; tagAttivo(true); q("nfc-pronto").hidden = false; q("nfc-scrivi").hidden = !leggeNfc;
      statoNfc(leggeNfc ? "Ora tocca «Scrivi sul tag» e avvicina il tag al telefono." : "Ora copia il link e scrivilo nel tag.");
    } catch (err) { statoNfc(err.message, true); } finally { q("nfc-crea").disabled = false; }
  });
  q("nfc-scrivi").addEventListener("click", async () => {
    statoNfc("Avvicina il tag al retro del telefono e tienilo fermo.");
    try { await scriviTag(link); statoNfc("Tag scritto. Esci dall'account e avvicinalo per provarlo."); }
    catch (err) { console.warn(err); statoNfc(spiegaNfc(err), true); }
  });
  q("nfc-copia").addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(link); statoNfc("Link copiato. Non mandarlo a nessuno: fa entrare nel tuo account."); }
    catch { statoNfc("Copia non riuscita. Riprova.", true); }
  });
  q("nfc-togli").addEventListener("click", async () => {
    if (!confirm(fisso ? "Disattivare tutti i tag, anche il link fisso? Il link fisso non si può riattivare da qui." : "Disattivare il tag? Non farà più entrare nel tuo account.")) return;
    try { await chiamaNfc("DELETE"); link = ""; fisso = false; tagAttivo(false); q("nfc-pronto").hidden = true; statoNfc("Tag disattivato."); }
    catch (err) { statoNfc(err.message, true); }
  });
  q("esci").addEventListener("click", async () => { await logout().catch(() => {}); esci(); });
  q("elimina").addEventListener("click", async () => {
    if (!confirm("Eliminare per sempre l'account?")) return;
    const r = await fetch("/api/elimina-account", { method: "POST" }).catch(() => null);
    if (!r?.ok) return stato("Eliminazione non riuscita. Riprova o scrivi a info@supertanogames.com.", true);
    await logout().catch(() => {}); esci();
  });
}
