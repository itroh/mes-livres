// « Compléter la fiche » (DEC-39) : ce qui manque à un livre, et ce qu'une édition du catalogue lui apporte.
// Règle : un champ vide est rempli ; un champ déjà rempli est gardé, et l'écart est dit ; rien n'est écrasé.
import type { Livre } from "./base.ts";
import type { Champ, Notice, Source } from "./fiche.ts";
import { normal } from "./ajout.ts";
import { tome } from "./etagere.ts";

type Complet = Pick<Livre, "isbn" | "auteur" | "editeur" | "annee" | "couverture" | "sources">;
// Dans l'ordre de l'écran ; le titre n'est jamais vide, et celui du catalogue n'est pas plus juste que celui du livre.
const CHAMPS = ["auteur", "editeur", "annee", "isbn", "couverture"] as const;
type ChampComplete = (typeof CHAMPS)[number];
export const NOMS: Record<ChampComplete, string> = { auteur: "Auteur", editeur: "Éditeur", annee: "Année de l'édition", isbn: "ISBN", couverture: "Couverture" };
const MANQUE: Record<ChampComplete, string> = { auteur: "l'auteur", editeur: "l'éditeur", annee: "l'année de l'édition", isbn: "l'ISBN", couverture: "la couverture" };

const valeur = (l: Complet, c: ChampComplete) => (l[c] == null ? "" : String(l[c]).trim());

/** Un titre de série suivi d'un numéro (« Le Cycle des robots 2 ») : le catalogue range souvent le tome sous son propre titre
 *  (« Les Cavernes d'acier »), sans le nom de la série. Au-delà de 30, c'est plutôt un titre (« Fahrenheit 451 »). */
export const titreDeSerie = (titre: string) => { const n = tome(titre); return n !== null && n <= 30; };

/** « Il manque l'année de l'édition et l'ISBN. », ou null quand la fiche est complète. */
export function manques(livre: Complet): string | null {
  const vides = CHAMPS.filter((c) => !valeur(livre, c)).map((c) => MANQUE[c]);
  if (!vides.length) return null;
  return `Il manque ${vides.length > 1 ? `${vides.slice(0, -1).join(", ")} et ${vides.at(-1)}` : vides[0]}.`;
}

export type Apport = {
  gagnes: { champ: ChampComplete; valeur: string }[];
  gardes: { champ: ChampComplete; garde: string; catalogue: string }[];
  /** Ce qu'on enregistre : les champs gagnés et leur source (RM-08). */
  maj: Partial<Pick<Livre, "isbn" | "auteur" | "editeur" | "annee" | "couverture" | "sources">>;
};

/** Ce que la fiche trouvée (une édition, ou la fiche d'un ISBN) apporte au livre. */
export function apport(livre: Complet, trouvee: Notice & { isbn?: string }, sources: Partial<Record<Champ, Source>>): Apport {
  const a: Apport = { gagnes: [], gardes: [], maj: {} };
  const nouvellesSources = { ...(livre.sources ?? {}) };
  for (const champ of CHAMPS) {
    const ici = valeur(livre, champ);
    const la = (trouvee[champ] ?? "").trim();
    if (!la) continue;
    if (!ici) {
      a.gagnes.push({ champ, valeur: la });
      if (champ === "annee") a.maj.annee = Number(la) || null;
      else a.maj[champ] = la;
      if (champ !== "isbn" && sources[champ]) nouvellesSources[champ] = sources[champ];
    } else if (champ !== "couverture" && normal(ici) !== normal(la)) {
      a.gardes.push({ champ, garde: ici, catalogue: la });
    }
  }
  if (a.gagnes.length) a.maj.sources = nouvellesSources;
  return a;
}
