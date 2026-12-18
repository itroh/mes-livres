// POST /api/couverture : lit le titre, l'auteur et l'éditeur sur la photo d'une couverture (DEC-12), pour une personne connectée,
// et rend les quatre coins de la couverture pour que le téléphone la détoure (DEC-14).
// Corps : { image: "<JPEG en base64>", largeur, hauteur }. La photo n'est pas gardée ici : elle part à l'IA, puis elle est oubliée.
// Variables de Cloudflare Pages : SUPABASE_URL, et les secrets SUPABASE_SECRET_KEY et ANTHROPIC_API_KEY.
import Anthropic from "@anthropic-ai/sdk";
import { noterTokens, plafondAtteint, verifierPersonne, type EnvSupabase } from "../../src/lib/session-serveur.ts";
import { MODELE_COUVERTURE, SCHEMA_COUVERTURE, consigneCouverture, lireCoins, nettoyerLecture } from "../../src/lib/couverture.ts";
import { coinsValides } from "../../src/lib/detourage.ts";
import { couvertureParTexte, type Source } from "../../src/lib/fiche.ts";

type Contexte = { request: Request; env: EnvSupabase & { ANTHROPIC_API_KEY: string } };

// L'appli réduit la photo à 1200 px avant l'envoi (moins de 500 Ko) : au-delà, la requête n'est pas la nôtre.
const TAILLE_MAX = 2_000_000;
const dimension = (v: unknown) => (Number.isInteger(v) && (v as number) > 0 && (v as number) <= 1200 ? (v as number) : 0);

export async function onRequestPost({ request, env }: Contexte): Promise<Response> {
  const personne = await verifierPersonne(request, env);
  if (personne instanceof Response) return personne;
  // Un corps trop gros est refusé avant d'être lu en mémoire.
  if (Number(request.headers.get("Content-Length")) > TAILLE_MAX + 1000) return Response.json({ erreur: "image_invalide" }, { status: 413 });
  const plafond = await plafondAtteint(personne, "couverture");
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
      model: MODELE_COUVERTURE,
      max_tokens: 2000,
      output_config: { effort: "low", format: { type: "json_schema", schema: SCHEMA_COUVERTURE } },
      messages: [
        {
          role: "user",
          content: [
            { type: "image", source: { type: "base64", media_type: "image/jpeg", data: image } },
            { type: "text", text: consigneCouverture(largeur, hauteur) },
          ],
        },
      ],
    });
    await noterTokens(personne, "couverture", reponse);
    const texte = reponse.stop_reason === "end_turn" ? reponse.content.find((b) => b.type === "text")?.text : undefined;
    let brut: unknown = null;
    try {
      brut = texte ? JSON.parse(texte) : null;
    } catch {}
    const fiche = nettoyerLecture(brut);
    const sources: Partial<Record<keyof typeof fiche, Source>> = {};
    for (const champ of Object.keys(fiche) as (keyof typeof fiche)[]) sources[champ] = "ia";

    // DEC-14 : la photo détourée passe avant le catalogue ; on ne cherche une image que si les coins sont inutilisables.
    const coins = lireCoins(brut);
    // Sans titre lisible, les coins servent quand même : la couverture se détoure, le titre se tape.
    if (coins && coinsValides(coins, largeur, hauteur)) return Response.json({ trouve: !!fiche.titre, fiche, sources, coins });

    // DEC-13 : sinon, une image du catalogue cherchée avec ce qui a été lu, en 8 s au plus.
    const imageCatalogue = await Promise.race([couvertureParTexte(fiche), new Promise<undefined>((fin) => setTimeout(fin, 8000))]);
    if (imageCatalogue) {
      fiche.couverture = imageCatalogue.url;
      sources.couverture = imageCatalogue.source;
    }
    return Response.json({ trouve: !!fiche.titre, fiche, sources });
  } catch (e) {
    if (e instanceof Anthropic.BadRequestError) return Response.json({ erreur: "image_invalide" }, { status: 400 });
    if (e instanceof Anthropic.RateLimitError) return Response.json({ erreur: "trop_de_demandes" }, { status: 503 }); // 429 est réservé au plafond par personne
    return Response.json({ erreur: "lecture_impossible" }, { status: 502 });
  }
}
