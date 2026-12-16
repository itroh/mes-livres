// Cherche chaque livre d'un fichier de résultats dans Open Library (H2) et écrit des propositions à valider.
// Lancer : node scripts/completer-openlibrary.mjs test-ocr/resultats-claude-sonnet-5-5.md
// Écrit test-ocr/openlibrary-<fichier>.json, à charger dans scripts/noter-test.html avec le fichier de résultats.
import { readFile, writeFile } from 'node:fs/promises';
import { basename } from 'node:path';
import assert from 'node:assert/strict';

const norm = (s = '') => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
// Le titre sans les remarques de l'IA : « Les Technopères (n° de tome illisible) » → « Les Technopères ».
const titreNet = (t) => t.replace(/\([^)]*\)/g, '').replace(/\s+[–-]\s+tome.*$/i, '').trim();
const motsAuteur = (a) => norm(a).split(' ').filter((m) => m.length > 3);

// sûr : titre identique et, si l'IA a lu un auteur, au moins un nom commun. Sinon à valider.
export function classer(titre, auteur, docs) {
  if (!docs.length) return { confiance: 'aucun', propositions: [] };
  const mots = motsAuteur(auteur);
  const auteurOk = (d) => !mots.length || mots.some((m) => norm((d.author_name ?? []).join(' ')).includes(m));
  const propositions = docs.map((d) => ({
    titre: d.title,
    auteurs: (d.author_name ?? []).join(', '),
    editeur: d.publisher?.[0] ?? '',
    cle: d.key,
  }));
  const i = docs.findIndex((d) => norm(d.title) === norm(titre) && auteurOk(d));
  if (i >= 0) return { confiance: 'sur', propositions: [propositions[i]] };
  return { confiance: 'a-valider', propositions: propositions.slice(0, 3) };
}
assert.equal(classer('Black Op', 'Desberg', [{ title: 'Black op', author_name: ['Stephen Desberg'], key: 'k' }]).confiance, 'sur');
assert.equal(classer('Black Op', 'Martin', [{ title: 'Black op', author_name: ['Stephen Desberg'], key: 'k' }]).confiance, 'a-valider');
assert.equal(classer('X', '', []).confiance, 'aucun');
assert.equal(titreNet('Les Technopères (n° de tome illisible)'), 'Les Technopères');

async function chercher(titre, auteur) {
  const params = new URLSearchParams({ title: titre, limit: '10', fields: 'key,title,author_name,publisher,language' });
  if (auteur) params.set('author', auteur);
  const rep = await fetch(`https://openlibrary.org/search.json?${params}`, { headers: { 'User-Agent': 'mes-livres-test/0.1' } });
  if (!rep.ok) throw new Error(`Open Library ${rep.status} pour « ${titre} »`);
  const { docs } = await rep.json();
  // Les éditions françaises d'abord.
  return docs.sort((a, b) => (b.language?.includes('fre') ?? 0) - (a.language?.includes('fre') ?? 0));
}

const source = process.argv[2];
if (!source) throw new Error('Indiquer le fichier de résultats, par exemple test-ocr/resultats-claude-sonnet-5-5.md');
const md = await readFile(source, 'utf8');
const resultat = { source: basename(source), date: new Date().toISOString().slice(0, 10), photos: {} };
const compte = { sur: 0, 'a-valider': 0, aucun: 0, illisible: 0, erreur: 0 };

for (const bloc of md.split(/^## /m).slice(1)) {
  const nom = bloc.split('\n')[0].trim();
  // Même lecture des tableaux que scripts/noter-test.html.
  const lignes = [...bloc.matchAll(/^\|\s*\d+\s*\|([^|\n]*)\|([^|\n]*)\|([^|\n]*)\|/gm)];
  if (!lignes.length) continue;
  resultat.photos[nom] = [];
  for (const [, t, a] of lignes) {
    const titre = titreNet(t.trim());
    const auteur = a.trim().replace(/\(\?\)/g, '').replace(/^illisible$/i, '');
    if (!titre || norm(titre).startsWith('illisible')) {
      resultat.photos[nom].push({ confiance: 'illisible', propositions: [] });
      compte.illisible++;
      continue;
    }
    try {
      let docs = await chercher(titre, auteur);
      if (!docs.length && auteur) docs = await chercher(titre, '');
      const r = classer(titre, auteur, docs);
      resultat.photos[nom].push(r);
      compte[r.confiance]++;
    } catch (erreur) {
      resultat.photos[nom].push({ confiance: 'erreur', propositions: [], message: erreur.message });
      compte.erreur++;
    }
    process.stdout.write('.');
  }
}

const sortie = `test-ocr/openlibrary-${basename(source, '.md')}.json`;
await writeFile(sortie, JSON.stringify(resultat, null, 2));
console.log(`\nSûrs : ${compte.sur}, à valider : ${compte['a-valider']}, introuvables : ${compte.aucun}, illisibles (non cherchés) : ${compte.illisible}, erreurs : ${compte.erreur}. Fichier : ${sortie}`);
