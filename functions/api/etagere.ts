// POST /api/etagere : lit les livres d'une photo d'étagère (V2, DEC-27), pour une personne connectée.
// Corps : { image: "<JPEG en base64>", largeur, hauteur }, la photo déjà tournée d'un quart de tour par le téléphone (DEC-26).
// Rend { livres: [{ titre, auteur, editeur, cadre }] }, les cadres en pixels de l'image reçue. La photo n'est pas gardée.
// Variables de Cloudflare Pages : SUPABASE_URL, et les secrets SUPABASE_SECRET_KEY et ANTHROPIC_API_KEY.
import Anthropic from "@anthropic-ai/sdk";
import { noterTokens, plafondAtteint, verifierPersonne, type EnvSupabase } from "../../src/lib/session-serveur.ts";
import { MODELE_ETAGERE, SCHEMA_ETAGERE, consigneEtagere, nettoyerEtagere } from "../../src/lib/etagere.ts";

type Contexte = { request: Request; env: EnvSupabase & { ANTHROPIC_API_KEY: string } };

// L'appli envoie au plus 2 576 px de côté en JPEG (1 à 2 Mo en base64) : au-delà, la requête n'est pas la nôtre.
const TAILLE_MAX = 4_000_000;
const dimension = (v: unknown) => (Number.isInteger(v) && (v as number) > 0 && (v as number) <= 2576 ? (v as number) : 0);

export async function onRequestPost({ request, env }: Contexte): Promise<Response> {
  const personne = await verifierPersonne(request, env);
  if (personne instanceof Response) return personne;
  // Un corps trop gros est refusé avant d'être lu en mémoire.
  if (Number(request.headers.get("Content-Length")) > TAILLE_MAX + 1000) return Response.json({ erreur: "image_invalide" }, { status: 413 });
  const plafond = await plafondAtteint(personne, "etagere");
  if (plafond) return plafond;

  const corps = (await request.json().catch(() => null)) as { image?: unknown; largeur?: unknown; hauteur?: unknown } | null;
  const image = corps?.image;
  const largeur = dimension(corps?.largeur);
  const hauteur = dimension(corps?.hauteur);
  if (typeof image !== "string" || !image || image.length > TAILLE_MAX || !largeur || !hauteur) {
    return Response.json({ erreur: "image_invalide" }, { status: 400 });
  }

  const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });
  try {
    const reponse = await client.messages.create({
      model: MODELE_ETAGERE,
      max_tokens: 16000,
      output_config: { effort: "medium", format: { type: "json_schema", schema: SCHEMA_ETAGERE } },
      messages: [
        {
          role: "user",
          content: [
            { type: "image", source: { type: "base64", media_type: "image/jpeg", data: image } },
            { type: "text", text: consigneEtagere(largeur, hauteur) },
          ],
        },
      ],
    });
    await noterTokens(personne, "etagere", reponse);
    const texte = reponse.stop_reason === "end_turn" ? reponse.content.find((b) => b.type === "text")?.text : undefined;
    if (!texte) return Response.json({ erreur: "lecture_impossible" }, { status: 502 });
    return Response.json({ livres: nettoyerEtagere(JSON.parse(texte), largeur, hauteur) });
  } catch (e) {
    if (e instanceof Anthropic.BadRequestError) return Response.json({ erreur: "image_invalide" }, { status: 400 });
    if (e instanceof Anthropic.RateLimitError) return Response.json({ erreur: "trop_de_demandes" }, { status: 503 }); // 429 est réservé au plafond par personne
    return Response.json({ erreur: "lecture_impossible" }, { status: 502 });
  }
}
