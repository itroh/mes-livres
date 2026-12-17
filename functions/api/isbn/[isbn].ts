// GET /api/isbn/<isbn> : la fiche d'un livre (RM-09), pour une personne connectée.
// Lit d'abord le cache fiches_isbn ; sinon interroge les sources et garde la fiche si toutes ont répondu.
// Variables de Cloudflare Pages : SUPABASE_URL, et le secret SUPABASE_SECRET_KEY (jamais dans le navigateur).
import { verifierSession, type EnvSupabase } from "../../../src/lib/session-serveur.ts";
import { isbn13, chercherFiche, type Fiche } from "../../../src/lib/fiche.ts";

type Contexte = { request: Request; params: Record<string, string | string[]>; env: EnvSupabase };
type EnCache = Pick<Fiche, "fiche" | "sources">;

export async function onRequestGet({ request, params, env }: Contexte): Promise<Response> {
  const isbn = isbn13(String(params.isbn));
  if (!isbn) return Response.json({ erreur: "isbn_invalide" }, { status: 400 });

  // Seule une personne connectée peut lancer une recherche, et remplir le cache.
  const base = await verifierSession(request, env);
  if (base instanceof Response) return base;

  const { data: cache } = await base.from("fiches_isbn").select("fiche").eq("isbn", isbn).maybeSingle<{ fiche: EnCache }>();
  if (cache) return Response.json({ isbn, trouve: true, ...cache.fiche });

  const { trouve, fiche, sources, complet } = await chercherFiche(isbn);
  // Une source en panne : on rend la fiche sans la garder, pour ne pas figer une fiche incomplète.
  if (trouve && complet) await base.from("fiches_isbn").upsert({ isbn, fiche: { fiche, sources } satisfies EnCache });
  return Response.json({ isbn, trouve, fiche, sources });
}
