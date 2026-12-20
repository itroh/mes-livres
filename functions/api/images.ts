// POST /api/images : la couverture de chaque édition proposée par « Compléter la fiche » (DEC-39), demandée une fois la liste affichée :
// les sources d'images prennent plusieurs secondes. Corps : { editions: [{ isbn, auteur }] }, 8 au plus ; l'auteur sert à vérifier
// la fiche d'Open Library. Rend { images: [{ url, source } | null] }, dans le même ordre.
import { verifierSession, type EnvSupabase } from "../../src/lib/session-serveur.ts";
import { EDITIONS_MAX, imagesEditions } from "../../src/lib/etagere.ts";
import { isbn13 } from "../../src/lib/fiche.ts";

const texte = (v: unknown) => (typeof v === "string" ? v.trim().slice(0, 300) : "");

export async function onRequestPost({ request, env }: { request: Request; env: EnvSupabase }): Promise<Response> {
  const base = await verifierSession(request, env);
  if (base instanceof Response) return base;

  const eds = ((await request.json().catch(() => null)) as { editions?: unknown } | null)?.editions;
  if (!Array.isArray(eds) || !eds.length || eds.length > EDITIONS_MAX) return Response.json({ erreur: "requete_invalide" }, { status: 400 });
  const lues = eds.map((e) => ({ isbn: isbn13(texte(e?.isbn)) ?? "", auteur: texte(e?.auteur) || undefined }));
  if (lues.some((e) => !e.isbn)) return Response.json({ erreur: "requete_invalide" }, { status: 400 });
  return Response.json({ images: await imagesEditions(lues) });
}
