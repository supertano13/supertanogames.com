export const SITE = "https://supertanogames.com";
export const WIX = "https://supertano013.wixsite.com/supertano13";
export const NAME = "Supertano¹³'s Games";
export const DESCRIPTION =
  "Sito ufficiale di Supertano¹³ (T Interactive Studios): giochi Roblox, giochi da scaricare, eventi, live e l'assistente AI T Chat.";
export const EMAIL = "info@supertanogames.com";

export const ROBLOX_GROUP = "913728039";
export const ROBLOX_USER = "7334959934";

export const PROJECTS = [
  { name: "T Chat", url: "https://tchat.supertanogames.com/", text: "l'assistente AI di Supertano¹³, in beta" },
  { name: "T Interactive Studios", url: "https://sites.supertanogames.com/", text: "siti web su misura, con anteprima dal vivo e modulo di richiesta" },
];

export const SOCIAL = [
  { name: "YouTube", url: "https://www.youtube.com/@supertano13" },
  { name: "Twitch", url: "https://www.twitch.tv/supertano13" },
  { name: "TikTok", url: "https://www.tiktok.com/@supertano13" },
  { name: "X", url: "https://x.com/supertano13" },
  { name: "Discord", url: "https://discord.gg/9peNtKxvCc" },
  { name: "Gruppo Roblox", url: "https://www.roblox.com/it/communities/913728039/" },
  { name: "itch.io", url: "https://supertano13.itch.io/" },
];

/** Titoli leggibili; le pagine nuove usano lo slug come titolo. */
export const TITLES: Record<string, string> = {
  home: "Home",
  contattaci: "Contattaci",
  "event-list": "Eventi in programma",
  live: "Live in corso",
  "unreal-engine-epic-games": "Giochi in Unreal Engine",
  dowload: "Scarica Parkoure 2D (prima versione)",
  pacman: "Pacman",
  "t-rex": "T-Rex",
  "terms-discord": "Termini del bot Discord",
  "informativa-sulla-privacy": "Informativa sulla privacy",
  "informativa-sui-cookie": "Informativa sui cookie",
};

/**
 * Pagine Wix da non includere nella versione per le AI.
 */
export const EXCLUDED = [
  /^blank/, /^timer/, /^copia-di/, /^prova/, /^reset/, /^reedem/, /^redeem/, /^log(in|out)/,
  /^refer/, /^loyalty/, /^my-/, /^profile/, /^tchat-emb/, /^solo-desktop/, /^go-online/,
  /^popup/, /^lavora-con-noi/, /^anni-d-oro/,
];
