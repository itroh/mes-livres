// Lecture d'une photo de couverture par l'IA (DEC-12) : le titre, l'auteur et l'éditeur qu'on y lit, rien de deviné.
import type { Notice } from "./fiche.ts";

export const MODELE_COUVERTURE = "claude-haiku-5-5";

export const CONSIGNE_COUVERTURE = `Tu lis la photo de la couverture d'un livre.
Rends le titre, l'auteur et l'éditeur tels qu'ils sont écrits sur la couverture.
- Plusieurs auteurs : sépare-les par une virgule.
- Un champ que tu ne lis pas avec certitude reste une chaîne vide. N'invente rien, ne complète pas de mémoire.
- Si la photo ne montre pas une couverture de livre, rends des chaînes vides.`;

export const SCHEMA_COUVERTURE = {
  type: "object",
  properties: { titre: { type: "string" }, auteur: { type: "string" }, editeur: { type: "string" } },
  required: ["titre", "auteur", "editeur"],
  additionalProperties: false,
} as const;

const propre = (v: unknown) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, 300) : "");

/** Ce que l'IA a rendu, réduit aux champs lus : chaînes nettoyées, vides retirées, longueur bornée. */
export function nettoyerLecture(brut: unknown): Notice {
  const fiche: Notice = {};
  if (!brut || typeof brut !== "object") return fiche;
  for (const champ of ["titre", "auteur", "editeur"] as const) {
    const valeur = propre((brut as Record<string, unknown>)[champ]);
    if (valeur) fiche[champ] = valeur;
  }
  return fiche;
}
