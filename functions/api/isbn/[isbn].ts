// GET /api/isbn/<isbn> : la fiche d'un livre (RM-09), pour une personne connectée.
// Lit d'abord le cache fiches_isbn ; sinon interroge les sources et garde la fiche si toutes ont répondu.
// Variables de Cloudflare Pages : SUPABASE_URL, et le secret SUPABASE_SECRET_KEY (jamais dans le navigateur).
import { createClient } from "@supabase/supabase-js";
import { verifierSession, type EnvSupabase } from "../../../src/lib/session-serveur.ts";
import { isbn13, chercherFiche, type Fiche } from "../../../src/lib/fiche.ts";

type Contexte = { request: Request; params: Record<string, string | string[]>; env: EnvSupabase; waitUntil: (p: Promise<unknown>) => void };
type EnCache = Pick<Fiche, "fiche" | "sources">;

export async function onRequestGet({ request, params, env, waitUntil }: Contexte): Promise<Response> {
  const isbn = isbn13(String(params.isbn));
  if (!isbn) return Response.json({ erreur: "isbn_invalide" }, { status: 400 });

  // Server-Timing : la durée de chaque étape, visible dans l'onglet Réseau du navigateur (mesurer avant d'optimiser).
  let depuis = Date.now();
  const temps: string[] = [];
  const noter = (etape: string) => {
    temps.push(`${etape};dur=${Date.now() - depuis}`);
    depuis = Date.now();
  };
  const repondre = (corps: object) => Response.json(corps, { headers: { "Server-Timing": temps.join(", ") } });

  // Seule une personne connectée peut lancer une recherche, et remplir le cache.
  // Le cache est lu pendant que la session est vérifiée (un aller-retour de gagné) ; il n'est rendu qu'à une personne connectée.
  const service = createClient(env.SUPABASE_URL, env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } });
  const [base, { data: cache }] = await Promise.all([
    verifierSession(request, env),
    service.from("fiches_isbn").select("fiche").eq("isbn", isbn).maybeSingle<{ fiche: EnCache }>(),
  ]);
  if (base instanceof Response) return base;
  noter("session-cache");
  if (cache) return repondre({ isbn, trouve: true, ...cache.fiche });

  const { trouve, fiche, sources, complet, durees } = await chercherFiche(isbn);
  noter("sources");
  for (const [source, ms] of Object.entries(durees)) temps.push(`${source};dur=${ms}`);
  // Une source en panne : on rend la fiche sans la garder, pour ne pas figer une fiche incomplète.
  // waitUntil : la fiche part tout de suite, le cache s'écrit après la réponse.
  if (trouve && complet) waitUntil(Promise.resolve(base.from("fiches_isbn").upsert({ isbn, fiche: { fiche, sources } satisfies EnCache })));
  return repondre({ isbn, trouve, fiche, sources });
}
