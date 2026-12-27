$('avvia').addEventListener('click', () => {
  const f = document.createElement('iframe');
  f.className = 'schermo'; f.style.padding = 0; f.title = 'Diretta Twitch di supertano13'; f.allowFullscreen = true; f.allow = 'autoplay; fullscreen';
  f.src = `https://player.twitch.tv/?channel=supertano13&parent=${location.hostname}`;
  $('schermo').replaceWith(f);
});
