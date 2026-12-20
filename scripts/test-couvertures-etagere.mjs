// V2 : une couverture pour chaque livre d'étagère confirmé au catalogue, sans geste de l'utilisateur (bilan dans docs/EXPLORATION.md).
// Chaque livre lu est vérifié à la BnF (verifierLivre) ; pour un livre confirmé, on reprend les mêmes requêtes, on garde les notices
// qui sont bien ce livre (garde-fous ci-dessous), puis on essaie leurs ISBN : image BnF, sinon Open Library, sinon Inventaire.
// Lancer : node scripts/test-couvertures-etagere.mjs [bilan] [modèle]   (par défaut test-ocr/resultats-etageres-tournee-90.md, claude-sonnet-5-5)
// Écrit test-ocr/resultats-couvertures-etagere.md, avec une colonne « juste ? » à remplir en regardant les images.
import { writeFileSync } from 'node:fs';
import { illisible, memeAuteur, requetesCatalogue, sansTome, verifierLivre } from '../src/lib/etagere.ts';
import { isbnsDesNotices, lireUnimarc } from '../src/lib/fiche.ts';
import { lire } from './note-etageres.mjs';

const UA = { 'User-Agent': 'mes-livres' };
// Seulement les textes imprimés (bib.doctype « a ») : pour Tintin, les vidéos et cassettes repoussaient les albums après la 20e notice.
const sru = (q) => `https://catalogue.bnf.fr/api/SRU?version=1.2&operation=searchRetrieve&recordSchema=unimarcXchange&maximumRecords=20&query=${encodeURIComponent(`${q} and bib.doctype any "a"`)}`;

const estImage = async (url) => {
  const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(8000) }).catch(() => null);
  const ok = r?.ok && r.headers.get('content-type')?.startsWith('image/');
  r?.body?.cancel().catch(() => {});
  return ok ? url : undefined;
};
async function imageInventaire(isbn) {
  const rep = await fetch(`https://inventaire.io/api/entities/by-uris?uris=isbn:${isbn}`, { headers: UA, signal: AbortSignal.timeout(8000) }).catch(() => null);
  const chemin = Object.values((await rep?.json().catch(() => null))?.entities ?? {})[0]?.image?.url;
  return chemin ? estImage(`https://inventaire.io${chemin}`) : undefined;
}
// Open Library mélange parfois deux livres sous un ISBN (celui de « On a marché sur la Lune » y est rangé sous l'auteur de « Martine ») :
// son image ne compte que si l'auteur de sa fiche est celui du livre. Une fiche sans auteur, ou un livre sans auteur connu, ne se juge pas.
async function imageOpenLibrary(isbn, auteur) {
  const url = await estImage(`https://covers.openlibrary.org/b/isbn/${isbn}-L.jpg?default=false`);
  if (!url || !auteur) return url;
  const rep = await fetch(`https://openlibrary.org/api/books?bibkeys=ISBN:${isbn}&format=json&jscmd=data`, { headers: UA, signal: AbortSignal.timeout(8000) }).catch(() => null);
  const fiche = Object.values((await rep?.json().catch(() => null)) ?? {})[0];
  const auteurs = fiche?.authors?.map((a) => a.name).join(', ') ?? '';
  return memeAuteur(auteurs, auteur) ? url : undefined;
}
// Édition par édition : la BnF, Open Library, puis Inventaire. Mettre Inventaire après les deux autres sur toutes les éditions a été
// essayé : ses images, déposées par des lecteurs, montrent plus souvent l'édition qu'on a ; sur 16 livres, 2 justes de moins.
const SOURCES = [
  ['bnf', (isbn) => estImage(`https://openapi.bnf.fr/couverture/image/image/recupererImage?EAN=${isbn}&couverture=1`)],
  ['openlibrary', imageOpenLibrary],
  ['inventaire', imageInventaire],
];

// L'éditeur lu sur la tranche désigne l'édition : on le cherche dans l'éditeur (210, 214 $c) et la collection (225 $a) de la notice.
// « Le Livre de poche » est publié par la Librairie générale française ; les mots trop communs ne comptent pas.
const COMMUNS = new Set(['editions', 'edition', 'ed', 'editeur', 'editeurs', 'impr', 'le', 'la', 'les', 'l', 'de', 'du', 'des', 'd', 'et', 'presses', 'publishing', 'books', 'collection']);
const motsEditeur = (t = '') =>
  mots(t.replace(/(le )?livre de poche/gi, 'lgf').replace(/librairie g[ée]n[ée]rale fran[çc]aise/gi, 'lgf')).filter((m) => !COMMUNS.has(m));
const memeEditeur = (lu, rec) => {
  const notice = new Set(motsEditeur([...sf(rec, '210', 'c'), ...sf(rec, '214', 'c'), ...sf(rec, '225', 'a')].join(' ')));
  return motsEditeur(lu).some((m) => notice.has(m));
};

// Les mots, pour comparer des titres : sans accents ni ligatures (« Sœur » lu, « Soeur » au catalogue),
// les nombres en chiffres (« Les Sept Boules de cristal » lu, « Les 7 boules de cristal » au catalogue).
const NOMBRES = { un: '1', deux: '2', trois: '3', quatre: '4', cinq: '5', six: '6', sept: '7', huit: '8', neuf: '9', dix: '10' };
const mots = (t = '') =>
  t.replace(/œ/gi, 'oe').replace(/æ/gi, 'ae').normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().match(/[\p{L}\p{N}]+/gu)?.map((m) => NOMBRES[m] ?? m) ?? [];
const jaccard = (a, b) => { const A = new Set(mots(a)), B = new Set(mots(b)); const c = [...A].filter((m) => B.has(m)).length; return c / (A.size + B.size - c || 1); };
const communs = (a, b) => { const B = new Set(mots(b)); return new Set(mots(a).filter((m) => B.has(m))).size; };
const ROMAINS = { I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6, VII: 7, VIII: 8, IX: 9, X: 10 };
/** Le numéro de tome d'un titre lu : « Tome 5 », « (2) », « 6. », « 1/2 », « IV », un nombre en fin de titre ; null sinon. */
const tome = (t) => {
  const r = t.match(/(?:\s|\/\s*)(I{1,3}|IV|VI{0,3}|IX|X)$/)?.[1];
  if (r) return ROMAINS[r];
  const m = t.match(/\b(?:tome|t\.|vol\.?|volume|n°|no)\s*(\d+)\b|\((\d+)\)|\b(\d+)\s*\/\s*\d+|(?:^|\s)(\d+)\.(?=\s)|\s(\d+)$/i);
  return m ? Number(m.slice(1).find(Boolean)) : null;
};
/** Les valeurs d'une sous-zone UNIMARC, dans toutes les zones de cette étiquette. */
const sf = (rec, tag, code) => [...rec.matchAll(new RegExp(`<mxc:datafield tag="${tag}"[^>]*>([\\s\\S]*?)</mxc:datafield>`, 'g'))]
  .flatMap(([, corps]) => [...corps.matchAll(new RegExp(`<mxc:subfield code="${code}">([^<]*)<`, 'g'))].map((m) => m[1]));

/** La couverture d'un livre lu : { source, url, isbn, titre }, { ambigu: true } pour un titre que portent plusieurs livres,
 * ou undefined. essayes reçoit les ISBN essayés. */
async function couverture(livre, essayes) {
  const n = tome(livre.titre);
  // Le nom de l'auteur collé au titre (« Peter May - L'Île du serment ») est retiré, comme dans requetesCatalogue.
  const premier = livre.auteur?.split(/,| et | & |\+/)[0].trim();
  const titreLu = premier ? livre.titre.replace(new RegExp(`^${premier.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*[-:]\\s*`, 'i'), '') : livre.titre;
  const lu = { ...livre, titre: titreLu };
  const parts = lu.titre.split(/ : /);
  // Pour une série écrite « Série : Tome », seul le titre du tome compte : un nom de série long suffirait à passer le seuil.
  const formesLu = parts.length > 1 ? parts.slice(1) : [sansTome(lu.titre), ...lu.titre.split(/ \/ /)];
  for (const q of requetesCatalogue(lu)) {
    const xml = await fetch(sru(q), { headers: UA, signal: AbortSignal.timeout(8000) }).then((r) => r.text()).catch(() => '');
    const acceptes = [];
    for (const rec of xml.split('<srw:record>').slice(1)) {
      if (rec.match(/<mxc:leader>(.{7})/)?.[1][6] !== 'a') continue; // pas un livre imprimé : les vidéos et cassettes de Tintin
      const notice = lireUnimarc(rec);
      const titre = notice.titre ?? '';
      // Un titre de partie (200 $i) ne compte que si le titre principal est aussi lu : sinon c'est un recueil (« Archives Hergé »).
      const parties = communs(lu.titre, titre.split(/ : /)[0]) > 0 ? sf(rec, '200', 'i') : [];
      const formesNotice = [...titre.split(/ : /), ...parties];
      // Zones de série : 225 (série ou collection, $a nom, $v numéro) et 461 (série, $t titre, $v numéro).
      // « Les Cahiers d'Esther Histoires de mes 10 ans » se lit « Histoires de mes 10 ans » dans la série « Les cahiers d'Esther » ;
      // avec un numéro lu, la série suffit (le tome 2 du « Combat ordinaire » s'appelle « Les quantités négligeables »).
      const series = [...sf(rec, '225', 'a'), ...sf(rec, '461', 't')];
      const composees = parts.length > 1 ? [] : series.flatMap((serie) => [`${serie} ${titre}`, ...(n !== null ? [serie] : [])]);
      const parSerie = Math.max(0, ...[lu.titre, sansTome(lu.titre)].flatMap((a) => composees.map((b) => jaccard(a, b))));
      if (Math.max(parSerie, ...formesLu.flatMap((a) => formesNotice.map((b) => jaccard(a, b)))) <= 0.75) continue;
      if (lu.auteur && notice.auteur && !memeAuteur(notice.auteur, lu.auteur)) continue;
      if (n !== null) {
        const numeros = [...sf(rec, '200', 'h'), ...sf(rec, '225', 'v'), ...sf(rec, '461', 'v'), titre].join(' ').match(/\d+/g)?.map(Number) ?? [];
        if (!numeros.includes(n)) continue;
      }
      // Départage : le titre complet (complément compris) le plus proche passe d'abord ; une notice reconnue par sa série garde ce score.
      acceptes.push({
        rec, titre, auteur: notice.auteur, proche: Math.max(jaccard(lu.titre, titre), parSerie),
        francais: sf(rec, '101', 'a').includes('fre'), editeur: !!lu.editeur && memeEditeur(lu.editeur, rec),
      });
    }
    // À moitié moins proche que la meilleure, ou pire : un autre livre au même titre (« Astérix chez Rahãzade : carnet de croquis », 0,5).
    // Un complément plus léger reste : « La Ballade des Dalton : et autres histoires » (0,57), « Heureux les humbles : suite romanesque » (0,6).
    const meilleur = Math.max(0, ...acceptes.map((a) => a.proche));
    // L'édition de l'éditeur lu passe d'abord (« Trust » chez Picador, pas sa traduction française), puis une édition en français :
    // « El tresor de Rackham le Rouge » (picard) ressemble assez au titre lu pour être gardé.
    const gardes = acceptes.filter((a) => a.proche > meilleur * 0.5)
      .sort((a, b) => b.editeur - a.editeur || b.francais - a.francais || b.proche - a.proche);
    // Sans auteur lu, un titre que portent des livres d'auteurs différents (« Le Skateboard ») ne dit pas lequel : pas d'image au hasard.
    // On regarde toutes les notices gardées par les garde-fous : le départage ne laisserait que celle au titre exact.
    const noms = new Set(acceptes.map((a, i) => (a.auteur ? mots(a.auteur.split(',')[0]).at(-1) : `?${i}`))); // sans auteur, rien ne dit que c'est le même livre
    if (!lu.auteur && noms.size > 1) return { ambigu: true };
    for (const { rec, titre, auteur, editeur } of gardes)
      for (const isbn of isbnsDesNotices('<srw:record>' + rec)) {
        essayes.add(isbn);
        for (const [source, chercher] of SOURCES) {
          const url = await chercher(isbn, lu.auteur || auteur);
          if (url) return { source, url, isbn, titre, editeur };
        }
      }
  }
}

if (import.meta.main) {
  const fichier = process.argv[2] ?? 'test-ocr/resultats-etageres-tournee-90.md';
  const modele = process.argv[3] ?? 'claude-sonnet-5-5';
  const total = { lus: 0, confirmes: 0, couvertures: 0, bnf: 0, openlibrary: 0, inventaire: 0, sansImage: 0, sansIsbn: 0, ambigu: 0 };
  const lignes = [], parIsbn = new Map();
  for (const [photo, parModele] of Object.entries(lire(fichier))) {
    const livres = (parModele[modele] ?? []).filter((l) => !illisible(l.titre));
    // 4 livres à la fois : la BnF répond moins bien quand on enchaîne les requêtes.
    for (let i = 0; i < livres.length; i += 4) {
      const res = await Promise.all(livres.slice(i, i + 4).map(async (l) => {
        const { etat } = await verifierLivre(l);
        const essayes = new Set();
        return { l, etat, essayes, image: etat === 'confirme' ? await couverture(l, essayes) : undefined };
      }));
      for (const { l, etat, essayes, image } of res) {
        total.lus++;
        if (etat !== 'confirme') continue;
        total.confirmes++;
        const raison = image?.ambigu ? 'ambigu' : image ? null : essayes.size ? 'sansImage' : 'sansIsbn';
        if (raison) total[raison]++;
        else {
          total.couvertures++;
          total[image.source]++;
          (parIsbn.get(image.isbn) ?? parIsbn.set(image.isbn, []).get(image.isbn)).push(l.titre);
        }
        const quoi = { ambigu: 'titre ambigu', sansImage: 'pas d\'image', sansIsbn: 'pas d\'ISBN' }[raison] ?? `[${image.source}](${image.url})`;
        lignes.push(`| ${photo} | ${l.titre} | ${l.auteur ?? ''} | ${image?.titre ?? ''} | ${quoi} | |`.replace(/\n/g, ' '));
      }
      process.stdout.write('.');
    }
  }
  const partages = [...parIsbn].filter(([, t]) => new Set(t).size > 1).map(([isbn, t]) => `${isbn} : ${t.join(' / ')}`);
  const sortie = [
    '# Couvertures des livres d\'étagère confirmés', '',
    `Bilan : \`${fichier}\`, modèle ${modele}. ${total.lus} livres lus (hors illisibles), ${total.confirmes} confirmés au catalogue.`, '',
    `**${total.couvertures} couvertures** : BnF ${total.bnf}, Open Library ${total.openlibrary}, Inventaire ${total.inventaire}. Sans couverture : ${total.sansImage} avec un ISBN mais sans image, ${total.sansIsbn} sans aucun ISBN, ${total.ambigu} au titre ambigu (sans auteur lu, plusieurs livres de ce titre).`, '',
    `Une même image pour des titres différents : ${partages.join(' ; ') || 'aucune'}.`, '',
    '| photo | titre lu | auteur lu | titre de la notice qui donne l\'image | image | juste ? |', '|---|---|---|---|---|---|', ...lignes, '',
  ];
  writeFileSync('test-ocr/resultats-couvertures-etagere.md', sortie.join('\n'));
  console.log('\n' + sortie.slice(2, 7).join('\n'));
}
