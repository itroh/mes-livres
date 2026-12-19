// Chercher, filtrer et trier la liste (US-10, DEC-23).
import { normal } from "./ajout.ts";

type LivreListe = {
  titre: string; auteur: string | null; ajoute_le: string;
  lieu: string | null; pret_sens: "a" | "par" | null; pret_nom: string | null;
};
export type Tri = "titre" | "auteur" | "date";
export type Filtres = { pret: "" | "non" | "a" | "par"; personne: string; lieu: string };
export const SANS_FILTRE: Filtres = { pret: "", personne: "", lieu: "" };

/** Le nom de famille, pour le tri par auteur : le dernier mot. shortcut: se trompe sur « Le Clézio » ou plusieurs auteurs ; accepté par Hortense. */
export const nomDeFamille = (auteur: string | null) => normal(auteur).split(" ").at(-1) ?? "";

/** La recherche porte sur le titre et l'auteur, sans majuscules ni accents ; les filtres sur le prêt, la personne et le lieu. */
export function filtrer<L extends LivreListe>(livres: L[], recherche: string, f: Filtres): L[] {
  const mot = normal(recherche);
  return livres.filter(
    (l) =>
      (!mot || normal(l.titre).includes(mot) || normal(l.auteur).includes(mot)) &&
      (!f.pret || (f.pret === "non" ? !l.pret_sens : l.pret_sens === f.pret)) &&
      (!f.personne || l.pret_nom === f.personne) &&
      (!f.lieu || l.lieu === f.lieu),
  );
}

// Un seul comparateur pour tout le tri : localeCompare en recrée un à chaque comparaison.
const compare = new Intl.Collator("fr", { sensitivity: "base" }).compare;

/** Par titre, par nom d'auteur (les auteurs inconnus à la fin), ou du plus récent au plus ancien ajout. */
export function trier<L extends LivreListe>(livres: L[], tri: Tri): L[] {
  const copie = [...livres];
  if (tri === "titre") return copie.sort((a, b) => compare(a.titre, b.titre));
  if (tri === "auteur")
    return copie.sort((a, b) => (!a.auteur ? 1 : 0) - (!b.auteur ? 1 : 0) || compare(nomDeFamille(a.auteur), nomDeFamille(b.auteur)) || compare(a.titre, b.titre));
  return copie.sort((a, b) => b.ajoute_le.localeCompare(a.ajoute_le));
}
