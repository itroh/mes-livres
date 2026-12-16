// Teste les sources ISBN (H3) avec le code de l'appli (src/lib/fiche.ts) : la BnF, Inventaire.io puis Open Library (DEC-06).
// Lancer : node scripts/test-isbn.mjs [test-ocr/isbn.txt]
// Le fichier d'entrée a une ligne par livre : « <photo> <isbn> » ; une ligne commençant par # est ignorée.
// Écrit test-ocr/resultats-isbn.md : une fiche par livre, à noter à la main (colonne « juste ? » de la cascade), puis le total.
import { readFile, writeFile } from 'node:fs/promises';
import { CHAMPS, isbn13, bnf, inventaire, openLibrary, cascade } from '../src/lib/fiche.ts';

const SOURCES = [['bnf', bnf], ['inventaire', inventaire], ['openlibrary', openLibrary]];

async function chrono(f) {
  const t = Date.now();
  const r = await f();
  return { ...r, ms: Date.now() - t };
}

const cellule = (v) => (v ? String(v).replace(/\|/g, '\\|') : '*vide*');
const etat = (r) => r.erreur ?? (r.notice ? 'trouvée' : 'introuvable');

const fichier = process.argv[2] ?? 'test-ocr/isbn.txt';
const livres = (await readFile(fichier, 'utf8'))
  .split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#'))
  .map((l) => { const [photo, isbn] = l.split(/\s+/); return { photo, isbn: isbn13(isbn) ?? isbn }; });

const total = Object.fromEntries([...SOURCES.map(([s]) => s), 'cascade'].map((s) => [s, { trouves: 0, ms: 0, ...Object.fromEntries(CHAMPS.map((c) => [c, 0])) }]));
const sortie = [`# Test des sources ISBN (H3)\n\nLancé le ${new Date().toISOString().slice(0, 10)}, ${livres.length} livres. Colonne « juste ? » à remplir à la main pour la fiche de la cascade : oui, non, ou la bonne valeur.\n`];

for (const { photo, isbn } of livres) {
  console.log(`${photo} ${isbn}…`);
  const reponses = [];
  for (const [nom, lire] of SOURCES) reponses.push([nom, await chrono(() => lire(isbn))]);
  const f = cascade(reponses);
  for (const [nom, r] of reponses) {
    total[nom].ms += r.ms;
    if (!r.notice) continue;
    total[nom].trouves++;
    for (const c of CHAMPS) if (r.notice[c]) total[nom][c]++;
  }
  if (f.trouve) total.cascade.trouves++;
  for (const c of CHAMPS) if (f.fiche[c]) total.cascade[c]++;

  sortie.push(`## ${photo} · ISBN ${isbn}${isbn13(isbn) ? '' : ' (clé de contrôle fausse : ISBN mal lu ?)'}\n`);
  sortie.push(reponses.map(([nom, r]) => `${nom} : ${etat(r)}, ${r.ms} ms`).join('. ') + '.\n');
  sortie.push('| Champ | BnF | Inventaire | Open Library | Cascade (fiche montrée) | Source | juste ? |\n|---|---|---|---|---|---|---|');
  const vue = (r, c) => (r.notice ? cellule(r.notice[c]) : '—');
  for (const c of CHAMPS) sortie.push(`| ${c} | ${reponses.map(([, r]) => vue(r, c)).join(' | ')} | ${f.trouve ? cellule(f.fiche[c]) : '—'} | ${f.sources[c] ?? ''} |  |`);
  sortie.push('');
  await new Promise((r) => setTimeout(r, 500)); // rester discret avec les services
}

const n = livres.length;
const pct = (x, sur) => (sur ? `${x}/${sur} (${Math.round((100 * x) / sur)} %)` : '—');
sortie.push('## Total (champs présents, avant la notation à la main)\n');
sortie.push('| Source | Fiches trouvées | ' + CHAMPS.join(' | ') + ' | Temps moyen |');
sortie.push('|---|---|' + CHAMPS.map(() => '---').join('|') + '|---|');
for (const [nom, s] of Object.entries(total)) {
  sortie.push(`| ${nom} | ${pct(s.trouves, n)} | ${CHAMPS.map((c) => pct(s[c], s.trouves)).join(' | ')} | ${nom === 'cascade' ? '' : `${Math.round(s.ms / n)} ms`} |`);
}
await writeFile('test-ocr/resultats-isbn.md', sortie.join('\n') + '\n');
console.log('Écrit test-ocr/resultats-isbn.md');
