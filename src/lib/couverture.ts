// Lecture d'une photo de couverture par l'IA (DEC-12) : le titre, l'auteur et l'éditeur qu'on y lit, rien de deviné,
// et les quatre coins de la couverture pour la détourer (DEC-14).
import type { Notice } from "./fiche.ts";
import type { Coins } from "./detourage.ts";

export const MODELE_COUVERTURE = "claude-haiku-5-5";

/** La consigne, pour une image de largeur × hauteur pixels (les coins sont rendus dans ce repère). */
export const consigneCouverture = (largeur: number, hauteur: number) => `Tu lis la photo de la couverture d'un livre.
Rends le titre, l'auteur et l'éditeur tels qu'ils sont écrits sur la couverture.
- Plusieurs auteurs : sépare-les par une virgule.
- Un champ que tu ne lis pas avec certitude reste une chaîne vide. N'invente rien, ne complète pas de mémoire.
- Si la photo ne montre pas une couverture de livre, rends des chaînes vides.
- L'image fait ${largeur} × ${hauteur} pixels, origine en haut à gauche. Dans « coins », donne en pixels les quatre coins de la couverture du livre : le bord physique du livre, pas le texte ni l'illustration.
- Nomme les coins selon la couverture lue à l'endroit, pas selon la photo : « haut_gauche » est le coin en haut à gauche quand on lit le titre, même si le livre est couché ou à l'envers sur la photo.`;

const point = { type: "object", properties: { x: { type: "integer" }, y: { type: "integer" } }, required: ["x", "y"], additionalProperties: false } as const;

export const SCHEMA_COUVERTURE = {
  type: "object",
  properties: {
    titre: { type: "string" },
    auteur: { type: "string" },
    editeur: { type: "string" },
    coins: {
      type: "object",
      properties: { haut_gauche: point, haut_droit: point, bas_droit: point, bas_gauche: point },
      required: ["haut_gauche", "haut_droit", "bas_droit", "bas_gauche"],
      additionalProperties: false,
    },
  },
  required: ["titre", "auteur", "editeur", "coins"],
  additionalProperties: false,
} as const;

/** Les coins rendus par l'IA, s'ils ont la bonne forme (leur vraisemblance se vérifie avec coinsValides). */
export function lireCoins(brut: unknown): Coins | null {
  const c = (brut as { coins?: Record<string, { x?: unknown; y?: unknown }> } | null)?.coins;
  if (!c) return null;
  const noms = ["haut_gauche", "haut_droit", "bas_droit", "bas_gauche"] as const;
  return noms.every((n) => typeof c[n]?.x === "number" && typeof c[n]?.y === "number") ? (c as unknown as Coins) : null;
}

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
