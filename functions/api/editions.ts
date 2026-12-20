// POST /api/editions : les éditions d'un livre de la bibliothèque au catalogue de la BnF, pour compléter sa fiche (DEC-39),
// pour une personne connectée. Corps : { titre, auteur, editeur } ; rend { editions: [...] }, celle de l'éditeur de la fiche d'abord,
// sans leur couverture (/api/images, demandée ensuite) ; 502 si le catalogue n'a pas répondu.
import { verifierSession, type EnvSupabase } from "../../src/lib/session-serveur.ts";
import { editions } from "../../src/lib/etagere.ts";

const texte = (v: unknown) => (typeof v === "string" ? v.trim().slice(0, 300) : "");

export async function onRequestPost({ request, env }: { request: Request; env: EnvSupabase }): Promise<Response> {
  const base = await verifierSession(request, env);
  if (base instanceof Response) return base;

  const corps = (await request.json().catch(() => null)) as { titre?: unknown; auteur?: unknown; editeur?: unknown } | null;
  const livre = { titre: texte(corps?.titre), auteur: texte(corps?.auteur), editeur: texte(corps?.editeur) };
  if (!livre.titre) return Response.json({ erreur: "requete_invalide" }, { status: 400 });
  const trouvees = await editions(livre);
  return trouvees ? Response.json({ editions: trouvees }) : Response.json({ erreur: "catalogue_indisponible" }, { status: 502 });
}
