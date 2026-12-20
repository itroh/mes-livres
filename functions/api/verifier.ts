// POST /api/verifier : cherche dans le catalogue de la BnF les livres lus sur une photo d'étagère (DEC-27), pour une personne connectée.
// Corps : { livres: [{ titre, auteur, editeur }] }, 3 au plus : chaque livre coûte jusqu'à 16 requêtes (vérification, puis couverture, DEC-38),
// et Cloudflare en permet 50 par appel. Rend { verdicts: [{ etat, notice?, couverture? }] }, dans le même ordre. La BnF est interrogée depuis le serveur : depuis le navigateur, son accès n'est pas garanti.
import { verifierSession, type EnvSupabase } from "../../src/lib/session-serveur.ts";
import { REQUETES_PAR_LIVRE, verifierEtCouvrir } from "../../src/lib/etagere.ts";

export const PAR_APPEL = Math.floor(50 / REQUETES_PAR_LIVRE);
const texte = (v: unknown) => (typeof v === "string" ? v.trim().slice(0, 300) : "");

export async function onRequestPost({ request, env }: { request: Request; env: EnvSupabase }): Promise<Response> {
  const base = await verifierSession(request, env);
  if (base instanceof Response) return base;

  const livres = ((await request.json().catch(() => null)) as { livres?: unknown } | null)?.livres;
  if (!Array.isArray(livres) || !livres.length || livres.length > PAR_APPEL) return Response.json({ erreur: "requete_invalide" }, { status: 400 });
  const lus = livres.map((l) => ({ titre: texte(l?.titre), auteur: texte(l?.auteur), editeur: texte(l?.editeur) }));
  if (lus.some((l) => !l.titre)) return Response.json({ erreur: "requete_invalide" }, { status: 400 });
  return Response.json({ verdicts: await Promise.all(lus.map((l) => verifierEtCouvrir(l))) });
}
