// Teste les sources ISBN (H3) : la BnF (notice et couverture), Inventaire.io puis Open Library (DEC-06), sur une liste d'ISBN réels.
// Lancer : node scripts/test-isbn.mjs [test-ocr/isbn.txt]
// Le fichier d'entrée a une ligne par livre : « <photo> <isbn> » ; une ligne commençant par # est ignorée.
// Écrit test-ocr/resultats-isbn.md : une fiche par livre, à noter à la main (colonne « juste ? » de la cascade), puis le total.
import { readFile, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const UA = { 'User-Agent': 'mes-livres-test/0.1' };
const CHAMPS = ['titre', 'auteur', 'editeur', 'annee', 'couverture'];

export function isbnValide(isbn) {
  const c = isbn.replace(/[^0-9X]/gi, '');
  if (c.length !== 13) return false;
  const somme = [...c].reduce((s, d, i) => s + Number(d) * (i % 2 ? 3 : 1), 0);
  return somme % 10 === 0;
}
assert.equal(isbnValide('978-2-07-079219-1'), true);
assert.equal(isbnValide('9782070792192'), false);

const entites = (s) => s.replace(/&apos;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

export const annee = (d = '') => d.match(/\d{4}/)?.[0] ?? '';
assert.equal(annee('DL 2012'), '2012');

// Lecture d'une notice UNIMARC de la BnF (recordSchema=unimarcXchange) : on garde les auteurs selon leur rôle.
const ROLES_AUTEUR = new Set(['070', '440']); // 070 auteur, 440 illustrateur ou dessinateur ; 730 traducteur écarté
export function lireUnimarc(xml) {
  const zones = [...xml.matchAll(/<mxc:datafield tag="(\d{3})"[^>]*>([\s\S]*?)<\/mxc:datafield>/g)].map(([, tag, corps]) => ({
    tag,
    sf: [...corps.matchAll(/<mxc:subfield code="(.)">([^<]*)<\/mxc:subfield>/g)].map(([, code, v]) => [code, entites(v)]),
  }));
  const zone = (tag) => zones.find((z) => z.tag === tag);
  const val = (z, code) => z?.sf.find(([c]) => c === code)?.[1] ?? '';
  const titreZ = zone('200');
  const sousTitre = val(titreZ, 'e');
  const auteurs = zones
    .filter((z) => ['700', '701', '702'].includes(z.tag) && z.sf.some(([c, v]) => c === '4' && ROLES_AUTEUR.has(v)))
    .map((z) => [val(z, 'b'), val(z, 'a')].filter(Boolean).join(' '));
  const editeurs = zones.filter((z) => z.tag === '214' || z.tag === '210').flatMap((z) => z.sf.filter(([c]) => c === 'c').map(([, v]) => v));
  return {
    titre: val(titreZ, 'a') + (sousTitre ? ` : ${sousTitre}` : ''),
    auteur: [...new Set(auteurs)].join(', '),
    editeur: [...new Set(editeurs)].join(', '),
    annee: val(zone('100'), 'a').slice(9, 13).trim() || annee(val(zone('214') ?? zone('210'), 'd')),
  };
}
{
  const sf = (c, v) => `<mxc:subfield code="${c}">${v}</mxc:subfield>`;
  const df = (tag, ...s) => `<mxc:datafield tag="${tag}" ind1=" " ind2=" ">${s.join('')}</mxc:datafield>`;
  const notice = lireUnimarc([
    df('100', sf('a', '20241126d2024    m  y0frey50      ba')),
    df('200', sf('a', 'Champs de bataille'), sf('e', "l'histoire enfouie du remembrement")),
    df('214', sf('c', '"La Revue dessinée"'), sf('c', 'Delcourt'), sf('d', 'DL 2024')),
    df('700', sf('a', 'Léraud'), sf('b', 'Inès'), sf('4', '070')),
    df('701', sf('a', 'Van Hove'), sf('b', 'Pierre'), sf('4', '440')),
    df('702', sf('a', 'Suzuki'), sf('b', 'Kenzo'), sf('4', '730')),
  ].join(''));
  assert.deepEqual(notice, {
    titre: "Champs de bataille : l'histoire enfouie du remembrement",
    auteur: 'Inès Léraud, Pierre Van Hove',
    editeur: '"La Revue dessinée", Delcourt',
    annee: '2024',
  });
}

async function chrono(f) {
  const t = Date.now();
  const r = await f();
  return { ...r, ms: Date.now() - t };
}

async function bnf(isbn) {
  const q = encodeURIComponent(`bib.fuzzyISBN all "${isbn}"`);
  const rep = await fetch(`https://catalogue.bnf.fr/api/SRU?version=1.2&operation=searchRetrieve&recordSchema=unimarcXchange&maximumRecords=3&query=${q}`, { headers: UA });
  if (!rep.ok) return { erreur: `HTTP ${rep.status}` };
  const xml = await rep.text();
  const notices = Number(xml.match(/<srw:numberOfRecords>(\d+)/)?.[1] ?? 0);
  if (!notices) return { notices };
  // shortcut: on prend la première notice quand il y en a plusieurs ; la règle de choix reste à décider.
  const premier = xml.split('<srw:record>')[1];
  const ark = premier.match(/<srw:recordIdentifier>([^<]+)/)?.[1] ?? '';
  return { notices, ark, ...lireUnimarc(premier) };
}

// Un livre sans couverture renvoie une erreur 500 : ce n'est pas une panne (doc du Service Couvertures).
async function couvertureBnf(isbn) {
  const url = `https://openapi.bnf.fr/couverture/image/image/recupererImage?EAN=${isbn}&couverture=1`;
  const rep = await fetch(url, { headers: UA });
  return rep.ok && rep.headers.get('content-type')?.startsWith('image/') ? url : '';
}

async function openLibrary(isbn) {
  const rep = await fetch(`https://openlibrary.org/api/books?bibkeys=ISBN:${isbn}&format=json&jscmd=data`, { headers: UA });
  if (!rep.ok) return { erreur: `HTTP ${rep.status}` };
  const d = (await rep.json())[`ISBN:${isbn}`];
  if (!d) return { notices: 0 };
  return {
    notices: 1,
    titre: d.subtitle ? `${d.title} : ${d.subtitle}` : d.title,
    auteur: (d.authors ?? []).map((a) => a.name).join(', '),
    editeur: (d.publishers ?? []).map((p) => p.name).join(', '),
    annee: annee(d.publish_date),
    couverture: d.cover?.large ?? '',
  };
}

// Inventaire.io (données CC0) : l'édition, puis son œuvre et ses auteurs, puis l'éditeur ; un appel par niveau.
// Lecture seule : jamais le paramètre autocreate, qui écrit dans leur base (AGENTS.md).
async function entites_inv(uris) {
  if (!uris.length) return {};
  const rep = await fetch(`https://inventaire.io/api/entities/by-uris?uris=${encodeURIComponent(uris.join('|'))}`, { headers: UA });
  return rep.ok ? (await rep.json()).entities ?? {} : {};
}
const libelle = (e) => e?.labels?.fr ?? Object.values(e?.labels ?? {})[0] ?? '';
async function inventaire(isbn) {
  const edition = Object.values(await entites_inv([`isbn:${isbn}`]))[0];
  if (!edition) return { notices: 0 };
  const c = edition.claims ?? {};
  const oeuvres = Object.values(await entites_inv(c['wdt:P629'] ?? []));
  const auteurs = await entites_inv(oeuvres.flatMap((o) => o.claims?.['wdt:P50'] ?? []));
  const editeurs = await entites_inv(c['wdt:P123'] ?? []);
  return {
    notices: 1,
    titre: c['wdt:P1476']?.[0] ?? libelle(edition),
    auteur: Object.values(auteurs).map(libelle).filter(Boolean).join(', '),
    editeur: Object.values(editeurs).map(libelle).filter(Boolean).join(', '),
    annee: annee(c['wdt:P577']?.[0]),
    couverture: edition.image?.url ? `https://inventaire.io${edition.image.url}` : '',
  };
}

const cellule = (v) => (v ? String(v).replace(/\|/g, '\\|') : '*vide*');

const fichier = process.argv[2] ?? 'test-ocr/isbn.txt';
const livres = (await readFile(fichier, 'utf8'))
  .split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#'))
  .map((l) => { const [photo, isbn] = l.split(/\s+/); return { photo, isbn: isbn.replace(/-/g, '') }; });

// La fiche que l'appli montrerait (RM-09) : chaque champ vient de la première source, dans l'ordre, qui le donne.
export function cascade(...sources) {
  const trouvees = sources.filter((s) => s.notices);
  if (!trouvees.length) return { notices: 0 };
  const fiche = { notices: 1, ms: sources.reduce((t, s) => t + (s.ms ?? 0), 0) };
  for (const c of CHAMPS) fiche[c] = trouvees.find((s) => s[c])?.[c] ?? '';
  return fiche;
}
assert.deepEqual(cascade({ notices: 1, titre: 'T', auteur: 'A', couverture: '' }, { notices: 1, titre: 'X', couverture: 'url' }),
  { notices: 1, ms: 0, titre: 'T', auteur: 'A', editeur: '', annee: '', couverture: 'url' });
assert.equal(cascade({ notices: 0 }, { notices: 0 }, { notices: 1, titre: 'J' }).titre, 'J');
assert.equal(cascade({ notices: 0 }, { notices: 0 }).notices, 0);

const total = Object.fromEntries(['bnf', 'openlibrary', 'inventaire', 'cascade'].map((s) => [s, { trouves: 0, ms: 0 }]));
for (const s of Object.values(total)) for (const c of CHAMPS) s[c] = 0;
const sortie = [`# Test des sources ISBN (H3)\n\nLancé le ${new Date().toISOString().slice(0, 10)}, ${livres.length} livres. Colonne « juste ? » à remplir à la main pour la fiche de la cascade : oui, non, ou la bonne valeur.\n`];

for (const { photo, isbn } of livres) {
  console.log(`${photo} ${isbn}…`);
  const b = await chrono(() => bnf(isbn));
  if (b.notices) b.couverture = await couvertureBnf(isbn);
  const o = await chrono(() => openLibrary(isbn));
  const i = await chrono(() => inventaire(isbn));
  const f = cascade(b, i, o);
  for (const [nom, r] of [['bnf', b], ['openlibrary', o], ['inventaire', i], ['cascade', f]]) {
    total[nom].ms += r.ms ?? 0;
    if (!r.notices) continue;
    total[nom].trouves++;
    for (const c of CHAMPS) if (r[c]) total[nom][c]++;
  }
  sortie.push(`## ${photo} · ISBN ${isbn}${isbnValide(isbn) ? '' : ' (clé de contrôle fausse : ISBN mal lu ?)'}\n`);
  sortie.push(`BnF : ${b.erreur ?? `${b.notices} notice(s)`}${b.ark ? ` (${b.ark})` : ''}, ${b.ms} ms. Open Library : ${o.erreur ?? `${o.notices} notice(s)`}, ${o.ms} ms. Inventaire : ${i.notices} notice(s), ${i.ms} ms.\n`);
  sortie.push('| Champ | BnF | Open Library | Inventaire | Cascade (fiche montrée) | juste ? |\n|---|---|---|---|---|---|');
  const vue = (r, c) => (r.notices ? cellule(r[c]) : '—');
  for (const c of CHAMPS) sortie.push(`| ${c} | ${vue(b, c)} | ${vue(o, c)} | ${vue(i, c)} | ${vue(f, c)} |  |`);
  sortie.push('');
  await new Promise((r) => setTimeout(r, 500)); // rester discret avec les deux services
}

const n = livres.length;
const pct = (x, sur) => (sur ? `${x}/${sur} (${Math.round((100 * x) / sur)} %)` : '—');
sortie.push('## Total (champs présents, avant la notation à la main)\n');
sortie.push('| Source | Fiches trouvées | ' + CHAMPS.join(' | ') + ' | Temps moyen |');
sortie.push('|---|---|' + CHAMPS.map(() => '---').join('|') + '|---|');
for (const [nom, s] of Object.entries(total)) {
  sortie.push(`| ${nom} | ${pct(s.trouves, n)} | ${CHAMPS.map((c) => pct(s[c], s.trouves)).join(' | ')} | ${Math.round(s.ms / n)} ms |`);
}
await writeFile('test-ocr/resultats-isbn.md', sortie.join('\n') + '\n');
console.log('Écrit test-ocr/resultats-isbn.md');
