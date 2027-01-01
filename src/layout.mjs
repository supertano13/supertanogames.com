export const SITE = "https://supertanogames.com";
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const MENU = [["/giochi", "Giochi"], ["/gioca", "Gioca"], ["/eventi", "Eventi"], ["/live", "Live"], ["/profili", "Profili"], ["/richiesta", "Crea un sito"], ["/contattaci", "Contatti"]];
const SOCIAL = [["https://www.youtube.com/@supertano13", "YouTube"], ["https://discord.gg/9peNtKxvCc", "Discord"], ["https://www.tiktok.com/@supertano13", "TikTok"], ["https://www.twitch.tv/supertano13", "Twitch"], ["https://x.com/supertano13", "X"], ["https://www.roblox.com/it/communities/913728039/", "Roblox"], ["https://supertano13.itch.io/", "itch.io"]];
const ALTRO = [["/scarica", "Scarica"], ["/timer", "Timer"], ["/dona", "Dona"], ["/lavora-con-noi", "Lavora con noi"], ["/tchat", "Tchat Beta"], ["https://wix.supertanogames.com/", "Vecchio sito"], ["/info", "Dati in tempo reale"], ["/privacy", "Privacy"], ["/cookie", "Cookie"]];
const links = (l, qui) => l.map(([h, t]) => `<a href="${h}"${h === qui ? ' aria-current="page"' : ""}>${t}</a>`).join("\n      ");

/** Struttura comune a tutte le pagine, sia quelle fisse sia quelle generate dal vivo. */
export function layout({ title, description, path, main, head = "", scripts = [], modules = [], noindex = false }) {
  return `<!DOCTYPE html>
<html lang="it">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
${noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${SITE}${esc(path)}">`}
<meta property="og:type" content="website">
<meta property="og:site_name" content="T Interactive Studios">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${SITE}${esc(path)}">
<meta property="og:image" content="${SITE}/img/favicon.png">
<meta name="twitter:card" content="summary">
<meta name="twitter:site" content="@supertano13">
<link rel="alternate" type="text/markdown" title="Versione per AI" href="/llms.txt">
<link rel="icon" href="/img/favicon.png">
<link rel="preload" href="/font/outfit.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/style.css">
<link rel="stylesheet" href="/richiesta.css">
<link rel="stylesheet" href="/pagine.css">
${head}</head>
<body>
<a class="skip" href="#main">Vai al contenuto</a>
<header class="top">
  <nav class="bar" aria-label="Principale">
    <a class="logo" href="/"><img src="/img/logo.png" alt="T Interactive Studios, home"></a>
    <div class="links" id="menu">
      ${links(MENU, path)}
    </div>
    <a class="btn white small" id="entra" href="/accedi">Accedi</a>
    <button class="burger" id="burger" aria-expanded="false" aria-controls="menu" aria-label="Apri il menu"><i></i><i></i></button>
  </nav>
</header>

${main}

<footer>
  <div class="wrap">
    <img src="/img/logo.png" alt="T Interactive Studios" loading="lazy">
    <nav aria-label="Social">
      ${links(SOCIAL)}
    </nav>
    <nav class="legal" aria-label="Altre pagine">
      <span>T Interactive Studios, Supertano13's games</span>
      <a href="/supertano13">Creato da @supertano13</a>
      ${links(ALTRO, path)}
    </nav>
  </div>
</footer>
<script src="/comune.js"></script>
${scripts.map((s) => `<script src="${s}"></script>`).join("\n")}
${modules.map((s) => `<script type="module" src="${s}"></script>`).join("\n")}
</body>
</html>
`;
}

export const intro = (titolo, testo) => `<section class="intro"><div class="wrap"><h1>${esc(titolo)}</h1><p>${testo}</p></div></section>`;
