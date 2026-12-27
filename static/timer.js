// Conti alla rovescia salvati nel browser. Un link #t=data~nome ne aggiunge uno condiviso.
const MEMORIA = 'timer';
const valido = t => t && Number.isFinite(t.quando) && typeof t.nome === 'string' && t.nome.trim();
let timer = [];
try { timer = (JSON.parse(localStorage.getItem(MEMORIA)) || []).filter(valido); } catch {}
const salva = () => { try { localStorage.setItem(MEMORIA, JSON.stringify(timer)); } catch {} };
function aggiungi(nome, quando) {
  nome = nome.trim().slice(0, 40);
  if (!timer.some(t => t.nome === nome && t.quando === quando)) timer.push({ nome, quando });
  timer.sort((a, b) => a.quando - b.quando); salva(); elenca();
}
const crea = (tag, testo, classe) => { const e = document.createElement(tag); if (testo) e.textContent = testo; if (classe) e.className = classe; return e; };
function elenca() {
  $('timer').replaceChildren(...timer.map(t => {
    const li = crea('li', '', 'carta'), conto = crea('div', '', 'conto'), riga = crea('div', '', 'riga');
    conto.dataset.quando = t.quando;
    const condividi = crea('button', 'Condividi', 'btn black small'), togli = crea('button', 'Elimina', 'btn white small');
    condividi.type = togli.type = 'button';
    condividi.onclick = async () => {
      const url = `${location.origin}/timer#t=${t.quando}~${encodeURIComponent(t.nome)}`;
      try { if (navigator.share) await navigator.share({ title: t.nome, url }); else { await navigator.clipboard.writeText(url); $('t-stato').textContent = 'Link copiato.'; } }
      catch (e) { if (e.name !== 'AbortError') $('t-stato').textContent = url; }
    };
    togli.onclick = () => { timer = timer.filter(x => x !== t); salva(); elenca(); };
    riga.append(condividi, togli);
    li.append(crea('h3', t.nome), crea('p', new Date(t.quando).toLocaleString('it-IT', { dateStyle: 'full', timeStyle: 'short' })), conto, riga);
    return li;
  }));
  batti();
}
function batti() {
  document.querySelectorAll('[data-quando]').forEach(c => {
    const s = Math.floor((c.dataset.quando - Date.now()) / 1000);
    if (s <= 0) { c.textContent = 'Ci siamo!'; return; }
    const v = [[Math.floor(s / 86400), 'giorni'], [Math.floor(s / 3600) % 24, 'ore'], [Math.floor(s / 60) % 60, 'minuti'], [s % 60, 'secondi']];
    c.replaceChildren(...v.map(([n, u]) => { const d = crea('div'); d.append(crea('b', String(n)), u); return d; }));
  });
}
$('nuovo').addEventListener('submit', e => {
  e.preventDefault();
  const quando = new Date($('t-data').value).getTime();
  if (!(quando > Date.now())) { $('t-stato').textContent = 'Scegli una data futura.'; return; }
  aggiungi($('t-nome').value, quando); e.target.reset(); $('t-stato').textContent = 'Timer aggiunto.';
});
elenca();
const m = location.hash.match(/^#t=(\d{12,14})~(.+)$/);
if (m) { try { aggiungi(decodeURIComponent(m[2]), Number(m[1])); } catch {} history.replaceState(null, '', location.pathname); }
setInterval(batti, 1000);
