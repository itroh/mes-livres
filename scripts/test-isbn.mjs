// Teste les sources ISBN (H3) : la BnF (notice et couverture) puis Open Library, sur une liste d'ISBN réels.
// Lancer : node scripts/test-isbn.mjs [test-ocr/isbn.txt]
// Le fichier d'entrée a une ligne par livre : « <photo> <isbn> » ; une ligne commençant par # est ignorée.
// Écrit test-ocr/resultats-isbn.md : une fiche par livre, à noter à la main (colonnes « juste ? »), puis le total.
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

// Nettoyage des champs Dublin Core de la BnF (voir AGENTS.md, « Sources ISBN »).
export const titreBnf = (t) => t.split(' / ')[0].trim();
export const auteurBnf = (c) => {
  const nom = c.replace(/\s*\(.*$/, '').replace(/\.\s*(Auteur|Illustrateur|Scénariste|Dessinateur).*$/i, '').trim();
  const [famille, prenom] = nom.split(', ');
  return prenom ? `${prenom} ${famille}` : famille;
};
export const editeurBnf = (p) => p.replace(/\s*\([^)]*\)\s*$/, '').trim();
export const annee = (d = '') => d.match(/\d{4}/)?.[0] ?? '';
assert.equal(titreBnf("Le monde d'hier / Stefan Zweig ; traduit de l'allemand"), "Le monde d'hier");
assert.equal(auteurBnf('Zweig, Stefan (1881-1942). Auteur du texte'), 'Stefan Zweig');
assert.equal(auteurBnf('Ponti, Claude. Auteur du texte'), 'Claude Ponti');
assert.equal(editeurBnf("l'École des loisirs (Paris)"), "l'École des loisirs");
assert.equal(annee('DL 2012'), '2012');

async function chrono(f) {
  const t = Date.now();
  const r = await f();
  return { ...r, ms: Date.now() - t };
}

async function bnf(isbn) {
  const q = encodeURIComponent(`bib.fuzzyISBN all "${isbn}"`);
  const rep = await fetch(`https://catalogue.bnf.fr/api/SRU?version=1.2&operation=searchRetrieve&recordSchema=dublincore&maximumRecords=3&query=${q}`, { headers: UA });
  if (!rep.ok) return { erreur: `HTTP ${rep.status}` };
  const xml = await rep.text();
  const notices = Number(xml.match(/<srw:numberOfRecords>(\d+)/)?.[1] ?? 0);
  if (!notices) return { notices };
  const premier = xml.split('<srw:record>')[1];
  const champ = (nom) => [...premier.matchAll(new RegExp(`<dc:${nom}[^>]*>([^<]*)</dc:${nom}>`, 'g'))].map((m) => entites(m[1]));
  const ark = premier.match(/<srw:recordIdentifier>([^<]+)/)?.[1] ?? '';
  return {
    notices,
    ark,
    titre: titreBnf(champ('title')[0] ?? ''),
    auteur: champ('creator').map(auteurBnf).join(', '),
    editeur: champ('publisher').map(editeurBnf).join(', '),
    annee: annee(champ('date')[0]),
    brut: { titre: champ('title')[0] ?? '', auteur: champ('creator').join(' | '), editeur: champ('publisher').join(' | ') },
  };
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

const cellule = (v) => (v ? String(v).replace(/\|/g, '\\|') : '*vide*');

const fichier = process.argv[2] ?? 'test-ocr/isbn.txt';
const livres = (await readFile(fichier, 'utf8'))
  .split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#'))
  .map((l) => { const [photo, isbn] = l.split(/\s+/); return { photo, isbn: isbn.replace(/-/g, '') }; });

const total = { bnf: { trouves: 0, ms: 0 }, openlibrary: { trouves: 0, ms: 0 } };
for (const s of Object.values(total)) for (const c of CHAMPS) s[c] = 0;
const sortie = [`# Test des sources ISBN (H3)\n\nLancé le ${new Date().toISOString().slice(0, 10)}, ${livres.length} livres. Colonnes « juste ? » à remplir à la main : oui, non.\n`];

for (const { photo, isbn } of livres) {
  console.log(`${photo} ${isbn}…`);
  const b = await chrono(() => bnf(isbn));
  if (b.notices) b.couverture = await couvertureBnf(isbn);
  const o = await chrono(() => openLibrary(isbn));
  for (const [nom, r] of [['bnf', b], ['openlibrary', o]]) {
    total[nom].ms += r.ms;
    if (!r.notices) continue;
    total[nom].trouves++;
    for (const c of CHAMPS) if (r[c]) total[nom][c]++;
  }
  sortie.push(`## ${photo} · ISBN ${isbn}${isbnValide(isbn) ? '' : ' (clé de contrôle fausse : ISBN mal lu ?)'}\n`);
  sortie.push(`BnF : ${b.erreur ?? `${b.notices} notice(s)`}${b.ark ? ` (${b.ark})` : ''}, ${b.ms} ms. Open Library : ${o.erreur ?? `${o.notices} notice(s)`}, ${o.ms} ms.\n`);
  sortie.push('| Champ | BnF | juste ? | Open Library | juste ? |\n|---|---|---|---|---|');
  for (const c of CHAMPS) sortie.push(`| ${c} | ${b.notices ? cellule(b[c]) : '—'} |  | ${o.notices ? cellule(o[c]) : '—'} |  |`);
  if (b.brut) sortie.push(`\nBnF brut : titre « ${b.brut.titre} » · auteur « ${b.brut.auteur} » · éditeur « ${b.brut.editeur} »`);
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
