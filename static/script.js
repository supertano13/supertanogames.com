// Home: anteprima rapida, poi si passa a richiesta.html
const form = $('maker'), bozza = leggiBozza();
creaColori(COLORI.some(c => c[1] === bozza.colore) ? bozza.colore : COLORI[0][1]);
if (TIPI[bozza.tipo]) form.elements.tipo.value = bozza.tipo;
if (bozza.nome) $('nome').value = bozza.nome;

const scelta = () => ({ tipo: form.elements.tipo.value, colore: form.elements.colore.value, nome: $('nome').value.trim() });
form.addEventListener('input', () => { disegna(scelta()); salvaBozza(scelta()); });
form.addEventListener('submit', e => { e.preventDefault(); salvaBozza(scelta()); location.href = '/richiesta'; });
disegna(scelta());
