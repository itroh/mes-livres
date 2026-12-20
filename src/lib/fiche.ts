// La fiche d'un livre à partir de son ISBN (RM-09, DEC-06, DEC-08) : la BnF, puis Inventaire, puis Open Library.
// Partagé par la fonction serveur (functions/api/isbn/[isbn].ts) et par scripts/test-isbn.mjs. Mode d'emploi des sources : AGENTS.md.

export const CHAMPS = ["titre", "auteur", "editeur", "annee", "couverture"] as const;
export type Champ = (typeof CHAMPS)[number];
// « ia » : lu sur la photo de la couverture (DEC-12), pas trouvé dans un catalogue.
// « photo » : la couverture est la photo détourée de l'utilisateur (DEC-14).
export type Source = "bnf" | "inventaire" | "openlibrary" | "ia" | "photo";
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
const DELAI = 6000; // ms par source, tous appels de la source compris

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

export const entites = (s: string) =>
  s.replace(/&apos;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
export const annee = (d = "") => d.match(/\d{4}/)?.[0] ?? "";

async function lire(url: string, f: typeof fetch, signal = AbortSignal.timeout(DELAI)): Promise<Response> {
  const rep = await f(url, { headers: UA, signal });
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
    // Une date incertaine (« 19uu », « 195 ») n'est pas une année : on prend alors celle de l'éditeur.
    annee: /^\d{4}$/.exec(val(zone("100"), "a").slice(9, 13))?.[0] || annee(val(zone("214") ?? zone("210"), "d")),
  };
}

/** DEC-08 : plusieurs notices pour un ISBN sont le plus souvent des tirages du même livre ; on garde la plus ancienne
 * (l'année de l'édition, RM-10). À année égale, la première ; une notice sans année passe après les autres. */
export function choisirNotice(xml: string): Notice | null {
  const notices = xml.split("<srw:record>").slice(1).map(lireUnimarc);
  const rang = (n: Notice) => Number(n.annee) || Infinity;
  return notices.reduce<Notice | null>((garde, n) => (!garde || rang(n) < rang(garde) ? n : garde), null);
}

const sru = (requete: string) =>
  `https://catalogue.bnf.fr/api/SRU?version=1.2&operation=searchRetrieve&recordSchema=unimarcXchange&maximumRecords=5&query=${encodeURIComponent(requete)}`;

/** L'image de couverture de la BnF pour cet ISBN, ou undefined. */
export async function couvertureBnf(isbn: string, f: typeof fetch, signal = AbortSignal.timeout(DELAI)): Promise<string | undefined> {
  // Un livre sans couverture renvoie une erreur 500 : ce n'est pas une panne (doc du Service Couvertures).
  const url = `https://openapi.bnf.fr/couverture/image/image/recupererImage?EAN=${isbn}&couverture=1`;
  const rep = await f(url, { headers: UA, signal }).catch(() => null);
  const image = rep?.ok && rep.headers.get("content-type")?.startsWith("image/");
  rep?.body?.cancel().catch(() => {}); // on veut savoir si l'image existe, pas la télécharger
  return image ? url : undefined;
}

export async function bnf(isbn: string, f: typeof fetch = fetch): Promise<Reponse> {
  const signal = AbortSignal.timeout(DELAI);
  const image = couvertureBnf(isbn, f, signal); // en même temps que la notice : elle ne dépend que de l'ISBN
  try {
    const xml = await (await lire(sru(`bib.fuzzyISBN all "${isbn}"`), f, signal)).text();
    const notice = choisirNotice(xml);
    const couverture = notice && (await image);
    if (couverture) notice.couverture = couverture;
    return { notice };
  } catch (e) {
    return { notice: null, erreur: String(e) };
  }
}

// --- Couverture d'un livre sans ISBN (DEC-13) ---

// Les mots seuls : les guillemets, deux-points et points de suspension casseraient la requête SRU.
const mots = (t = "") => t.replace(/[^\p{L}\p{N}'’ -]+/gu, " ").replace(/\s+/g, " ").trim();

/** La requête BnF par titre, auteur et éditeur lus : le titre sans sous-titre, le nom de famille du premier auteur,
 * l'éditeur cherché partout (« folio » est une collection, pas un éditeur). null sans titre. */
export function requeteParTexte(lu: Notice): string | null {
  const titre = mots(lu.titre?.split(/ : |\.\.\.|…/)[0]);
  if (!titre) return null;
  const criteres = [`bib.title all "${titre}"`];
  const nom = mots(lu.auteur?.split(",")[0]).split(" ").at(-1);
  if (nom) criteres.push(`bib.author all "${nom}"`);
  const editeur = mots(lu.editeur);
  if (editeur) criteres.push(`bib.anywhere all "${editeur}"`);
  return criteres.join(" and ");
}

/** Les ISBN des notices, dans l'ordre de la réponse ; ceux dont la clé est fausse sont écartés. */
export function isbnsDesNotices(xml: string): string[] {
  return xml.split("<srw:record>").slice(1).flatMap((notice) => {
    const isbn = notice.match(/<mxc:datafield tag="010"[^>]*>[\s\S]*?<mxc:subfield code="a">([^<]+)</)?.[1];
    const propre = isbn && isbn13(isbn);
    return propre ? [propre] : [];
  });
}

/** L'image d'Open Library pour cet ISBN, ou undefined (default=false : 404 plutôt qu'une image vide). */
export async function couvertureOpenLibrary(isbn: string, f: typeof fetch): Promise<string | undefined> {
  const url = `https://covers.openlibrary.org/b/isbn/${isbn}-L.jpg?default=false`;
  const rep = await f(url, { headers: UA, signal: AbortSignal.timeout(DELAI) }).catch(() => null);
  return rep?.ok && rep.headers.get("content-type")?.startsWith("image/") ? url : undefined;
}

/** DEC-13 : la couverture du premier livre de la BnF qui correspond au titre, à l'auteur et à l'éditeur lus, ou undefined.
 * L'image vient de la BnF, sinon d'Open Library pour le même ISBN. Ce peut être une autre édition que celle qu'on tient :
 * l'utilisateur la voit avant de confirmer. */
export async function couvertureParTexte(lu: Notice, f: typeof fetch = fetch): Promise<{ url: string; source: Source } | undefined> {
  const requete = requeteParTexte(lu);
  if (!requete) return;
  const xml = await lire(sru(requete), f).then((r) => r.text()).catch(() => "");
  for (const isbn of isbnsDesNotices(xml).slice(0, 5)) {
    const bnfUrl = await couvertureBnf(isbn, f);
    if (bnfUrl) return { url: bnfUrl, source: "bnf" };
    const olUrl = await couvertureOpenLibrary(isbn, f);
    if (olUrl) return { url: olUrl, source: "openlibrary" };
  }
}

// --- Inventaire.io (lecture seule : jamais autocreate) ---

type EntiteInv = { labels?: Record<string, string>; claims?: Record<string, string[]>; image?: { url?: string } };
const libelle = (e?: EntiteInv) => e?.labels?.fr ?? Object.values(e?.labels ?? {})[0] ?? "";

export async function inventaire(isbn: string, f: typeof fetch = fetch): Promise<Reponse> {
  const signal = AbortSignal.timeout(DELAI); // un seul délai pour les trois appels l'un après l'autre
  const entites = async (uris: string[]): Promise<EntiteInv[]> => {
    if (!uris.length) return [];
    const rep = await lire(`https://inventaire.io/api/entities/by-uris?uris=${encodeURIComponent(uris.join("|"))}`, f, signal);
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

/** Les trois sources en parallèle, puis la cascade dans l'ordre BnF, Inventaire, Open Library (DEC-06).
 * On n'attend pas les suivantes quand celles d'avant remplissent déjà tous les champs : elles ne changeraient rien.
 * durees : ms de chaque source déjà revenue au moment de rendre la fiche. */
export async function chercherFiche(isbn: string, f: typeof fetch = fetch): Promise<Fiche & { durees: Partial<Record<Source, number>> }> {
  const debut = Date.now();
  const durees: Partial<Record<Source, number>> = {};
  const lancer = (source: Source, r: Promise<Reponse>) =>
    r.then((rep): [Source, Reponse] => {
      durees[source] = Date.now() - debut;
      return [source, rep];
    });
  const enCours = [lancer("bnf", bnf(isbn, f)), lancer("inventaire", inventaire(isbn, f)), lancer("openlibrary", openLibrary(isbn, f))];
  const recues: [Source, Reponse][] = [];
  let fiche = cascade(recues);
  for (const attente of enCours) {
    recues.push(await attente);
    fiche = cascade(recues);
    if (CHAMPS.every((c) => fiche.fiche[c])) break;
  }
  return { ...fiche, durees: { ...durees } };
}
