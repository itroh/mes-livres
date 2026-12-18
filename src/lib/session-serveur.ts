// Côté serveur seulement (Cloudflare Functions) : la clé secrète de Supabase ne va jamais dans le navigateur.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export type EnvSupabase = { SUPABASE_URL: string; SUPABASE_SECRET_KEY: string };

/**
 * Le client Supabase du serveur et l'id de la personne si la requête vient d'une personne connectée, sinon la réponse 401 à renvoyer.
 * Sans ce contrôle, n'importe qui ferait travailler les sources et l'IA à nos frais.
 */
export async function verifierPersonne(request: Request, env: EnvSupabase): Promise<{ base: SupabaseClient; id: string } | Response> {
  const nonConnecte = Response.json({ erreur: "non_connecte" }, { status: 401 });
  const jeton = request.headers.get("Authorization")?.replace(/^Bearer /, "");
  if (!jeton) return nonConnecte;
  const base = createClient(env.SUPABASE_URL, env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } });
  const { data, error } = await base.auth.getUser(jeton);
  return error || !data.user ? nonConnecte : { base, id: data.user.id };
}

export async function verifierSession(request: Request, env: EnvSupabase): Promise<SupabaseClient | Response> {
  const p = await verifierPersonne(request, env);
  return p instanceof Response ? p : p.base;
}

/** DEC-28 : les tokens d'un appel à l'IA, pour suivre son coût par personne. Un échec d'écriture ne gêne pas l'ajout. */
export async function noterTokens(
  { base, id }: { base: SupabaseClient; id: string },
  appel: "etagere" | "couverture",
  reponse: { model: string; usage: { input_tokens: number; output_tokens: number } },
): Promise<void> {
  await base.from("tokens_ia").insert({
    proprietaire: id,
    appel,
    modele: reponse.model,
    tokens_entree: reponse.usage.input_tokens,
    tokens_sortie: reponse.usage.output_tokens,
  });
}
