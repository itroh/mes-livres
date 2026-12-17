// Côté serveur seulement (Cloudflare Functions) : la clé secrète de Supabase ne va jamais dans le navigateur.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export type EnvSupabase = { SUPABASE_URL: string; SUPABASE_SECRET_KEY: string };

/**
 * Le client Supabase du serveur si la requête vient d'une personne connectée, sinon la réponse 401 à renvoyer.
 * Sans ce contrôle, n'importe qui ferait travailler les sources et l'IA à nos frais.
 */
export async function verifierSession(request: Request, env: EnvSupabase): Promise<SupabaseClient | Response> {
  const nonConnecte = Response.json({ erreur: "non_connecte" }, { status: 401 });
  const jeton = request.headers.get("Authorization")?.replace(/^Bearer /, "");
  if (!jeton) return nonConnecte;
  const base = createClient(env.SUPABASE_URL, env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } });
  const { error } = await base.auth.getUser(jeton);
  return error ? nonConnecte : base;
}
