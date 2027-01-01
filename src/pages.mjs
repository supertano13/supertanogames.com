import { intro } from "./layout.mjs";

const main = (dentro) => `<main id="main">\n${dentro}\n</main>`;
const pagina = (titolo, testo, corpo, classe = "") => main(`${intro(titolo, testo)}\n<div class="wrap corpo ${classe}">\n${corpo}\n</div>`);
const trappola = `<input class="trappola" name="sito-web" tabindex="-1" autocomplete="off" aria-hidden="true">`;
const consenso = `<label class="ok"><input type="checkbox" name="consenso" required><span>Ho letto l'<a href="/privacy">informativa sulla privacy</a>. L'invio passa dal servizio esterno Web3Forms.</span></label>`;
const invia = `<button class="btn black">Invia</button><p class="stato" role="status"></p>`;

const S = " | T Interactive Studios";
/** Riquadro di un gioco del vecchio sito: si carica solo quando lo si avvia. */
const gioco = (id, nome, testo, livelli, nota = "") => `<section class="gioco" id="${id}"><h2>${nome}</h2>
  <p>${testo}</p>
  <div class="schermo" data-schermo><img src="/giochi-web/${id}.webp" width="1280" height="720" alt="Una partita a ${nome}" loading="lazy"><div class="riga">${livelli.map(([t, l]) => `<button class="btn white" type="button" data-gioco="/giochi-web/${id}.html${l ? `?livello=${l}` : ""}" data-nome="${nome}">${t}</button>`).join("")}</div></div>
  <div class="riga" data-comandi hidden><button class="btn black small" type="button" data-intero>Schermo intero</button><button class="btn white small" type="button" data-chiudi>Chiudi</button></div>${nota ? `\n  <p class="nota">${nota}</p>` : ""}
</section>`;

/** Canali ufficiali: gli stessi in src/config.mts. */
const CANALI = [["YouTube", "https://www.youtube.com/@supertano13"], ["Twitch", "https://www.twitch.tv/supertano13"], ["TikTok", "https://www.tiktok.com/@supertano13"], ["X", "https://x.com/supertano13"],
  ["itch.io", "https://supertano13.itch.io/"], ["Profilo Roblox", "https://www.roblox.com/it/users/7334959934/profile"]];
const U = "https://supertanogames.com";
/** Dice a motori e AI che nomi, studio e canali sono la stessa cosa. */
const persona = { "@type": "Person", "@id": `${U}/#supertano13`, name: "Supertano13", alternateName: ["supertano13", "Supertano¹³"], url: `${U}/supertano13`, image: `${U}/img/supertano13.png`,
  description: "Crea giochi Roblox con T Interactive Studios, il suo studio.", worksFor: { "@id": `${U}/#org` }, sameAs: CANALI.map(([, u]) => u) };
const studio = { "@type": "Organization", "@id": `${U}/#org`, name: "T Interactive Studios", alternateName: ["Supertano13's games", "Supertano¹³'s games"], url: `${U}/`, logo: `${U}/img/favicon.png`,
  email: "info@supertanogames.com", founder: { "@id": `${U}/#supertano13` }, sameAs: ["https://www.roblox.com/it/communities/913728039/", "https://discord.gg/9peNtKxvCc"] };
const sito = { "@type": "WebSite", "@id": `${U}/#website`, url: `${U}/`, name: "T Interactive Studios", alternateName: ["Supertano13's games", "Supertano¹³'s games", "supertano13", "supertanogames.com"], inLanguage: "it", publisher: { "@id": `${U}/#org` } };
const grafo = (...g) => `<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@graph": g })}</script>\n`;
const nomi = grafo(sito, studio, persona);

/** Pagine fisse. home e richiesta stanno in pages/*.html. */
export const PAGES = [
  { path: "/", file: "home", title: "T Interactive Studios | Supertano13's games", scripts: ["/script.js"], head: `<meta name="google-site-verification" content="VnxNazTiduiNQt0kfF-pB6SrpbAbkHn54Y7ztWjo0xs">\n` + nomi,
    description: "T Interactive Studios, cioè Supertano13's games: giochi Roblox, mini giochi, eventi, live, profili della community e siti web su misura." },
  { path: "/richiesta", file: "richiesta", title: "Personalizza il tuo sito" + S, scripts: ["/richiesta.js"],
    description: "Scegli aspetto, pagine e funzioni del tuo sito e invia la richiesta a T Interactive Studios." },

  { path: "/supertano13", title: "Chi è Supertano13" + S, description: "Chi è Supertano13: crea giochi Roblox e per PC con il suo studio, T Interactive Studios. Qui trovi i suoi giochi principali, i canali ufficiali e i contatti.",
    head: grafo({ "@type": "ProfilePage", "@id": `${U}/supertano13`, url: `${U}/supertano13`, inLanguage: "it", isPartOf: { "@id": `${U}/#website` }, mainEntity: { "@id": `${U}/#supertano13` } }, persona, studio, sito),
    main: pagina("Chi è Supertano13", "Crea giochi Roblox con T Interactive Studios, il suo studio.", `<section class="testo">
<p>T Interactive Studios è lo studio di Supertano13, conosciuto anche come Supertano13's games. Dal 2023 realizza giochi per Roblox e PC, strumenti e siti web. Il sito ufficiale è <a href="/">supertanogames.com</a>.</p>
<h2>I giochi principali</h2>
<ul>
<li><a href="https://www.roblox.com/it/games/132172265174526/THE-LAST-SHIFT-FACILITY-09">The Last Shift: Facility 09</a>, horror cooperativo su Roblox</li>
<li><a href="https://www.roblox.com/it/games/93941449006516">Diventa huggy wuggy</a>, su Roblox, in beta</li>
<li><a href="https://www.roblox.com/it/games/81329376768955/troll-tower-dei-cloni">Troll tower dei cloni</a>, su Roblox</li>
<li><a href="https://www.roblox.com/it/games/76784614859000/Escape-of-Teddy">Escape of Teddy</a>, horror su Roblox, demo</li>
<li><a href="https://supertano13.itch.io/parkure-2d">Parkoure 2D</a>, per PC su itch.io</li>
</ul>
<p><a href="/giochi">Tutti i giochi, con visite e giocatori online</a></p>
<h2>I canali ufficiali</h2>
<ul>${CANALI.map(([n, u]) => `<li><a href="${u}" rel="me">${n}</a></li>`).join("")}<li><a href="https://discord.gg/9peNtKxvCc">Server Discord</a></li><li><a href="https://www.roblox.com/it/communities/913728039/">Gruppo Roblox</a></li></ul>
<h2>Contatti</h2>
<p>Email: <a href="mailto:info@supertanogames.com">info@supertanogames.com</a></p></section>`, "stretto") },

  { path: "/contattaci", title: "Contattaci" + S, description: "Scrivi a T Interactive Studios per domande sui giochi, il bot Discord, i siti web o altro.",
    main: pagina("Contattaci", "Domande, problemi o idee: scrivici e ti rispondiamo via email.", `<form class="maker panel" data-oggetto="Contatto dal sito">
  <div class="two">
    <label class="name">Nome<input name="nome" maxlength="60" autocomplete="name" required></label>
    <label class="name">Email<input name="email" type="email" maxlength="80" autocomplete="email" required></label>
  </div>
  <label class="name">Argomento<select name="argomento"><option>Giochi</option><option>Bot Discord</option><option>Siti web</option><option>T Chat</option><option>Il mio profilo</option><option>Altro</option></select></label>
  <label class="name">Cosa vuoi dirci?<textarea name="messaggio" rows="6" maxlength="1500" required></textarea></label>
  ${consenso}${trappola}
  ${invia}
</form>
<section class="testo"><h2>Preferisci un altro modo?</h2>
<p>Email: <a href="mailto:info@supertanogames.com">info@supertanogames.com</a></p>
<p>Community: <a href="https://discord.gg/9peNtKxvCc">server Discord</a></p></section>`, "stretto") },

  { path: "/lavora-con-noi", title: "Lavora con noi" + S, description: "Candidati per aiutare T Interactive Studios con giochi, grafica, musica o test.",
    main: pagina("Lavora con noi", "Sai costruire, disegnare, comporre o trovare bug? Raccontaci cosa ti piace fare.", `<form class="maker panel" data-oggetto="Candidatura">
  <div class="two">
    <label class="name">Nome o nickname<input name="nome" maxlength="60" required></label>
    <label class="name">Email<input name="email" type="email" maxlength="80" autocomplete="email" required></label>
  </div>
  <label class="name">Di cosa vuoi occuparti?<select name="ruolo"><option>Costruzione su Roblox</option><option>Programmazione</option><option>Grafica</option><option>Musica e suoni</option><option>Test dei giochi</option><option>Community e Discord</option></select></label>
  <label class="name">Link a qualcosa che hai fatto (facoltativo)<input name="link" type="url" maxlength="200" placeholder="https://"></label>
  <label class="name">Parlaci di te<textarea name="messaggio" rows="6" maxlength="1500" required></textarea></label>
  <label class="ok"><input type="checkbox" name="consenso" required><span>Ho letto l'<a href="/privacy">informativa sulla privacy</a> e, se ho meno di 18 anni, un genitore sa che sto scrivendo. L'invio passa da Web3Forms.</span></label>${trappola}
  ${invia}
</form>`, "stretto") },

  { path: "/tchat", title: "Tchat Beta (T Chat), assistente AI in italiano" + S, description: "Tchat Beta, o T Chat, è l'assistente AI in italiano di T Interactive Studios: risponde alle domande, crea immagini e file, cerca notizie e meteo.",
    main: pagina("Tchat Beta", "L'assistente AI in italiano di T Interactive Studios, nel browser e su Android.", `<div class="riga"><a class="btn black" href="https://tchat.supertanogames.com/">Apri Tchat Beta</a></div>
<section class="testo"><h2>Che cos'è Tchat</h2>
<p>Tchat, scritto anche T Chat, è l'intelligenza artificiale creata da <a href="/supertano13">Supertano13</a> e T Interactive Studios. È in versione beta: funziona già, ma continuiamo a migliorarla.</p>
<h2>Cosa può fare</h2>
<ul>
<li>Rispondere alle tue domande in italiano</li>
<li>Creare immagini e file</li>
<li>Cercare le ultime notizie, il meteo di una città e gli orari dei mezzi</li>
<li>Fare calcoli, cambiare valuta, prendere note e impostare promemoria</li>
</ul>
<h2>Come si usa</h2>
<p>Apri <a href="https://tchat.supertanogames.com/">tchat.supertanogames.com</a> e scrivi il tuo messaggio. Se accedi con Google, puoi salvare e rivedere le conversazioni. L'app per Android si scarica dalla stessa pagina.</p>
<p>Hai trovato un problema? <a href="/contattaci">Scrivici</a>.</p></section>`, "stretto") },

  { path: "/live", title: "Live" + S, description: "Guarda la diretta Twitch di Supertano13 direttamente dal sito e trova i video e gli altri canali ufficiali: YouTube e TikTok.", scripts: ["/live.js"],
    main: pagina("Live", "La diretta va in onda su Twitch. Se il canale è spento, trovi i video su YouTube.", `<div class="schermo" id="schermo"><p>Il video viene caricato da Twitch, che può usare i propri cookie.</p><button class="btn white" id="avvia" type="button">Guarda la diretta</button></div>
<div class="riga"><a class="btn black" href="https://www.twitch.tv/supertano13">Apri Twitch</a><a class="btn mist" href="https://www.youtube.com/@supertano13">Video su YouTube</a><a class="btn mist" href="https://www.tiktok.com/@supertano13">TikTok</a></div>`) },

  { path: "/gioca", title: "Gioca nel browser" + S, description: "Gioca gratis nel browser a Space Dodge, Pacman e T-Rex: nessuna installazione, funzionano su PC e telefono. I mini giochi di T Interactive Studios.", scripts: ["/gioca.js"],
    main: pagina("Gioca", "I giochi del nostro primo sito, da giocare subito senza installare niente.", [
      gioco("space-dodge", "Space Dodge", "Schiva gli ostacoli finché puoi. Muoviti con le frecce, o tieni premuto un lato dello schermo.", [["Facile", "facile"], ["Hard", "hard"], ["Impossibile", "impossibile"]]),
      gioco("pacman", "Pacman", "Mangia tutti i puntini e scappa dai fantasmi. Usa le frecce, o scorri con il dito. N inizia una partita, P mette in pausa, S toglie i suoni.", [["Gioca"]], `Basato sul <a href="https://github.com/daleharvey/pacman">Pacman di Dale Harvey</a>.`),
      gioco("t-rex", "T-Rex", "Salta i cactus con la barra spaziatrice, la freccia su o un tocco.", [["Gioca"]], "Basato sul gioco del dinosauro di Chromium."),
    ].join("\n")) },

  { path: "/timer", title: "Conto alla rovescia" + S, description: "Crea un conto alla rovescia per la fine della scuola, un evento o un compleanno e condividilo con un link.", scripts: ["/timer.js"],
    main: pagina("Timer", "Quanto manca? Scegli una data e condividi il conto alla rovescia.", `<form class="maker panel" id="nuovo">
  <div class="two"><label class="name">Che cosa aspetti?<input id="t-nome" maxlength="40" placeholder="Es. Fine della scuola" required></label>
  <label class="name">Quando<input id="t-data" type="datetime-local" required></label></div>
  <button class="btn black">Aggiungi il timer</button>
</form>
<p class="stato" id="t-stato" role="status"></p>
<ul class="lista eventi" id="timer"></ul>
<p class="nota">I timer restano salvati solo in questo browser.</p>`) },

  { path: "/scarica", title: "Scarica" + S, description: "Scarica i programmi di T Interactive Studios per Windows: Parkoure 2D, il nostro gioco di parkour in due dimensioni, e T Browser, il browser dello studio.",
    main: pagina("Scarica", "I nostri programmi per Windows.", `<ul class="lista eventi">
<li class="carta"><img src="/img/parkour.webp" alt=""><h3>Parkoure 2D</h3><p>La prima versione del nostro gioco di parkour in due dimensioni, per Windows a 64 bit.</p><div class="riga"><a class="btn black" href="https://www.dropbox.com/scl/fo/v2kjwdvceybxjh2wmc0hu/AHbtbS_QZIslUEfMKyKUACY?rlkey=hbxurutdf9s4soogtfggxxrl9&amp;st=rz4cgnam&amp;dl=1">Scarica</a><a class="btn white" href="https://supertano13.itch.io/parkure-2d">Pagina itch.io</a></div></li>
<li class="carta"><h3>T Browser</h3><p>Il browser dello studio, da installare su Windows.</p><a class="btn black" href="https://www.dropbox.com/scl/fi/ysyfg49wmwujciqcaq8wh/TBrowser-Installer.exe?rlkey=nqduiiws3xi0mnb4za08hu8fd&amp;st=yab3eza0&amp;dl=1">Scarica</a></li>
</ul>`) },

  { path: "/dona", title: "Sostienici" + S, description: "Sostieni i giochi di supertano13 con PayPal, Revolut o SumUp.",
    main: pagina("Sostienici", "I giochi restano gratis. Se ti piacciono, puoi aiutarci a farne altri.", `<div class="riga">
<a class="btn black" href="https://tchat.supertanogames.com/static/donazioni.html">PayPal</a><a class="btn sky" href="https://revolut.me/supertano">Revolut</a><a class="btn mist" href="https://pay.sumup.com/r/s/QL4XQN4T">SumUp</a></div>
<p class="nota" style="margin-top:28px">Il pagamento avviene sul sito del servizio scelto. Se hai meno di 18 anni, chiedi prima a un genitore.</p>`) },

  { path: "/accedi", title: "Accedi" + S, description: "Accedi o crea il tuo profilo su supertanogames.com.", modules: ["/js/accedi.js"],
    main: pagina("Accedi", "Con un profilo puoi comparire nella community, se vuoi.", `<div class="panel" id="area">
  <div class="linguette" id="linguette"><button class="btn white small" type="button" data-modo="accedi" aria-pressed="true">Accedi</button><button class="btn white small" type="button" data-modo="registrati" aria-pressed="false">Registrati</button></div>
  <form class="maker" id="modulo">
    <label class="name" data-solo="registrati" hidden>Nickname pubblico<input id="nick" minlength="3" maxlength="20" autocomplete="off"><span class="nota">Non usare il tuo nome vero.</span></label>
    <label class="name" data-solo="accedi registrati dimenticata">Email<input id="mail" type="email" autocomplete="email" required></label>
    <label class="name" data-solo="accedi registrati nuova">Password<input id="pass" type="password" minlength="8" autocomplete="current-password" required></label>
    <label class="ok" data-solo="registrati" hidden><input type="checkbox" id="eta"><span>Ho almeno 14 anni, oppure un genitore mi ha dato il permesso. Ho letto l'<a href="/privacy">informativa sulla privacy</a>.</span></label>
    <button class="btn black" id="vai">Accedi</button>
  </form>
  <button class="btn white" id="google" type="button" hidden>Continua con Google</button>
  <button class="btn white small" id="persa" type="button">Password dimenticata</button>
  <p class="stato" id="stato" role="status"></p>
</div>
<p class="nota" style="margin-top:20px">Gli account del vecchio sito sono separati: qui serve una nuova registrazione. Il vecchio accesso resta su <a href="https://wix.supertanogames.com/">wix.supertanogames.com</a>.</p>`, "stretto") },

  { path: "/account", title: "Il tuo profilo" + S, description: "Modifica il tuo profilo.", modules: ["/js/account.js"], noindex: true,
    main: pagina("Il tuo profilo", "Scegli tu cosa mostrare alla community.", `<p class="stato" id="stato" role="status">Caricamento…</p>
<section id="anteprima" hidden><div id="carta"></div></section>
<section class="panel" id="immagini" hidden>
  <div><h2 class="titoletto">Foto profilo</h2><p class="nota" id="regole">PNG o JPG. Evita foto del tuo viso o di altre persone: chiunque può vederla.</p>
  <div class="riga"><label class="btn black small carica">Carica foto<input type="file" data-tipo="foto" accept=".png,.jpg,.jpeg,image/png,image/jpeg"></label><button class="btn white small" type="button" data-togli="foto" hidden>Togli foto</button></div></div>
  <div data-admin hidden><h2 class="titoletto">Banner</h2><p class="nota">PNG, JPG o GIF (fino a 10 MB). Rende meglio se è largo tre volte l'altezza.</p>
  <div class="riga"><label class="btn black small carica">Carica banner<input type="file" data-tipo="banner" accept=".png,.jpg,.jpeg,.gif,image/png,image/jpeg,image/gif"></label><button class="btn white small" type="button" data-togli="banner" hidden>Togli banner</button></div></div>
  <p class="stato" id="stato-foto" role="status"></p>
</section>
<form class="maker panel" id="profilo" hidden>
  <label class="name">Nickname<input id="nick" minlength="3" maxlength="20" autocomplete="off" required><span class="nota">Non usare il tuo nome vero.</span></label>
  <label class="name">Qualcosa su di te (facoltativo)<textarea id="bio" rows="3" maxlength="140"></textarea><span class="nota">Niente indirizzo, scuola o telefono: chiunque può leggerlo.</span></label>
  <fieldset><legend>Avatar</legend><div class="scelte" id="avatar"></div></fieldset>
  <fieldset><legend>Colore dell'avatar</legend><div class="scelte" id="colori"></div></fieldset>
  <fieldset><legend>Colore tema</legend><p class="nota">Colora la tua carta: sfondo, bordo e collegamenti.</p><div class="scelte" id="temi"></div></fieldset>
  <label class="name">Gioco preferito<select id="gioco"></select></label>
  <label class="ok"><input type="checkbox" id="pubblico"><span>Mostra il mio profilo nella pagina <a href="/profili">Profili</a>.</span></label>
  <div class="opzioni" data-admin hidden>
    <h2 class="titoletto">Opzioni admin</h2>
    <div class="two"><label class="name">Font del nome<select id="x-font"></select></label><label class="name">Effetto del nome<select id="x-nome"></select></label></div>
    <div class="two"><label class="name">Cornice della foto<select id="x-cornice"></select></label><label class="name">Effetto della carta<select id="x-carta"></select></label></div>
    <label class="name">Sfondo della carta<select id="x-sfondo"></select></label>
    <fieldset><legend>Badge</legend><div class="chips" id="x-badge"></div></fieldset>
    <fieldset><legend>Collegamenti</legend><p class="nota">Fino a 4, con indirizzo https.</p><div id="x-link"></div></fieldset>
  </div>
  <button class="btn black">Salva</button>
</form>
<div class="riga" id="azioni" hidden><button class="btn mist" id="esci" type="button">Esci</button><button class="btn rosso" id="elimina" type="button">Elimina account</button></div>`, "stretto") },

  { path: "/privacy", title: "Privacy" + S, description: "Quali dati usa supertanogames.com e come puoi cancellarli.",
    main: pagina("Privacy", "Quali dati usiamo su questo sito e perché.", `<div class="testo">
<h2>Account e profilo</h2><p>Se ti registri salviamo email, password in forma cifrata, nickname e ciò che scrivi nel profilo. Servono a farti accedere e a mostrare il profilo. Il servizio è gestito da Netlify. Se scegli Google, riceviamo da Google email e nome.</p>
<p>La foto profilo è salvata su Netlify. Dalle foto PNG e JPG togliamo i dati nascosti, come la posizione. Chi ha il link diretto può aprire una foto anche se il profilo è privato. Togliendola o eliminando l'account la cancelliamo; una copia temporanea può restare visibile per qualche minuto.</p>
<p>Il profilo è privato finché non decidi di renderlo pubblico. Email e nome di Google non vengono mai mostrati.</p>
<h2>Moduli</h2><p>Quello che scrivi nei moduli ci arriva via email tramite Web3Forms. Lo usiamo solo per risponderti.</p>
<h2>Altri servizi</h2><p>Il sito è ospitato da Netlify, che tratta dati tecnici come l'indirizzo IP. Le immagini dei giochi arrivano da Roblox e quelle degli eventi da Wix. Il video di Twitch parte solo se lo avvii tu.</p>
<h2>Minori</h2><p>Per registrarti devi avere almeno 14 anni oppure il permesso di un genitore.</p>
<h2>I tuoi diritti</h2><p>Puoi modificare o eliminare l'account dalla <a href="/account">pagina del profilo</a>. Per vedere, correggere o cancellare altri dati scrivi a <a href="mailto:info@supertanogames.com">info@supertanogames.com</a>.</p>
<h2>Bot Discord</h2><p>Per il bot vale l'<a href="https://supertano013.wixsite.com/supertano13/informativa-sulla-privacy">informativa del bot</a>.</p></div>`) },

  { path: "/cookie", title: "Cookie" + S, description: "Cookie e memoria del browser usati da supertanogames.com.",
    main: pagina("Cookie", "Usiamo solo ciò che serve a far funzionare il sito.", `<div class="testo">
<h2>Accesso</h2><p>Quando accedi, due cookie tecnici (nf_jwt e nf_refresh) ti tengono collegato. Senza accesso non vengono creati.</p>
<h2>Memoria del browser</h2><p>La scelta dei suoni di Pacman, i timer e la bozza della richiesta di un sito restano nel tuo browser. Puoi cancellarli dalle sue impostazioni.</p>
<h2>Servizi esterni</h2><p>Il video della pagina Live viene caricato da Twitch solo quando lo avvii: da quel momento Twitch può usare i propri cookie.</p>
<p>Non usiamo cookie pubblicitari.</p></div>`) },
];
