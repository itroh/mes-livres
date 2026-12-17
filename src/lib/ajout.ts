// Ce qu'on enregistre quand un livre est confirmé : la mesure des sources (RM-08) et la détection des doublons (RM-01).
import type { Champ, Notice, Source } from "./fiche.ts";

export const CHAMPS_SAISIS = ["titre", "auteur", "editeur", "annee"] as const satisfies readonly Champ[];

/**
 * RM-08 : la source de chaque champ gardé tel quel ; « manuel » pour un champ rempli ou modifié par l'utilisateur.
 * Manquant : vide dans la fiche proposée, rempli par l'utilisateur. Corrigé : donné par une source, puis modifié.
 */
export function mesurer(proposee: Notice, sources: Partial<Record<Champ, Source>>, saisie: Notice) {
  const sourcesFinales: Partial<Record<Champ, Source | "manuel">> = {};
  const champs_manquants: Champ[] = [];
  const champs_corriges: Champ[] = [];
  for (const champ of CHAMPS_SAISIS) {
    const avant = (proposee[champ] ?? "").trim();
    const apres = (saisie[champ] ?? "").trim();
    if (avant === apres) {
      if (apres && sources[champ]) sourcesFinales[champ] = sources[champ];
    } else {
      (avant ? champs_corriges : champs_manquants).push(champ);
      if (apres) sourcesFinales[champ] = "manuel";
    }
  }
  if (proposee.couverture && sources.couverture) sourcesFinales.couverture = sources.couverture;
  return { sources: sourcesFinales, champs_manquants, champs_corriges };
}

// RM-01 : on compare sans majuscules ni accents.
const normal = (s: string | null | undefined) => (s ?? "").normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().replace(/\s+/g, " ").trim();

type LivreConnu = { titre: string; auteur: string | null; annee: number | null };

/** Le message de doublon à afficher, ou null. Un doublon est signalé, jamais bloqué (RM-01). */
export function messageDoublon(livres: LivreConnu[], titre: string, auteur: string, annee: string): string | null {
  const memes = livres.filter((l) => normal(l.titre) === normal(titre) && normal(l.auteur) === normal(auteur));
  if (!memes.length) return null;
  const autre = memes.find((l) => l.annee && annee && String(l.annee) !== annee.trim());
  if (autre && !memes.some((l) => String(l.annee) === annee.trim())) {
    return `Vous avez déjà ce livre dans une autre édition (${autre.annee}). Ajouter celle de ${annee.trim()} ?`;
  }
  return "Ce livre est déjà dans votre bibliothèque. L'ajouter quand même ?";
}
