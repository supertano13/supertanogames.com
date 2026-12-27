import { admin, getUser, verifyRequestOrigin } from "@netlify/identity";

/** Elimina solo l'account di chi fa la richiesta. */
export default async (req: Request) => {
  try { verifyRequestOrigin(req); } catch { return new Response("Origine non valida", { status: 403 }); }
  const user = await getUser();
  if (!user) return new Response("Accedi prima", { status: 401 });
  await admin.deleteUser(user.id);
  return new Response(null, { status: 204 });
};
export const config = { path: "/api/elimina-account", method: "POST" };
