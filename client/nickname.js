export const AVVISO = "Questo nickname appartiene allo staff. Scegline un altro.";
/** Se il server non risponde si va avanti: la pagina Profili rifà comunque il controllo. */
export const libero = (nome) => fetch(`/api/nickname?nome=${encodeURIComponent(nome)}`).then((r) => (r.ok ? r.json() : {})).then((r) => r.libero !== false).catch(() => true);
