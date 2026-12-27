// Avvia un gioco del vecchio sito dentro la pagina, uno alla volta.
let chiudi = () => {};
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-gioco]');
  if (!b) return;
  chiudi();
  const carta = b.closest('.gioco'), schermo = carta.querySelector('[data-schermo]'), comandi = carta.querySelector('[data-comandi]');
  const intero = comandi.querySelector('[data-intero]');
  const f = document.createElement('iframe');
  f.className = 'schermo'; f.title = b.dataset.nome; f.allow = 'fullscreen; autoplay'; f.src = b.dataset.gioco;
  f.addEventListener('load', () => f.contentWindow?.focus());
  schermo.replaceWith(f); comandi.hidden = false;
  intero.hidden = !f.requestFullscreen;
  intero.onclick = () => f.requestFullscreen().then(() => f.contentWindow.focus(), () => {});
  chiudi = () => { f.replaceWith(schermo); comandi.hidden = true; chiudi = () => {}; };
  comandi.querySelector('[data-chiudi]').onclick = () => { chiudi(); b.focus(); };
  f.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
});
