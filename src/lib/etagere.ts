// La photo d'étagère (V2, DEC-26, DEC-27) : la consigne envoyée à l'IA, le nettoyage de sa réponse,
// et la vérification de chaque livre lu dans le catalogue de la BnF. Partagé par l'appli, le serveur et les scripts de test.
import { lireUnimarc, type Notice } from "./fiche.ts";

export const MODELE_ETAGERE = "claude-sonnet-5-5";

/** La taille à laquelle Claude verrait l'image (2 576 px de côté, 4 784 jetons visuels au plus) : on l'envoie déjà à cette taille,
 * pour que les cadres rendus soient en pixels de l'image envoyée. */
export function tailleEnvoi(l: number, h: number, cote = 2576, jetons = 4784): [number, number] {
  const tient = (w: number, y: number) =>
    Math.ceil(w / 28) * 28 <= cote && Math.ceil(y / 28) * 28 <= cote && Math.ceil(w / 28) * Math.ceil(y / 28) <= jetons;
  if (tient(l, h)) return [l, h];
  if (h > l) return tailleEnvoi(h, l, cote, jetons).reverse() as [number, number];
  let bas = 1, haut = l;
  while (bas + 1 < haut) {
    const m = (bas + haut) >> 1;
    if (tient(m, Math.max(Math.round((m * h) / l), 1))) bas = m;
    else haut = m;
  }
  return [bas, Math.max(Math.round((bas * h) / l), 1)];
}

// RM-07 et DEC-26 : la consigne de référence (EXPLORATION.md), plus la place de chaque tranche.
export const consigneEtagere = (l: number, h: number) => `Tu inventories des livres à partir d'une photo d'étagère.
Règles :
- Ne compte que les livres de l'étagère principale, celle qui est entièrement visible. Ignore les étagères coupées en haut ou en bas de la photo.
- Ignore tout ce qui n'est pas un livre (objets, magazines, cadres, papiers).
- Un livre dont tu ne lis pas le titre est quand même compté, avec le titre « illisible ». N'invente rien, ne complète pas de mémoire.
- Compte aussi les livres couchés à plat sur cette étagère (en pile, posés sur les livres debout ou à côté) : ce sont des livres de l'étagère principale.
- Donne d'abord les livres debout, de gauche à droite, puis les livres couchés, pile par pile de gauche à droite et de haut en bas.
- L'image fait ${l} × ${h} pixels, origine en haut à gauche. Pour chaque livre, « cadre » est le rectangle de sa tranche visible, en pixels : x1, y1 en haut à gauche, x2, y2 en bas à droite.
- Un champ que tu ne lis pas reste une chaîne vide.`;

const nombre = { type: "integer" } as const;
export const SCHEMA_ETAGERE = {
  type: "object",
  properties: {
    livres: {
      type: "array",
      items: {
        type: "object",
        properties: {
          titre: { type: "string" },
          auteur: { type: "string" },
          editeur: { type: "string" },
          cadre: { type: "object", properties: { x1: nombre, y1: nombre, x2: nombre, y2: nombre }, required: ["x1", "y1", "x2", "y2"], additionalProperties: false },
        },
        required: ["titre", "auteur", "editeur", "cadre"],
        additionalProperties: false,
      },
    },
  },
  required: ["livres"],
  additionalProperties: false,
} as const;

export type Cadre = { x1: number; y1: number; x2: number; y2: number };
export type LivreLu = { titre: string; auteur: string; editeur: string; cadre: Cadre };

const propre = (v: unknown) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, 300) : "");
const borne = (v: unknown, max: number) => Math.min(Math.max(Math.round(Number(v) || 0), 0), max);

/** La réponse de l'IA réduite à ce qu'on attend : chaînes nettoyées, cadres ramenés dans l'image ; un livre sans titre est « illisible ». */
export function nettoyerEtagere(brut: unknown, l: number, h: number): LivreLu[] {
  const livres = (brut as { livres?: unknown } | null)?.livres;
  if (!Array.isArray(livres)) return [];
  return livres.slice(0, 300).map((b) => {
    const c = (b?.cadre ?? {}) as Record<string, unknown>;
    const [x1, x2] = [borne(c.x1, l), borne(c.x2, l)].sort((a, z) => a - z);
    const [y1, y2] = [borne(c.y1, h), borne(c.y2, h)].sort((a, z) => a - z);
    return { titre: propre(b?.titre) || "illisible", auteur: propre(b?.auteur), editeur: propre(b?.editeur), cadre: { x1, y1, x2, y2 } };
  });
}

/** DEC-26 : la photo part tournée d'un quart de tour (sens horaire) ; ses cadres reviennent dans la photo à l'endroit, haute de `hauteur` px. */
export const redresserCadre = ({ x1, y1, x2, y2 }: Cadre, hauteur: number): Cadre => ({ x1: y1, y1: hauteur - x2, x2: y2, y2: hauteur - x1 });

/** L'ordre de l'étagère : les livres debout de gauche à droite, puis les livres couchés de haut en bas. */
export function ordonner<T extends { cadre: Cadre }>(livres: T[]): T[] {
  const debout = (c: Cadre) => c.y2 - c.y1 >= c.x2 - c.x1;
  return [
    ...livres.filter((b) => debout(b.cadre)).sort((a, b) => a.cadre.x1 + a.cadre.x2 - b.cadre.x1 - b.cadre.x2),
    ...livres.filter((b) => !debout(b.cadre)).sort((a, b) => a.cadre.y1 - b.cadre.y1),
  ];
}

export const illisible = (t: string | undefined) => !t || /^illisible$/i.test(t.trim());

// --- Rapprocher deux titres ---

const ROMAINS: Record<string, string> = { i: "1", ii: "2", iii: "3", iv: "4", v: "5", vi: "6", vii: "7", viii: "8", ix: "9", x: "10" };
const VIDES = new Set(["le", "la", "les", "l", "de", "des", "du", "d", "et", "a", "au", "en", "un", "une", "tome", "n", "no", "vol"]);

/** Les mots qui comptent d'un titre ou d'un nom : minuscules, sans accents, chiffres romains en chiffres. */
export const mots = (t = "") =>
  t.replace(/œ/gi, "oe").replace(/æ/gi, "ae").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()
    .split(/[^a-z0-9]+/).map((m) => ROMAINS[m] ?? m).filter((m) => m && !VIDES.has(m));

/** Ressemblance de deux titres, de 0 à 1 ; les numéros de tome doivent être les mêmes quand les deux en ont.
 * Un titre court contenu dans le long (« L'Origine » dans « Julius Corentin Acquefacques : L'Origine ») compte, sans trop d'indulgence. */
export function ressemblance(a: string, b: string): number {
  const A = new Set(mots(a)), B = new Set(mots(b));
  const nA = [...A].filter((m) => /^\d+$/.test(m)).join(), nB = [...B].filter((m) => /^\d+$/.test(m)).join();
  if (nA && nB && nA !== nB) return 0;
  const communs = [...A].filter((m) => B.has(m)).length;
  return (communs / Math.min(A.size, B.size || 1)) * (communs / Math.max(A.size, B.size || 1)) ** 0.25;
}

/** Même auteur : un nom de plus de 2 lettres en commun. Référence sans auteur : on ne juge pas. */
export const memeAuteur = (ref = "", lu = "") => !mots(ref).length || mots(ref).some((m) => m.length > 2 && mots(lu).includes(m));

// --- Vérifier un livre lu dans le catalogue de la BnF (DEC-27) ---

// Les mots seuls : guillemets, deux-points et points de suspension casseraient la requête SRU.
const motsSeuls = (t = "") => t.replace(/[^\p{L}\p{N}'’ -]+/gu, " ").replace(/\s+/g, " ").trim();

/** Le titre sans numéro de tome : « Tome 5 », « (2) », « 6. », « N°10 », « 1/2 », chiffres romains en fin de titre. */
export const sansTome = (t: string) =>
  motsSeuls(
    t.replace(/\b(tome|t\.|vol\.?|volume|n°|no)\s*\d+\b/gi, " ")
      .replace(/\(\d+\)|\b\d+\s*\/\s*\d+\b|\b\d+\.(?=\s)|\s\d+$/g, " ")
      .replace(/\s+(I{1,3}|IV|V|VI{0,3}|IX|X)$/, ""),
  );

/** Les requêtes, de la plus précise à la plus large : chaque partie du titre avec l'auteur, puis le titre seul. */
export function requetesCatalogue({ titre, auteur }: { titre: string; auteur?: string }): string[] {
  const premier = motsSeuls(auteur?.split(/,| et | & |\+/)[0]);
  const nom = premier.split(" ").at(-1);
  // Le nom de l'auteur glissé dans le titre (« Peter May - L'Île du serment ») est retiré.
  const sansAuteur = premier ? titre.replace(new RegExp(`${premier}\\s*[-:]?\\s*`, "i"), "") : titre;
  const parties = [titre, sansAuteur, ...sansAuteur.split(/ : | \/ | - |\s\(\d+\)\s|\s\d+\.\s|…|\.\.\./)].map(sansTome).filter((p) => p.length > 1);
  const qs = [...new Set(parties)].map((p) => `bib.title all "${p}"` + (nom ? ` and bib.author all "${nom}"` : ""));
  if (nom) qs.push(`bib.title all "${sansTome(titre)}"`);
  return [...new Set(qs)].slice(0, 4);
}

const sru = (q: string) =>
  `https://catalogue.bnf.fr/api/SRU?version=1.2&operation=searchRetrieve&recordSchema=unimarcXchange&maximumRecords=10&query=${encodeURIComponent(q)}`;
const communs = (a: string, b: string) => { const B = new Set(mots(b)); return new Set(mots(a).filter((m) => B.has(m))).size; };

/** confirme : trouvé au catalogue ; auteur : le titre existe, sous un autre auteur ; serie : la tranche ne donne qu'une série et un numéro ;
 * introuvable : rien au catalogue ; panne : le catalogue n'a pas répondu. */
export type Verdict = { etat: "confirme" | "auteur" | "serie" | "introuvable" | "panne"; notice?: Notice };

export async function verifierLivre(livre: { titre: string; auteur?: string }, f: typeof fetch = fetch): Promise<Verdict> {
  // Un nom de série et un numéro (« Tintin n°18 ») ne disent pas quel livre c'est.
  if (mots(sansTome(livre.titre)).length < 2 && sansTome(livre.titre) !== motsSeuls(livre.titre)) return { etat: "serie" };
  let panne = false, approchant: Notice | undefined;
  for (const q of requetesCatalogue(livre)) {
    const xml = await f(sru(q), { headers: { "User-Agent": "mes-livres" }, signal: AbortSignal.timeout(8000) })
      .then((r) => (r.ok ? r.text() : null)).catch(() => null);
    if (xml === null) { panne = true; break; } // le catalogue ne répond pas : inutile d'attendre 8 s de plus par requête
    for (const n of xml.split("<srw:record>").slice(1).map(lireUnimarc)) {
      const titre = n.titre ?? "";
      if (ressemblance(livre.titre, titre) < 0.5 && ressemblance(sansTome(livre.titre), titre) < 0.5) continue;
      if (communs(livre.titre, titre) < Math.min(2, mots(sansTome(livre.titre)).length)) continue; // « Tintin n°18 » n'est pas « Tintin au Tibet »
      if (!livre.auteur || !n.auteur || memeAuteur(n.auteur, livre.auteur)) return { etat: "confirme", notice: n };
      approchant ??= n;
    }
  }
  if (approchant) return { etat: "auteur", notice: approchant };
  return { etat: panne ? "panne" : "introuvable" };
}
