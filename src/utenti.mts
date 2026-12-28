import { admin } from "@netlify/identity";

export async function utenti() {
  const tutti = [];
  for (let page = 1; page <= 10; page++) {
    const pagina = await admin.listUsers({ page, perPage: 100 });
    tutti.push(...pagina);
    if (pagina.length < 100) break;
  }
  return tutti;
}
