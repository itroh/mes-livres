// Dans le navigateur : préparer la photo d'une étagère, la faire lire par le serveur, puis vérifier chaque livre au catalogue (V2, DEC-27).
// La photo reste dans la mémoire du téléphone : elle part à l'IA, n'est rangée nulle part, et disparaît avec l'écran (RM-05).
import { base } from "./base.ts";
import type { Source } from "./fiche.ts";
import { redresserCadre, tailleEnvoi, type LivreLu, type Verdict } from "./etagere.ts";

export type Photo = { url: string; largeur: number; hauteur: number; image: string };

const toile = (l: number, h: number) => Object.assign(document.createElement("canvas"), { width: l, height: h });

/** La photo à l'endroit, réduite à la taille que l'IA lira (son adresse, pour l'afficher), et sa copie tournée d'un quart de tour,
 * en JPEG base64, à envoyer (DEC-26 : les tranches à l'horizontale se lisent un peu mieux). */
export async function preparerPhoto(source: ImageBitmap): Promise<Photo> {
  const [largeur, hauteur] = tailleEnvoi(source.width, source.height);
  const droite = toile(largeur, hauteur);
  droite.getContext("2d")!.drawImage(source, 0, 0, largeur, hauteur);
  const tournee = toile(hauteur, largeur);
  const ctx = tournee.getContext("2d")!;
  ctx.translate(hauteur, 0);
  ctx.rotate(Math.PI / 2);
  ctx.drawImage(droite, 0, 0);
  const blob = await new Promise<Blob | null>((fin) => droite.toBlob(fin, "image/jpeg", 0.85));
  return { url: blob ? URL.createObjectURL(blob) : "", largeur, hauteur, image: tournee.toDataURL("image/jpeg", 0.85).split(",")[1] };
}

const entetes = async () => {
  const { data } = await base.auth.getSession();
  return { Authorization: `Bearer ${data.session?.access_token ?? ""}`, "Content-Type": "application/json" };
};

/** Les livres lus sur la photo, cadres ramenés dans la photo à l'endroit ; sinon le message à afficher. */
export async function lireEtagere(photo: Photo, signal: AbortSignal): Promise<LivreLu[] | string> {
  const rep = await fetch("/api/etagere", {
    method: "POST",
    headers: await entetes(),
    body: JSON.stringify({ image: photo.image, largeur: photo.hauteur, hauteur: photo.largeur }),
    signal,
  }).catch(() => null);
  if (signal.aborted) return "";
  if (!rep?.ok) {
    if (rep?.status === 429) return "Vous avez atteint la limite de lectures par l'IA pour aujourd'hui. Réessayez demain.";
    return rep?.status === 401
      ? "Votre session a expiré. Reconnectez-vous, puis réessayez."
      : "La photo n'a pas pu être lue. Vérifiez votre connexion, puis réessayez.";
  }
  const livres: LivreLu[] | undefined = (await rep.json().catch(() => null))?.livres;
  if (!Array.isArray(livres)) return "La photo n'a pas pu être lue. Vérifiez votre connexion, puis réessayez.";
  return livres.map((l) => ({ ...l, cadre: redresserCadre(l.cadre, photo.hauteur) }));
}

/** Le verdict du catalogue pour chaque livre, dans l'ordre ; « panne » pour ceux dont le lot n'a pas abouti. */
export async function verifierLivres(livres: { titre: string; auteur: string }[]): Promise<Verdict[]> {
  const PAR_APPEL = 8; // la limite de functions/api/verifier.ts
  const lots = Array.from({ length: Math.ceil(livres.length / PAR_APPEL) }, (_, i) => livres.slice(i * PAR_APPEL, (i + 1) * PAR_APPEL));
  const headers = await entetes();
  const reponses = await Promise.all(
    lots.map(async (lot) => {
      const rep = await fetch("/api/verifier", { method: "POST", headers, body: JSON.stringify({ livres: lot }) }).catch(() => null);
      const verdicts: Verdict[] | undefined = rep?.ok ? (await rep.json().catch(() => null))?.verdicts : undefined;
      return verdicts ?? lot.map((): Verdict => ({ etat: "panne" }));
    }),
  );
  return reponses.flat();
}

/** DEC-38 : la couverture des livres confirmés, cherchée en fond une fois la liste affichée. `recue` est appelée pour chaque livre
 * dont l'image est trouvée, avec sa place dans `livres`, au fur et à mesure des lots ; un lot qui échoue laisse ses livres sans image. */
export async function couvrirLivres(
  livres: { titre: string; auteur: string; editeur: string }[],
  recue: (i: number, couverture: { url: string; source: Source }) => void,
): Promise<void> {
  const PAR_APPEL = 3; // la limite de functions/api/couvertures.ts
  const headers = await entetes();
  await Promise.all(
    Array.from({ length: Math.ceil(livres.length / PAR_APPEL) }, async (_, n) => {
      const lot = livres.slice(n * PAR_APPEL, (n + 1) * PAR_APPEL);
      const rep = await fetch("/api/couvertures", { method: "POST", headers, body: JSON.stringify({ livres: lot }) }).catch(() => null);
      const couvertures: ({ url: string; source: Source } | null)[] | undefined = rep?.ok ? (await rep.json().catch(() => null))?.couvertures : undefined;
      couvertures?.forEach((c, j) => c && recue(n * PAR_APPEL + j, c));
    }),
  );
}
