// Pagine e funzioni disponibili, con quelle già attive per ogni tipo di sito
const PAGINE = ['Chi siamo', 'Catalogo', 'Menu', 'Galleria', 'Servizi', 'Eventi', 'Blog', 'Contatti'];
const FUNZIONI = ['Modulo contatti', 'Vendita online', 'Prenotazioni', 'Area utenti', 'Più lingue', 'Chat', 'Mappa', 'Link ai social'];
const PARTENZA = {
  negozio: [['Catalogo', 'Chi siamo', 'Contatti'], ['Vendita online', 'Modulo contatti']],
  ristorante: [['Menu', 'Galleria', 'Contatti'], ['Prenotazioni', 'Mappa']],
  portfolio: [['Galleria', 'Chi siamo', 'Contatti'], ['Modulo contatti', 'Link ai social']],
  gaming: [['Eventi', 'Blog', 'Contatti'], ['Area utenti', 'Link ai social']],
};
const CAMPI = ['nome', 'titolo', 'tempi', 'persona', 'email', 'telefono', 'azienda', 'note'];

const form = $('richiesta'), bozza = leggiBozza();
const caselle = (id, voci) => $(id).innerHTML = voci.map(v => `<label><input type="checkbox" name="${id}" value="${v}"><span>${v}</span></label>`).join('');
caselle('pagine', PAGINE); caselle('funzioni', FUNZIONI);
const spunta = (nome, valori) => form.querySelectorAll(`[name=${nome}]`).forEach(c => c.checked = valori.includes(c.value));
const spuntati = nome => [...form.querySelectorAll(`[name=${nome}]:checked`)].map(c => c.value);

// Riprende le scelte fatte nella home o prima di ricaricare la pagina
let toccate = Array.isArray(bozza.pagine) && bozza.toccate === true;
const coloreIniziale = /^#[0-9a-f]{6}$/i.test(bozza.colore) ? bozza.colore : COLORI[0][1];
creaColori(coloreIniziale);
if (!COLORI.some(c => c[1] === coloreIniziale)) { form.elements.colore.value = 'altro'; $('altro').value = coloreIniziale; }
if (TIPI[bozza.tipo]) form.elements.tipo.value = bozza.tipo;
for (const r of ['stile', 'dominio']) if (bozza[r]) form.elements[r].value = bozza[r];
for (const c of CAMPI) if (bozza[c]) $(c).value = bozza[c];
function preimposta() { const [p, f] = PARTENZA[form.elements.tipo.value]; spunta('pagine', p); spunta('funzioni', f); }
if (toccate) { spunta('pagine', bozza.pagine); spunta('funzioni', bozza.funzioni || []); } else preimposta();

function dati() {
  const d = Object.fromEntries(CAMPI.map(c => [c, $(c).value.trim()])), e = form.elements;
  return { ...d, tipo: e.tipo.value, stile: e.stile.value, dominio: e.dominio.value, toccate,
    colore: e.colore.value === 'altro' ? $('altro').value : e.colore.value, pagine: spuntati('pagine'), funzioni: spuntati('funzioni') };
}
function aggiorna() {
  const d = dati();
  disegna({ ...d, nav: d.pagine });
  $('m-tags').innerHTML = d.funzioni.map(f => `<span>${f}</span>`).join('');
  document.querySelector('.custom').style.setProperty('--c', $('altro').value);
  salvaBozza(d);
}
form.addEventListener('input', e => {
  if (e.target.id === 'altro') form.elements.colore.value = 'altro';
  if (e.target.name === 'pagine' || e.target.name === 'funzioni') toccate = true;
  if (e.target.name === 'tipo' && !toccate) preimposta();
  aggiorna();
});
$('altro').addEventListener('click', () => { form.elements.colore.value = 'altro'; aggiorna(); });

function righe(d) {
  const colore = COLORI.find(c => c[1] === d.colore);
  const maiuscola = s => s[0].toUpperCase() + s.slice(1);
  return [
    ['Tipo di sito', maiuscola(d.tipo)], ['Nome del sito', d.nome || 'Da decidere'], ['Frase principale', d.titolo || 'Da decidere'],
    ['Colore', colore ? colore[0] : d.colore], ['Caratteri', maiuscola(d.stile)],
    ['Pagine', ['Home', ...d.pagine].join(', ')], ['Funzioni', d.funzioni.join(', ') || 'Nessuna'],
    ['Dominio', { 'sì': 'Ne ho già uno', no: 'Non ancora', 'non so': 'Non lo so' }[d.dominio]], ['Tempi', d.tempi],
    ['Nome e cognome', d.persona], ['Email', d.email], ['Telefono', d.telefono], ['Attività', d.azienda], ['La mia idea', d.note],
  ].filter(r => r[1]);
}

let testo = '', corpo = {}, inviata = false;
form.addEventListener('submit', e => {
  e.preventDefault();
  const d = dati(), r = righe(d);
  testo = `Ciao T Interactive Studios,\nvorrei un sito personalizzato.\n\n${r.map(([k, v]) => `${k}: ${v}`).join('\n')}\n`;
  corpo = { ...Object.fromEntries(r.filter(([k]) => k !== 'Email')), email: d.email,
    access_key: CHIAVE_WEB3FORMS.trim(), subject: `Richiesta sito: ${d.nome || d.persona}`, botcheck: Boolean($('sito-web').value) };
  $('r-email').hidden = $('r-copia').hidden = true; $('r-stato').textContent = '';
  $('r-dati').replaceChildren(...r.map(([k, v]) => {
    const riga = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd');
    dt.textContent = k; dd.textContent = v; riga.append(dt, dd); return riga;
  }));
  $('r-email').href = `mailto:${EMAIL}?subject=${encodeURIComponent(`Richiesta sito: ${d.nome || d.persona}`)}&body=${encodeURIComponent(testo.replace(/\n/g, '\r\n'))}`;
  mostra(true);
});
function mostra(riepilogo) {
  $('editor').hidden = riepilogo; $('riepilogo').hidden = !riepilogo;
  document.querySelector('.intro').hidden = riepilogo;
  scrollTo({ top: 0, behavior: 'instant' });
  if (riepilogo) $('r-titolo').focus({ preventScroll: true });
}

$('r-invia').addEventListener('click', async () => {
  if (inviata) return;
  const b = $('r-invia');
  b.disabled = $('r-modifica').disabled = true; b.textContent = 'Invio in corso…'; $('r-stato').textContent = '';
  try {
    if (!corpo.access_key) throw new Error('manca CHIAVE_WEB3FORMS in comune.js');
    const risposta = await fetch(INVIO, { method: 'POST', signal: AbortSignal.timeout(20000),
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(corpo) });
    const esito = await risposta.json();
    if (!risposta.ok || String(esito.success) !== 'true') throw new Error(esito.message || esito.body?.message || risposta.status);
    inviata = true;
    try { sessionStorage.removeItem(CHIAVE); } catch {}
    $('r-titolo').textContent = 'Richiesta inviata!';
    $('r-intro').textContent = `Grazie ${corpo['Nome e cognome']}. Ti risponderemo a ${corpo.email}. Qui sotto trovi quello che ci hai mandato.`;
    document.querySelector('.actions').hidden = true;
    scrollTo({ top: 0, behavior: 'instant' }); $('r-titolo').focus({ preventScroll: true });
  } catch (errore) {
    console.warn('Invio non confermato:', errore.message);
    $('r-stato').textContent = `Non abbiamo la conferma dell'invio. Riprova, oppure scrivici dalla tua email: il messaggio è già pronto.`;
    $('r-email').hidden = $('r-copia').hidden = false;
  } finally { b.disabled = $('r-modifica').disabled = false; b.textContent = 'Invia la richiesta'; }
});
$('r-modifica').addEventListener('click', () => mostra(false));
$('r-copia').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(testo); $('r-stato').textContent = `Testo copiato. Incollalo in un'email a ${EMAIL}.`; }
  catch { $('r-stato').textContent = `Copia non riuscita. Seleziona il riepilogo qui sopra e invialo a ${EMAIL}.`; }
});
aggiorna();
