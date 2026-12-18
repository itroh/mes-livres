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

/** Les appels à l'IA permis à une personne sur 24 heures glissantes (DEC-30) : au-delà, la facture n'est plus celle d'un usage normal. */
export const PLAFONDS = { etagere: 20, couverture: 100 } as const;

// shortcut: le compte est lu avant l'appel et la ligne écrite après : des appels simultanés peuvent dépasser un peu le plafond ;
// le plafond de dépense d'Anthropic borne le reste. Passer à une réservation (insert avant l'appel) si un abus apparaît.
/** La réponse 429 à renvoyer si la personne a atteint son plafond d'appels à l'IA, sinon null (comptés dans tokens_ia, DEC-28). */
export async function plafondAtteint({ base, id }: { base: SupabaseClient; id: string }, appel: keyof typeof PLAFONDS): Promise<Response | null> {
  const { count, error } = await base
    .from("tokens_ia")
    .select("id", { count: "exact", head: true })
    .eq("proprietaire", id)
    .eq("appel", appel)
    .gte("le", new Date(Date.now() - 24 * 3600 * 1000).toISOString());
  // Le compte illisible ne bloque pas la personne : le plafond de dépense d'Anthropic reste le dernier garde-fou.
  return !error && (count ?? 0) >= PLAFONDS[appel] ? Response.json({ erreur: "plafond" }, { status: 429 }) : null;
}
