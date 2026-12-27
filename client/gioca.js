const q = (id) => document.getElementById(id);
const leggi = (k) => { try { return Number(localStorage.getItem(k)) || 0; } catch { return 0; } };
const scrivi = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
const record = { corri: leggi("record-corri"), memory: leggi("record-memory") };

/** Chi ha un profilo salva i record anche nell'account, tenendo il migliore. */
async function sincronizza() {
  try {
    if (!localStorage.getItem("connesso")) return;
    const { getUser, updateUser } = await import("@netlify/identity");
    const u = await getUser(); if (!u) return;
    const v = u.userMetadata?.punti ?? {};
    const corri = Math.max(record.corri, v.corri || 0), memory = Math.min(record.memory || Infinity, v.memory || Infinity);
    const punti = { corri, memory: Number.isFinite(memory) ? memory : 0 };
    if (punti.corri !== (v.corri || 0) || punti.memory !== (v.memory || 0)) await updateUser({ data: { punti } });
    Object.assign(record, punti); mostra();
  } catch (e) { console.warn("Record non sincronizzato:", e.message); }
}
function mostra() { q("c-record").textContent = record.corri; q("m-record").textContent = record.memory ? `${record.memory} mosse` : "nessuno"; }

// Corri Tano
const tela = q("corri"), g = tela.getContext("2d"), W = 960, H = 360, SUOLO = 300;
const tano = new Image(); tano.src = "/img/tano.png"; tano.onload = () => { if (!attivo) disegna(); };
let attivo = false, y = 0, vy = 0, ostacoli = [], punti = 0, vel = 0, prima = 0, attesa = 0, fine = false;
function disegna() {
  g.fillStyle = "#62ccff"; g.fillRect(0, 0, W, H);
  g.fillStyle = "#0066f5"; g.beginPath(); g.arc(760, 330, 150, 0, 7); g.arc(300, 380, 180, 0, 7); g.fill();
  g.fillStyle = "#050b1f"; g.fillRect(0, SUOLO, W, H - SUOLO);
  g.fillStyle = "#001a70"; for (const o of ostacoli) { g.beginPath(); g.roundRect(o.x, SUOLO - o.h, o.w, o.h + 4, 8); g.fill(); }
  if (tano.complete && tano.naturalWidth) g.drawImage(tano, 0, 0, 534, 680, 90, SUOLO - 96 - y, 76, 97);
  if (!attivo) {
    g.fillStyle = "#050b1fcc"; g.fillRect(0, 0, W, H); g.fillStyle = "#fff"; g.textAlign = "center"; g.font = "800 44px Outfit, sans-serif";
    g.fillText(fine ? `Hai fatto ${Math.floor(punti)} punti` : "Tocca per iniziare", W / 2, 170);
    if (fine) { g.font = "500 24px Outfit, sans-serif"; g.fillText("Tocca per riprovare", W / 2, 215); }
  }
}
function inizia() { attivo = true; fine = false; y = vy = punti = 0; ostacoli = []; vel = 380; attesa = 0.9; prima = performance.now(); q("c-via").textContent = "Ricomincia"; requestAnimationFrame(passo); }
function passo(ora) {
  if (!attivo) return;
  const dt = Math.min((ora - (prima || ora)) / 1000, 0.04); prima = ora;
  vel += dt * 11; punti += dt * 10; vy -= 2500 * dt; y = Math.max(0, y + vy * dt); if (!y) vy = 0;
  if ((attesa -= dt) <= 0) { const h = 34 + Math.random() * 44; ostacoli.push({ x: W, w: 26 + Math.random() * 28, h }); attesa = 0.85 + Math.random() * 0.9; }
  for (const o of ostacoli) o.x -= vel * dt;
  ostacoli = ostacoli.filter((o) => o.x > -80);
  if (ostacoli.some((o) => o.x < 150 && o.x + o.w > 106 && y < o.h - 8)) {
    attivo = false; fine = true; const p = Math.floor(punti);
    if (p > record.corri) { record.corri = p; scrivi("record-corri", p); mostra(); sincronizza(); }
  }
  q("c-punti").textContent = Math.floor(punti); disegna(); if (attivo) requestAnimationFrame(passo);
}
const salta = () => { if (!attivo) return inizia(); if (y < 2) vy = 900; };
tela.addEventListener("pointerdown", (e) => { e.preventDefault(); tela.focus({ preventScroll: true }); salta(); });
tela.addEventListener("keydown", (e) => { if ([" ", "ArrowUp"].includes(e.key)) { e.preventDefault(); if (!e.repeat) salta(); } });
q("c-via").addEventListener("click", () => { const correva = attivo; tela.focus({ preventScroll: true }); if (correva) { ostacoli = []; punti = 0; vel = 380; y = vy = 0; } else inizia(); });

// Memory
const CARTE = [["lastshift.webp", "The Last Shift"], ["huggy.webp", "Huggy Wuggy"], ["troll.webp", "Troll tower"], ["teddy.webp", "Escape of Teddy"], ["parkour.webp", "Parkoure 2D"], ["supertano13.png", "supertano13"]];
let aperte = [], prese = 0, mosse = 0, blocco = 0;
function mescola() {
  clearTimeout(blocco); blocco = 0; aperte = []; prese = mosse = 0; q("m-mosse").textContent = 0; q("m-stato").textContent = "";
  const mazzo = [...CARTE, ...CARTE];
  for (let i = mazzo.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [mazzo[i], mazzo[j]] = [mazzo[j], mazzo[i]]; }
  q("memory").replaceChildren(...mazzo.map((c, i) => { const b = document.createElement("button"); b.type = "button"; copri(b, i); b.addEventListener("click", () => gira(b, c, i)); return b; }));
}
function copri(b, i) { b.textContent = "?"; b.setAttribute("aria-label", `Carta ${i + 1}, coperta`); }
function gira(b, c, i) {
  if (blocco || aperte.some((a) => a.b === b) || b.classList.contains("presa")) return;
  const img = new Image(); img.src = `/img/${c[0]}`; img.alt = ""; b.replaceChildren(img); b.setAttribute("aria-label", c[1]);
  aperte.push({ b, c, i }); if (aperte.length < 2) return;
  q("m-mosse").textContent = ++mosse;
  const coppia = aperte; aperte = [];
  if (coppia[0].c === coppia[1].c) {
    coppia.forEach((a) => a.b.classList.add("presa"));
    if (++prese === CARTE.length) {
      const nuovo = !record.memory || mosse < record.memory;
      q("m-stato").textContent = `Finito in ${mosse} mosse${nuovo ? ": nuovo record!" : "."}`;
      if (nuovo) { record.memory = mosse; scrivi("record-memory", mosse); mostra(); sincronizza(); }
    }
  } else blocco = setTimeout(() => { coppia.forEach((a) => copri(a.b, a.i)); blocco = 0; }, 900);
}
q("m-via").addEventListener("click", mescola);
mostra(); disegna(); mescola(); sincronizza();
