// Codice condiviso tra la home e la pagina di richiesta
const EMAIL = 'info@supertanogames.com';
// Incolla tra gli apici la chiave ricevuta da web3forms.com: decide a quale casella arrivano le richieste
const CHIAVE_WEB3FORMS = '3c872c04-550a-4a1d-a9b9-fa2e8d518d6d';
const INVIO = 'https://api.web3forms.com/submit';
const CHIAVE = 'richiesta-sito'; // bozza, resta solo nella scheda aperta
const $ = id => document.getElementById(id);

const COLORI = [['Blu', '#0066f5'], ['Rosso', '#d92332'], ['Giallo', '#ffc71f'], ['Verde', '#08784a'], ['Nero', '#10131f']];

// Contenuti e illustrazione dell'anteprima per ogni tipo di sito
const TIPI = {
  negozio: {
    nome: 'Bottega Nove', titolo: 'Nuovi arrivi in vetrina', cta: 'Compra ora',
    nav: ['Novità', 'Catalogo', 'Carrello'], schede: ['Magliette', 'Felpe', 'Accessori'],
    art: `<path d="M92 66 48 92 22 146l38 20 14-22v128h152V144l14 22 38-20-26-54-44-26c-8 24-24 34-58 34S100 90 92 66Z" fill="#fff"/>
      <path d="M226 272V144l14 22 38-20-26-54-44-26c-3 9-7 16-13 21 10 62 7 124-5 185Z" fill="#cfe0f2"/>
      <path d="M92 66c8 24 24 34 58 34s50-10 58-34l-13-5c-6 16-20 23-45 23s-39-7-45-23Z" fill="#050b1f"/>
      <circle cx="146" cy="176" r="34" fill="#62ccff"/><path d="m134 160 30 16-30 16Z" fill="#050b1f"/>`
  },
  ristorante: {
    nome: 'Da Gino', titolo: 'La pizza come una volta', cta: 'Prenota un tavolo',
    nav: ['Menu', 'Orari', 'Prenota'], schede: ['Pizze', 'Antipasti', 'Dolci'],
    art: `<ellipse cx="160" cy="176" rx="128" ry="126" fill="#0003"/><circle cx="154" cy="160" r="126" fill="#fff"/>
      <circle cx="154" cy="160" r="106" fill="#d98a35"/><circle cx="154" cy="160" r="92" fill="#d83a22"/>
      <path d="M154 74c44-4 80 28 84 72s-22 84-66 94-92-18-100-64 32-98 82-102Z" fill="#ffd879"/>
      <g fill="#c9281c"><circle cx="118" cy="124" r="18"/><circle cx="188" cy="118" r="18"/><circle cx="206" cy="184" r="18"/><circle cx="140" cy="206" r="18"/><circle cx="98" cy="176" r="14"/></g>
      <g fill="#18743b"><path d="M150 148c14-18 32-12 36-6-8 14-24 18-36 6Z"/><path d="M168 220c2-18 18-24 26-22 0 16-12 26-26 22Z"/><path d="M130 160c-18 2-24 14-22 22 14 0 24-10 22-22Z"/></g>
      <path d="M154 160 262 96M154 160l28 122" stroke="#b9691f" stroke-width="4"/>`
  },
  portfolio: {
    nome: 'Studio Lume', titolo: 'Fotografie che restano', cta: 'Guarda i lavori',
    nav: ['Lavori', 'Chi sono', 'Scrivimi'], schede: ['Ritratti', 'Viaggi', 'Eventi'],
    art: `<path d="M104 78 122 48h64l18 30Z" fill="#cfd7e4"/><rect x="24" y="76" width="260" height="176" rx="26" fill="#fff"/>
      <path d="M24 122h260v84H24Z" fill="#23283a"/><circle cx="154" cy="164" r="74" fill="#cfd7e4"/><circle cx="154" cy="164" r="62" fill="#050b1f"/>
      <circle cx="154" cy="164" r="44" fill="#123c9c"/><circle cx="154" cy="164" r="26" fill="#050b1f"/>
      <path d="M118 150c6-18 20-28 36-30" stroke="#9fe0ff" stroke-width="9" stroke-linecap="round" fill="none"/>
      <rect x="236" y="92" width="30" height="18" rx="6" fill="#62ccff"/><rect x="44" y="64" width="38" height="14" rx="5" fill="#d92332"/>`
  },
  gaming: {
    nome: 'Pixel Arena', titolo: 'Entra in partita', cta: 'Gioca subito',
    nav: ['Giochi', 'Tornei', 'Community'], schede: ['Classifica', 'Novità', 'Squadre'],
    art: `<path d="M84 86h138c44 0 66 44 74 104 6 48-10 76-36 76-28 0-38-48-66-48h-82c-28 0-38 48-66 48-26 0-42-28-36-76 8-60 30-104 74-104Z" fill="#0003" transform="translate(6 12)"/>
      <path d="M84 80h138c44 0 66 44 74 104 6 48-10 76-36 76-28 0-38-48-66-48h-82c-28 0-38 48-66 48-26 0-42-28-36-76 8-60 30-104 74-104Z" fill="#fff"/>
      <path d="M78 112h22v22h22v22h-22v22H78v-22H56v-22h22Z" fill="#050b1f"/>
      <circle cx="222" cy="118" r="13" fill="#ffc71f"/><circle cx="222" cy="172" r="13" fill="#08a05f"/><circle cx="195" cy="145" r="13" fill="#0a8cff"/><circle cx="249" cy="145" r="13" fill="#e23b48"/>
      <rect x="136" y="110" width="34" height="12" rx="6" fill="#cfd7e4"/><circle cx="153" cy="160" r="15" fill="#62ccff"/>`
  }
};

const leggiBozza = () => { try { return JSON.parse(sessionStorage.getItem(CHIAVE)) || {}; } catch { return {}; } };
const salvaBozza = dati => { try { sessionStorage.setItem(CHIAVE, JSON.stringify({ ...leggiBozza(), ...dati })); } catch {} };

// Testo scuro o bianco, quello che si legge meglio sul colore scelto
function testoSopra(hex) {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
  return .2126 * r + .7152 * g + .0722 * b > .19 ? '#050b1f' : '#ffffff';
}

function creaColori(scelto) {
  $('swatches').insertAdjacentHTML('afterbegin', COLORI.map(([n, c]) =>
    `<label title="${n}"><input type="radio" name="colore" value="${c}" aria-label="${n}" ${c === scelto ? 'checked' : ''}><span style="--c:${c}"></span></label>`).join(''));
}

// Disegna l'anteprima. nav, titolo e stile sono facoltativi
function disegna({ tipo, colore, nome, titolo, nav, stile }) {
  const t = TIPI[tipo], n = nome || t.nome;
  const slug = n.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '') || 'tuosito';
  $('m-url').textContent = slug + '.it';
  $('m-name').textContent = n;
  $('m-title').textContent = titolo || t.titolo;
  $('m-cta').textContent = t.cta;
  $('m-nav').textContent = (nav || t.nav).slice(0, 3).join('   ');
  $('m-art').innerHTML = `<svg viewBox="0 0 310 310" aria-hidden="true">${t.art}</svg>`;
  $('m-cards').innerHTML = t.schede.map(s => `<div>${s}</div>`).join('');
  const on = testoSopra(colore), mock = $('mock');
  mock.dataset.stile = stile || 'moderno';
  mock.style.setProperty('--c', colore);
  mock.style.setProperty('--on', on);
  mock.style.setProperty('--off', on === '#ffffff' ? '#050b1f' : '#ffffff');
}

const burger = $('burger'), menu = $('menu');
const apri = si => { menu.classList.toggle('open', si); burger.setAttribute('aria-expanded', si); burger.setAttribute('aria-label', si ? 'Chiudi il menu' : 'Apri il menu'); };
burger.addEventListener('click', () => apri(!menu.classList.contains('open')));
menu.addEventListener('click', e => { if (e.target.closest('a')) apri(false); });
addEventListener('keydown', e => { if (e.key === 'Escape') apri(false); });

// I link nelle email degli account arrivano sulla home: li passa alla pagina di accesso
if (/(confirmation|recovery|invite|email_change)_token=|access_token=/.test(location.hash) && location.pathname !== '/accedi') location.replace('/accedi' + location.hash);
try { if (localStorage.getItem('connesso')) { $('entra').textContent = 'Profilo'; $('entra').href = '/account'; } } catch {}

// Moduli semplici (contatti e candidature), inviati con Web3Forms come la richiesta di un sito
document.querySelectorAll('form[data-oggetto]').forEach(f => f.addEventListener('submit', async e => {
  e.preventDefault();
  const b = f.querySelector('button'), stato = f.querySelector('.stato'), dati = Object.fromEntries(new FormData(f)), scritta = b.textContent;
  const trappola = Boolean(dati['sito-web']); delete dati['sito-web']; delete dati.consenso;
  b.disabled = true; b.textContent = 'Invio in corso…'; stato.textContent = ''; stato.classList.remove('no');
  try {
    const r = await fetch(INVIO, { method: 'POST', signal: AbortSignal.timeout(20000), headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ ...dati, access_key: CHIAVE_WEB3FORMS, subject: `${f.dataset.oggetto}: ${dati.nome}`, botcheck: trappola }) });
    const esito = await r.json();
    if (!r.ok || String(esito.success) !== 'true') throw new Error(esito.message || r.status);
    f.reset(); stato.textContent = 'Messaggio inviato. Ti risponderemo via email.';
  } catch (errore) {
    console.warn('Invio non confermato:', errore.message);
    stato.classList.add('no'); stato.textContent = `Non abbiamo la conferma dell'invio. Riprova o scrivi a ${EMAIL}.`;
  } finally { b.disabled = false; b.textContent = scritta; }
}));
