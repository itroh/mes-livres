// La fiche d'un livre à partir de son ISBN (RM-09, DEC-06, DEC-08) : la BnF, puis Inventaire, puis Open Library.
// Partagé par la fonction serveur (functions/api/isbn/[isbn].ts) et par scripts/test-isbn.mjs. Mode d'emploi des sources : AGENTS.md.

export const CHAMPS = ["titre", "auteur", "editeur", "annee", "couverture"] as const;
export type Champ = (typeof CHAMPS)[number];
// « ia » : lu sur la photo de la couverture (DEC-12), pas trouvé dans un catalogue.
export type Source = "bnf" | "inventaire" | "openlibrary" | "ia";
export type Notice = Partial<Record<Champ, string>>;
/** notice null : la source ne connaît pas l'ISBN. erreur : elle n'a pas répondu (panne, délai dépassé). */
export type Reponse = { notice: Notice | null; erreur?: string };
export type Fiche = {
  trouve: boolean;
  fiche: Notice;
  sources: Partial<Record<Champ, Source>>;
  complet: boolean; // toutes les sources ont répondu : la fiche peut entrer dans le cache
};

const UA = { "User-Agent": "mes-livres/0.1" };
const DELAI = 6000; // ms par source

// --- ISBN ---

const cle13 = (douze: string) => String((10 - ([...douze].reduce((s, d, i) => s + Number(d) * (i % 2 ? 3 : 1), 0) % 10)) % 10);
const cle10Valide = (c: string) => [...c].reduce((s, d, i) => s + (d === "X" ? 10 : Number(d)) * (10 - i), 0) % 11 === 0;

/** L'ISBN en 13 chiffres, depuis un ISBN-10 ou -13 avec ou sans tirets ; null s'il est mal formé ou si sa clé est fausse. */
export function isbn13(saisi: string): string | null {
  const c = saisi.replace(/[\s-]/g, "").toUpperCase();
  if (/^\d{9}[\dX]$/.test(c)) return cle10Valide(c) ? "978" + c.slice(0, 9) + cle13("978" + c.slice(0, 9)) : null;
  if (/^97[89]\d{10}$/.test(c)) return cle13(c.slice(0, 12)) === c[12] ? c : null;
  return null;
}

// --- Outils de lecture ---

const entites = (s: string) =>
  s.replace(/&apos;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
export const annee = (d = "") => d.match(/\d{4}/)?.[0] ?? "";

async function lire(url: string, f: typeof fetch): Promise<Response> {
  const rep = await f(url, { headers: UA, signal: AbortSignal.timeout(DELAI) });
  if (!rep.ok && rep.status !== 404) throw new Error(`HTTP ${rep.status}`);
  return rep;
}

// --- BnF (UNIMARC) ---

const ROLES_AUTEUR = new Set(["070", "440"]); // 070 auteur, 440 illustrateur ou dessinateur ; 730 traducteur écarté

/** Une notice UNIMARC de la BnF. */
export function lireUnimarc(xml: string): Notice {
  const zones = [...xml.matchAll(/<mxc:datafield tag="(\d{3})"[^>]*>([\s\S]*?)<\/mxc:datafield>/g)].map(([, tag, corps]) => ({
    tag,
    sf: [...corps.matchAll(/<mxc:subfield code="(.)">([^<]*)<\/mxc:subfield>/g)].map(([, code, v]) => [code, entites(v)] as const),
  }));
  const zone = (tag: string) => zones.find((z) => z.tag === tag);
  const val = (z: (typeof zones)[number] | undefined, code: string) => z?.sf.find(([c]) => c === code)?.[1] ?? "";
  const titreZ = zone("200");
  const sousTitre = val(titreZ, "e");
  const auteurs = zones
    .filter((z) => ["700", "701", "702"].includes(z.tag) && z.sf.some(([c, v]) => c === "4" && ROLES_AUTEUR.has(v)))
    .map((z) => [val(z, "b"), val(z, "a")].filter(Boolean).join(" "));
  const editeurs = zones.filter((z) => z.tag === "214" || z.tag === "210").flatMap((z) => z.sf.filter(([c]) => c === "c").map(([, v]) => v));
  return {
    titre: val(titreZ, "a") + (sousTitre ? ` : ${sousTitre}` : ""),
    auteur: [...new Set(auteurs)].join(", "),
    editeur: [...new Set(editeurs)].join(", "),
    annee: val(zone("100"), "a").slice(9, 13).trim() || annee(val(zone("214") ?? zone("210"), "d")),
  };
}

/** DEC-08 : plusieurs notices pour un ISBN sont le plus souvent des tirages du même livre ; on garde la plus ancienne
 * (l'année de l'édition, RM-10). À année égale, la première ; une notice sans année passe après les autres. */
export function choisirNotice(xml: string): Notice | null {
  const notices = xml.split("<srw:record>").slice(1).map(lireUnimarc);
  const rang = (n: Notice) => Number(n.annee) || Infinity;
  return notices.reduce<Notice | null>((garde, n) => (!garde || rang(n) < rang(garde) ? n : garde), null);
}

export async function bnf(isbn: string, f: typeof fetch = fetch): Promise<Reponse> {
  try {
    const q = encodeURIComponent(`bib.fuzzyISBN all "${isbn}"`);
    const xml = await (await lire(`https://catalogue.bnf.fr/api/SRU?version=1.2&operation=searchRetrieve&recordSchema=unimarcXchange&maximumRecords=5&query=${q}`, f)).text();
    const notice = choisirNotice(xml);
    if (notice) {
      // Un livre sans couverture renvoie une erreur 500 : ce n'est pas une panne (doc du Service Couvertures).
      const url = `https://openapi.bnf.fr/couverture/image/image/recupererImage?EAN=${isbn}&couverture=1`;
      const rep = await f(url, { headers: UA, signal: AbortSignal.timeout(DELAI) }).catch(() => null);
      if (rep?.ok && rep.headers.get("content-type")?.startsWith("image/")) notice.couverture = url;
    }
    return { notice };
  } catch (e) {
    return { notice: null, erreur: String(e) };
  }
}

// --- Inventaire.io (lecture seule : jamais autocreate) ---

type EntiteInv = { labels?: Record<string, string>; claims?: Record<string, string[]>; image?: { url?: string } };
const libelle = (e?: EntiteInv) => e?.labels?.fr ?? Object.values(e?.labels ?? {})[0] ?? "";

export async function inventaire(isbn: string, f: typeof fetch = fetch): Promise<Reponse> {
  const entites = async (uris: string[]): Promise<EntiteInv[]> => {
    if (!uris.length) return [];
    const rep = await lire(`https://inventaire.io/api/entities/by-uris?uris=${encodeURIComponent(uris.join("|"))}`, f);
    return Object.values(((await rep.json()) as { entities?: Record<string, EntiteInv> }).entities ?? {});
  };
  try {
    const [edition] = await entites([`isbn:${isbn}`]);
    if (!edition) return { notice: null };
    const c = edition.claims ?? {};
    const oeuvres = await entites(c["wdt:P629"] ?? []);
    const [auteurs, editeurs] = await Promise.all([entites(oeuvres.flatMap((o) => o.claims?.["wdt:P50"] ?? [])), entites(c["wdt:P123"] ?? [])]);
    return {
      notice: {
        titre: c["wdt:P1476"]?.[0] ?? libelle(edition),
        auteur: auteurs.map(libelle).filter(Boolean).join(", "),
        editeur: editeurs.map(libelle).filter(Boolean).join(", "),
        annee: annee(c["wdt:P577"]?.[0]),
        couverture: edition.image?.url ? `https://inventaire.io${edition.image.url}` : "",
      },
    };
  } catch (e) {
    return { notice: null, erreur: String(e) };
  }
}

// --- Open Library ---

type LivreOL = { title: string; subtitle?: string; authors?: { name: string }[]; publishers?: { name: string }[]; publish_date?: string; cover?: { large?: string } };

export async function openLibrary(isbn: string, f: typeof fetch = fetch): Promise<Reponse> {
  try {
    const rep = await lire(`https://openlibrary.org/api/books?bibkeys=ISBN:${isbn}&format=json&jscmd=data`, f);
    const d = ((await rep.json()) as Record<string, LivreOL>)[`ISBN:${isbn}`];
    if (!d) return { notice: null };
    return {
      notice: {
        titre: d.subtitle ? `${d.title} : ${d.subtitle}` : d.title,
        auteur: (d.authors ?? []).map((a) => a.name).join(", "),
        editeur: (d.publishers ?? []).map((p) => p.name).join(", "),
        annee: annee(d.publish_date),
        couverture: d.cover?.large ?? "",
      },
    };
  } catch (e) {
    return { notice: null, erreur: String(e) };
  }
}

// --- La cascade ---

/** Chaque champ vient de la première source, dans l'ordre donné, qui le remplit (RM-09) ; on note laquelle (RM-08). */
export function cascade(reponses: [Source, Reponse][]): Fiche {
  const fiche: Notice = {};
  const sources: Fiche["sources"] = {};
  for (const champ of CHAMPS) {
    const trouvee = reponses.find(([, r]) => r.notice?.[champ]);
    if (trouvee) {
      fiche[champ] = trouvee[1].notice![champ];
      sources[champ] = trouvee[0];
    }
  }
  return { trouve: reponses.some(([, r]) => r.notice), fiche, sources, complet: reponses.every(([, r]) => !r.erreur) };
}

/** Les trois sources en parallèle, puis la cascade dans l'ordre BnF, Inventaire, Open Library (DEC-06). */
export async function chercherFiche(isbn: string, f: typeof fetch = fetch): Promise<Fiche> {
  const [b, i, o] = await Promise.all([bnf(isbn, f), inventaire(isbn, f), openLibrary(isbn, f)]);
  return cascade([["bnf", b], ["inventaire", i], ["openlibrary", o]]);
}
