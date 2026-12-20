// La photo d'étagère (V2, DEC-26, DEC-27) : la consigne envoyée à l'IA, le nettoyage de sa réponse,
// et la vérification de chaque livre lu dans le catalogue de la BnF. Partagé par l'appli, le serveur et les scripts de test.
import { couvertureBnf, couvertureOpenLibrary, entites, isbnsDesNotices, lireUnimarc, requeteParTexte, type Notice, type Source } from "./fiche.ts";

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

/** Le créateur de la série (rôle 100, « auteur de l'œuvre adaptée ») : Peyo pour « Les Schtroumpfs et la tempête blanche »,
 * écrit et dessiné par d'autres. Il ne compte que pour reconnaître le livre ; l'auteur de la notice reste celui qu'elle donne. */
const createurs = (rec: string) =>
  [...rec.matchAll(/<mxc:datafield tag="70[012]"[^>]*>([\s\S]*?)<\/mxc:datafield>/g)]
    .filter(([, corps]) => /<mxc:subfield code="4">100</.test(corps))
    .map(([, corps]) => corps.match(/<mxc:subfield code="a">([^<]*)</)?.[1] ?? "").join(", ");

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

/** Le nom du premier auteur, pour bib.author : « Isaac Asimov et … » donne « Asimov ». */
const nomAuteur = (auteur?: string) => motsSeuls(auteur?.split(/,| et | & |\+/)[0]).split(" ").at(-1);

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

/** Quand rien n'est trouvé : le titre sans un de ses mots longs, le plus long d'abord. La BnF veut tous les mots du titre ;
 * un mot mal lu sur la tranche (« Yakari et la tuileuse des mers ») suffit à ne rien trouver. */
export function requetesSansUnMot({ titre, auteur }: { titre: string; auteur?: string }, max: number): string[] {
  const motsDuTitre = sansTome(titre).split(" ");
  if (motsDuTitre.length < 3) return [];
  const nom = nomAuteur(auteur);
  return [...new Set(motsDuTitre.filter((m) => m.length >= 5 && !/\d/.test(m)))]
    .sort((a, b) => b.length - a.length).slice(0, max)
    .map((m) => `bib.title all "${motsDuTitre.filter((x) => x !== m).join(" ")}"` + (nom ? ` and bib.author all "${nom}"` : ""));
}

// Seulement les textes imprimés (bib.doctype « a ») : pour Tintin, les vidéos et cassettes repoussaient les albums après la 20e notice.
const sru = (q: string) =>
  `https://catalogue.bnf.fr/api/SRU?version=1.2&operation=searchRetrieve&recordSchema=unimarcXchange&maximumRecords=20&query=${encodeURIComponent(`${q} and bib.doctype any "a"`)}`;
const communs = (a: string, b: string) => { const B = new Set(mots(b)); return new Set(mots(a).filter((m) => B.has(m))).size; };

/** confirme : trouvé au catalogue ; auteur : le titre existe, sous un autre auteur ; serie : la tranche ne donne qu'une série et un numéro ;
 * introuvable : rien au catalogue ; panne : le catalogue n'a pas répondu. */
export type Verdict = { etat: "confirme" | "auteur" | "serie" | "introuvable" | "panne"; notice?: Notice };

export async function verifierLivre(livre: { titre: string; auteur?: string }, f: typeof fetch = fetch): Promise<Verdict> {
  // Un nom de série et un numéro (« Tintin n°18 ») ne disent pas quel livre c'est.
  if (mots(sansTome(livre.titre)).length < 2 && sansTome(livre.titre) !== motsSeuls(livre.titre)) return { etat: "serie" };
  let panne = false, repli = false, approchant: Notice | undefined;
  // Les requêtes de repli (un mot mal lu) ne partent que si rien n'est trouvé ; 2 au plus : /api/verifier vérifie 8 livres par appel,
  // 4 + 2 requêtes chacun, et Cloudflare en permet 50.
  const requetes = requetesCatalogue(livre);
  const principales = requetes.length;
  for (let i = 0; i < requetes.length; i++) {
    const q = requetes[i];
    const xml = await f(sru(q), { headers: { "User-Agent": "mes-livres" }, signal: AbortSignal.timeout(8000) })
      .then((r) => (r.ok ? r.text() : null)).catch(() => null);
    if (xml === null) { panne = true; break; } // le catalogue ne répond pas : inutile d'attendre 8 s de plus par requête
    for (const rec of xml.split("<srw:record>").slice(1)) {
      // Une notice d'ensemble (« Le cycle des robots », J'ai lu, 2001-) décrit toute la série, pas un tome : avec un numéro lu, elle
      // confirmerait le tome avec l'année et l'éditeur de la série. Son année est ouverte (210 ou 214 $d « 2001- »).
      if (tome(livre.titre) !== null && [...sf(rec, "210", "d"), ...sf(rec, "214", "d")].some((d) => /\d{4}\s*-\s*$/.test(d))) continue;
      const n = lireUnimarc(rec);
      const titre = n.titre ?? "";
      if (ressemblance(livre.titre, titre) < 0.5 && ressemblance(sansTome(livre.titre), titre) < 0.5) continue;
      if (communs(livre.titre, titre) < Math.min(2, mots(sansTome(livre.titre)).length)) continue; // « Tintin n°18 » n'est pas « Tintin au Tibet »
      // Trouvé sans un mot : le titre doit être presque le même, mot mal lu compris ; sinon « Ratapoil Maillot jaune » confirmerait « Maillot jaune ».
      if (i >= principales && jaccard(livre.titre, titre) <= 0.75) continue;
      if (!livre.auteur || !n.auteur || memeAuteur(n.auteur, livre.auteur) || (createurs(rec) && memeAuteur(createurs(rec), livre.auteur)))
        return { etat: "confirme", notice: n };
      approchant ??= n;
    }
    if (i === requetes.length - 1 && !approchant && !repli) { repli = true; requetes.push(...requetesSansUnMot(livre, 2)); }
  }
  if (approchant) return { etat: "auteur", notice: approchant };
  return { etat: panne ? "panne" : "introuvable" };
}

// --- La couverture d'un livre confirmé (DEC-38, test dans docs/EXPLORATION.md) ---

const UA = { "User-Agent": "mes-livres" };
const DELAI = 6000;

// Les mots, pour comparer des titres : sans accents ni ligatures (« Sœur » lu, « Soeur » au catalogue),
// les nombres en chiffres (« Les Sept Boules de cristal » lu, « Les 7 boules de cristal » au catalogue).
const NOMBRES: Record<string, string> = { un: "1", deux: "2", trois: "3", quatre: "4", cinq: "5", six: "6", sept: "7", huit: "8", neuf: "9", dix: "10" };
const motsTitre = (t = "") =>
  t.replace(/œ/gi, "oe").replace(/æ/gi, "ae").normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().match(/[\p{L}\p{N}]+/gu)?.map((m) => NOMBRES[m] ?? m) ?? [];
/** Deux mots presque identiques, comme une lettre mal lue sur la tranche (« tuileuse » pour « tueuse », « pousssins » pour « poussins ») :
 * 5 lettres au moins, une erreur par tranche de 4 lettres (distance de Levenshtein). */
export const voisins = (a: string, b: string) => {
  if (a === b) return true;
  const max = Math.floor(Math.max(a.length, b.length) / 4);
  if (Math.min(a.length, b.length) < 5 || Math.abs(a.length - b.length) > max) return false;
  let ligne = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i++) {
    const suivante = [i];
    for (let j = 1; j <= b.length; j++) suivante[j] = Math.min(ligne[j] + 1, suivante[j - 1] + 1, ligne[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    ligne = suivante;
  }
  return ligne[b.length] <= max;
};
const jaccard = (a: string, b: string) => {
  const A = new Set(motsTitre(a)), B = [...new Set(motsTitre(b))];
  const c = [...A].filter((m) => B.some((x) => voisins(m, x))).length;
  return c / (A.size + B.length - c || 1);
};
const enCommun = (a: string, b: string) => { const B = new Set(motsTitre(b)); return new Set(motsTitre(a).filter((m) => B.has(m))).size; };
const ROMAINS_TOME: Record<string, number> = { I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6, VII: 7, VIII: 8, IX: 9, X: 10 };
/** Le numéro de tome d'un titre lu : « Tome 5 », « (2) », « 6. », « 1/2 », « IV », un nombre en fin de titre ; null sinon. */
export const tome = (t: string): number | null => {
  const r = t.match(/(?:\s|\/\s*)(I{1,3}|IV|VI{0,3}|IX|X)$/)?.[1];
  if (r) return ROMAINS_TOME[r];
  const m = t.match(/\b(?:tome|t\.|vol\.?|volume|n°|no)\s*(\d+)\b|\((\d+)\)|\b(\d+)\s*\/\s*\d+|(?:^|\s)(\d+)\.(?=\s)|\s(\d+)$/i);
  return m ? Number(m.slice(1).find(Boolean)) : null;
};
/** Les valeurs d'une sous-zone UNIMARC, dans toutes les zones de cette étiquette. */
const sf = (rec: string, tag: string, code: string) =>
  [...rec.matchAll(new RegExp(`<mxc:datafield tag="${tag}"[^>]*>([\\s\\S]*?)</mxc:datafield>`, "g"))]
    .flatMap(([, corps]) => [...corps.matchAll(new RegExp(`<mxc:subfield code="${code}">([^<]*)<`, "g"))].map((m) => m[1]));

// L'éditeur lu sur la tranche désigne l'édition : on le cherche dans l'éditeur (210, 214 $c) et la collection (225 $a) de la notice.
// « Le Livre de poche » est publié par la Librairie générale française ; les mots trop communs ne comptent pas.
const EDITEURS_COMMUNS = new Set(["editions", "edition", "ed", "editeur", "editeurs", "impr", "le", "la", "les", "l", "de", "du", "des", "d", "et", "presses", "publishing", "books", "collection"]);
const motsEditeur = (t = "") =>
  motsTitre(t.replace(/(le )?livre de poche/gi, "lgf").replace(/librairie g[ée]n[ée]rale fran[çc]aise/gi, "lgf")).filter((m) => !EDITEURS_COMMUNS.has(m));
const memeEditeur = (lu: string, rec: string) => {
  const notice = new Set(motsEditeur([...sf(rec, "210", "c"), ...sf(rec, "214", "c"), ...sf(rec, "225", "a")].join(" ")));
  return motsEditeur(lu).some((m) => notice.has(m));
};

async function imageInventaire(isbn: string, f: typeof fetch): Promise<string | undefined> {
  const rep = await f(`https://inventaire.io/api/entities/by-uris?uris=isbn:${isbn}`, { headers: UA, signal: AbortSignal.timeout(DELAI) }).catch(() => null);
  const entites = (await rep?.json().catch(() => null))?.entities as Record<string, { image?: { url?: string } }> | undefined;
  const chemin = Object.values(entites ?? {})[0]?.image?.url;
  if (!chemin) return;
  const url = `https://inventaire.io${chemin}`;
  const image = await f(url, { headers: UA, signal: AbortSignal.timeout(DELAI) }).catch(() => null);
  image?.body?.cancel().catch(() => {});
  return image?.ok && image.headers.get("content-type")?.startsWith("image/") ? url : undefined;
}
// Open Library mélange parfois deux livres sous un ISBN (celui de « On a marché sur la Lune » y est rangé sous l'auteur de « Martine ») :
// son image ne compte que si l'auteur de sa fiche est celui du livre. Une fiche sans auteur, ou un livre sans auteur connu, ne se juge pas.
async function imageOpenLibrary(isbn: string, f: typeof fetch, auteur?: string): Promise<string | undefined> {
  const url = await couvertureOpenLibrary(isbn, f);
  if (!url || !auteur) return url;
  const rep = await f(`https://openlibrary.org/api/books?bibkeys=ISBN:${isbn}&format=json&jscmd=data`, { headers: UA, signal: AbortSignal.timeout(DELAI) }).catch(() => null);
  const fiche = Object.values((await rep?.json().catch(() => null)) ?? {})[0] as { authors?: { name: string }[] } | undefined;
  return memeAuteur(fiche?.authors?.map((a) => a.name).join(", ") ?? "", auteur) ? url : undefined;
}
// Édition par édition : la BnF, Open Library, puis Inventaire. Mettre Inventaire après les deux autres sur toutes les éditions a été
// essayé : ses images, déposées par des lecteurs, montrent plus souvent l'édition qu'on a ; sur 16 livres, 2 justes de moins.
const SOURCES_IMAGE: [Source, (isbn: string, f: typeof fetch, auteur?: string) => Promise<string | undefined>][] = [
  ["bnf", (isbn, f) => couvertureBnf(isbn, f)],
  ["openlibrary", imageOpenLibrary],
  ["inventaire", imageInventaire],
];

export type Couverture = { url: string; source: Source; isbn: string; titre: string };

type Lecture = { lu: { titre: string; auteur?: string; editeur?: string }; n: number | null; parts: string[]; formesLu: string[] };

/** Le livre lu, prêt à comparer aux notices. */
function lecture(livre: { titre: string; auteur?: string; editeur?: string }): Lecture {
  const n = tome(livre.titre);
  // Le nom de l'auteur collé au titre (« Peter May - L'Île du serment ») est retiré, comme dans requetesCatalogue.
  const premier = livre.auteur?.split(/,| et | & |\+/)[0].trim();
  const titreLu = premier ? livre.titre.replace(new RegExp(`^${premier.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*[-:]\\s*`, "i"), "") : livre.titre;
  const lu = { ...livre, titre: titreLu };
  const parts = lu.titre.split(/ : /);
  // Pour une série écrite « Série : Tome », seul le titre du tome compte : un nom de série long suffirait à passer le seuil.
  const formesLu = parts.length > 1 ? parts.slice(1) : [sansTome(lu.titre), ...lu.titre.split(/ \/ /)];
  return { lu, n, parts, formesLu };
}

type Gardee = { rec: string; titre: string; auteur?: string; proche: number; francais: boolean; editeur: boolean };

/** Les notices d'une réponse du catalogue qui sont bien ce livre, la plus probable d'abord ; ambigu : sans auteur lu,
 * des livres d'auteurs différents portent ce titre. */
function garder({ lu, n, parts, formesLu }: Lecture, xml: string): { gardes: Gardee[]; ambigu: boolean } {
  const acceptes: Gardee[] = [];
  for (const rec of xml.split("<srw:record>").slice(1)) {
    if (rec.match(/<mxc:leader>(.{7})/)?.[1][6] !== "a") continue; // pas un livre imprimé
    const notice = lireUnimarc(rec);
    const titre = notice.titre ?? "";
    // Un titre de partie (200 $i) ne compte que si le titre principal est aussi lu : sinon c'est un recueil (« Archives Hergé »).
    // Les anciennes notices collent l'auteur au titre (« Malataverne . Bernard Clavel ») : la partie d'avant compte aussi.
    const formesNotice = [...titre.split(/ : /), titre.split(/ \. /)[0], ...(enCommun(lu.titre, titre.split(/ : /)[0]) > 0 ? sf(rec, "200", "i") : [])];
    // Zones de série : 225 (série ou collection, $a nom, $v numéro) et 461 (série, $t titre, $v numéro).
    // « Les Cahiers d'Esther Histoires de mes 10 ans » se lit « Histoires de mes 10 ans » dans la série « Les cahiers d'Esther » ;
    // avec un numéro lu, la série suffit (le tome 2 du « Combat ordinaire » s'appelle « Les quantités négligeables »).
    const series = [...sf(rec, "225", "a"), ...sf(rec, "461", "t")];
    const composees = parts.length > 1 ? [] : series.flatMap((serie) => [`${serie} ${titre}`, ...(n !== null ? [serie] : [])]);
    const parSerie = Math.max(0, ...[lu.titre, sansTome(lu.titre)].flatMap((a) => composees.map((b) => jaccard(a, b))));
    if (Math.max(parSerie, ...formesLu.flatMap((a) => formesNotice.map((b) => jaccard(a, b)))) <= 0.75) continue;
    if (lu.auteur && notice.auteur && !memeAuteur(notice.auteur, lu.auteur) && !(createurs(rec) && memeAuteur(createurs(rec), lu.auteur))) continue;
    if (n !== null) {
      const numeros = [...sf(rec, "200", "h"), ...sf(rec, "225", "v"), ...sf(rec, "461", "v"), titre].join(" ").match(/\d+/g)?.map(Number) ?? [];
      if (!numeros.includes(n)) continue;
    }
    acceptes.push({
      rec, titre, auteur: notice.auteur, proche: Math.max(jaccard(lu.titre, titre), parSerie),
      francais: sf(rec, "101", "a").includes("fre"), editeur: !!lu.editeur && memeEditeur(lu.editeur, rec),
    });
  }
  // À moitié moins proche que la meilleure, ou pire : un autre livre au même titre (« Astérix chez Rahãzade : carnet de croquis », 0,5).
  // Un complément plus léger reste : « La Ballade des Dalton : et autres histoires » (0,57), « Heureux les humbles : suite romanesque » (0,6).
  const meilleur = Math.max(0, ...acceptes.map((a) => a.proche));
  // L'édition de l'éditeur lu passe d'abord (« Trust » chez Picador, pas sa traduction française), puis une édition en français :
  // « El tresor de Rackham le Rouge » (picard) ressemble assez au titre lu pour être gardé.
  const gardes = acceptes.filter((a) => a.proche > meilleur * 0.5).sort(ordre);
  // Sans auteur lu, un titre que portent des livres d'auteurs différents (« Le Skateboard ») ne dit pas lequel.
  // Sans auteur, rien ne dit qu'une notice est le même livre qu'une autre.
  const noms = new Set(acceptes.map((a, i) => (a.auteur ? motsTitre(a.auteur.split(",")[0]).at(-1) : `?${i}`)));
  return { gardes, ambigu: !lu.auteur && noms.size > 1 };
}
const ordre = (a: Gardee, b: Gardee) => +b.editeur - +a.editeur || +b.francais - +a.francais || b.proche - a.proche;

/** La couverture d'un livre lu, cherchée dans les notices de la BnF qui sont bien ce livre ; { ambigu: true } pour un titre
 * que portent plusieurs livres, ou undefined. essayes reçoit les ISBN essayés (pour les scripts de test). */
export async function couvertureLue(livre: { titre: string; auteur?: string; editeur?: string }, f: typeof fetch = fetch, essayes = new Set<string>()): Promise<Couverture | { ambigu: true } | undefined> {
  const l = lecture(livre);
  for (const q of requetesCatalogue(l.lu)) {
    const xml = await f(sru(q), { headers: UA, signal: AbortSignal.timeout(8000) }).then((r) => r.text()).catch(() => "");
    const { gardes, ambigu } = garder(l, xml);
    if (ambigu) return { ambigu: true }; // pas d'image au hasard
    for (const { rec, titre, auteur } of gardes)
      for (const isbn of isbnsDesNotices("<srw:record>" + rec)) {
        if (essayes.has(isbn)) continue; // plusieurs notices portent souvent le même ISBN
        essayes.add(isbn);
        for (const [source, chercher] of SOURCES_IMAGE) {
          const url = await chercher(isbn, f, l.lu.auteur || auteur);
          if (url) return { source, url, isbn, titre };
        }
      }
  }
}

// --- Les éditions d'un livre de la bibliothèque, pour compléter sa fiche (DEC-39) ---

export type Edition = {
  titre: string; auteur?: string; editeur?: string; collection?: string; annee?: string; pages?: number; isbn?: string;
  memeEditeur: boolean; couverture?: { url: string; source: Source };
};
export const EDITIONS_MAX = 8;
const REQUETES_PAR_APPEL = 48; // Cloudflare en permet 50 par appel

/** Les éditions du livre au catalogue de la BnF, celle de l'éditeur de la fiche d'abord, EDITIONS_MAX au plus, sans leur couverture
 * (imagesEditions, demandée ensuite : elle prend plusieurs secondes) ; null si le catalogue n'a pas répondu. */
export async function editions(livre: { titre: string; auteur?: string; editeur?: string }, f: typeof fetch = fetch): Promise<Edition[] | null> {
  const l = lecture(livre);
  // Toutes les requêtes : la plus précise (titre et auteur) ne trouve pas toujours toutes les éditions. Avec l'éditeur de la fiche,
  // une de plus en tête : sans elle, son édition manque souvent, noyée dans les 20 notices des autres (« Malataverne » chez J'ai lu).
  // Envoyées ensemble ; leurs notices gardent l'ordre des requêtes, qui départage les éditions à égalité.
  const avecEditeur = l.lu.editeur ? requeteParTexte({ titre: sansTome(l.lu.titre), auteur: l.lu.auteur, editeur: l.lu.editeur }) : null;
  // Avec un numéro lu, la série et son numéro (« Gaston 7 ») : le catalogue range le tome sous son titre, la série et le numéro à part
  // (461), et la recherche par titre les trouve ensemble ; sans le numéro, les 226 notices de « Gaston » noient le tome 7.
  const nom = nomAuteur(l.lu.auteur);
  const avecNumero = l.n !== null ? `bib.title all "${sansTome(l.lu.titre)} ${l.n}"` + (nom ? ` and bib.author all "${nom}"` : "") : null;
  const reponses = await Promise.all([...(avecEditeur ? [avecEditeur] : []), ...(avecNumero ? [avecNumero] : []), ...requetesCatalogue(l.lu)].map((q) =>
    f(sru(q), { headers: UA, signal: AbortSignal.timeout(8000) }).then((r) => (r.ok ? r.text() : null)).catch(() => null)));
  if (reponses.every((xml) => xml === null)) return null;
  let toutes = reponses.flatMap((xml) => (xml === null ? [] : garder(l, xml).gardes));
  // Rien de trouvé : peut-être un mot mal lu ; le titre sans un de ses mots longs.
  if (!toutes.length) {
    const repli = await Promise.all(requetesSansUnMot(l.lu, 4).map((q) =>
      f(sru(q), { headers: UA, signal: AbortSignal.timeout(8000) }).then((r) => (r.ok ? r.text() : null)).catch(() => null)));
    toutes = repli.flatMap((xml) => (xml === null ? [] : garder(l, xml).gardes));
  }
  const vues = new Set<string>();
  const liste = toutes.sort(ordre).flatMap((a): Edition[] => {
    const notice = lireUnimarc(a.rec);
    const isbn = isbnsDesNotices("<srw:record>" + a.rec)[0];
    const cle = isbn ?? `${notice.titre}|${notice.editeur}|${notice.annee}`;
    if (vues.has(cle)) return [];
    vues.add(cle);
    const pages = Number(sf(a.rec, "215", "a").join(" ").match(/(\d+)\s*p\./)?.[1]) || undefined;
    return [{
      // L'imprimeur (« Gallimard, Impr. Maury ») n'est pas l'éditeur.
      titre: a.titre, auteur: a.auteur || undefined, editeur: notice.editeur?.split(", ").filter((p) => !/^impr/i.test(p)).join(", ") || undefined, collection: sf(a.rec, "225", "a").map(entites)[0],
      annee: notice.annee || undefined, pages, isbn, memeEditeur: a.editeur,
    }];
  }).slice(0, EDITIONS_MAX);
  return liste;
}

/** La couverture de chaque édition, par son ISBN : la BnF, Open Library (si l'auteur de sa fiche est le bon), puis Inventaire ;
 * null quand aucune n'en a. EDITIONS_MAX éditions au plus, REQUETES_PAR_APPEL requêtes au plus. */
export async function imagesEditions(eds: { isbn: string; auteur?: string }[], f: typeof fetch = fetch): Promise<({ url: string; source: Source } | null)[]> {
  let n = 0;
  const g = ((url: string, init?: RequestInit) => (++n > REQUETES_PAR_APPEL ? Promise.reject(new Error("trop de requêtes")) : f(url, init))) as typeof fetch;
  return Promise.all(eds.slice(0, EDITIONS_MAX).map(async ({ isbn, auteur }) => {
    for (const [source, chercher] of SOURCES_IMAGE) {
      const url = await chercher(isbn, g, auteur);
      if (url) return { url, source };
    }
    return null;
  }));
}

/** Les requêtes sortantes d'un livre, au plus : 3 livres par appel de /api/couvertures restent sous les 50 que Cloudflare permet. */
export const REQUETES_PAR_LIVRE = 16;

/** La couverture d'un livre confirmé, ou undefined ; au-delà de REQUETES_PAR_LIVRE, on s'arrête là. */
export async function couvrir(livre: { titre: string; auteur?: string; editeur?: string }, f: typeof fetch = fetch): Promise<{ url: string; source: Source } | undefined> {
  let n = 0;
  const g = ((url: string, init?: RequestInit) => (++n > REQUETES_PAR_LIVRE ? Promise.reject(new Error("trop de requêtes")) : f(url, init))) as typeof fetch;
  const image = await couvertureLue(livre, g);
  return image && "url" in image ? { url: image.url, source: image.source } : undefined;
}
