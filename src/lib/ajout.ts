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

// RM-01 : on compare sans majuscules ni accents ; « œ » et « æ » ne sont pas des accents, on les écrit « oe » et « ae ».
export const normal = (s: string | null | undefined) => (s ?? "").replace(/œ/gi, "oe").replace(/æ/gi, "ae").normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().replace(/\s+/g, " ").trim();

type LivreConnu = { titre: string; auteur: string | null; annee: number | null };

/** Le message de doublon à afficher, ou null. Un doublon est signalé, jamais bloqué (RM-01). */
/** Le message d'un doublon (RM-01) : un titre court, en gras, qui tient sur une ligne, puis ce qu'on peut faire (DEC-33, DEC-34). */
export function messageDoublon(livres: LivreConnu[], titre: string, auteur: string, annee: string): { quoi: string; suite: string } | null {
  const memes = livres.filter((l) => normal(l.titre) === normal(titre) && normal(l.auteur) === normal(auteur));
  if (!memes.length) return null;
  const autre = memes.find((l) => l.annee && annee && String(l.annee) !== annee.trim());
  if (autre && !memes.some((l) => String(l.annee) === annee.trim())) {
    return { quoi: `Édition ${autre.annee} déjà présente`, suite: `Vous pouvez ajouter celle de ${annee.trim()}.` };
  }
  return { quoi: "Déjà dans votre bibliothèque", suite: "Vous pouvez l'ajouter quand même." };
}

/** RM-01 : deux livres sont le même livre s'ils ont le même titre et le même auteur, sans majuscules ni accents. */
export const memeLivre = (a: { titre: string; auteur: string | null }, b: { titre: string; auteur: string | null }) =>
  normal(a.titre) === normal(b.titre) && normal(a.auteur) === normal(b.auteur);

type Enregistre = Partial<Record<(typeof CHAMPS_SAISIS)[number], string | number | null>> & {
  sources: Partial<Record<Champ, Source | "manuel">> | null;
  champs_corriges: string[] | null;
};

/**
 * RM-08, sur la fiche d'un livre (US-08) : un champ modifié prend la source « manuel », un champ vidé perd la sienne.
 * Un champ qui venait d'une source (pas « manuel ») et qu'on modifie compte parmi les champs corrigés.
 */
export function mesurerModification(livre: Enregistre, saisie: Notice) {
  const sources = { ...(livre.sources ?? {}) };
  const champs_corriges = new Set(livre.champs_corriges ?? []);
  for (const champ of CHAMPS_SAISIS) {
    const avant = String(livre[champ] ?? "").trim();
    const apres = (saisie[champ] ?? "").trim();
    if (avant === apres) continue;
    const venaitDUneSource = avant && sources[champ] && sources[champ] !== "manuel";
    if (venaitDUneSource) champs_corriges.add(champ);
    if (apres) sources[champ] = "manuel";
    else delete sources[champ];
  }
  return { sources, champs_corriges: [...champs_corriges] };
}

export type SaisieLieuPret = { lieu: string; sens: "" | "a" | "par"; nom: string };

/** RM-11 et RM-03 : ce qu'on enregistre. Un prêt sans nom n'est pas un prêt, un nom sans prêt n'est rien. */
export function lieuEtPret({ lieu, sens, nom }: SaisieLieuPret) {
  const qui = nom.trim();
  return { lieu: lieu.trim() || null, pret_sens: sens && qui ? sens : null, pret_nom: sens && qui ? qui : null };
}

/** Les valeurs déjà saisies, sans doublon, pour l'aide à la saisie (datalist). */
export const dejaSaisis = (valeurs: (string | null)[]) =>
  [...new Set(valeurs.map((v) => v?.trim()).filter((v): v is string => !!v))].sort((a, b) => a.localeCompare(b, "fr"));
