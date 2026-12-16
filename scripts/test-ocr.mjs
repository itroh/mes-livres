// Test de l'OCR (BACKLOG « Now », H1 et H2) : photos d'étagères → Google Cloud Vision → Open Library.
// Lancer : node --env-file=.env scripts/test-ocr.mjs
// Écrit test-ocr/resultats.md, à comparer à la main avec les vraies étagères.
import { readdir, readFile, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

// Un bloc Vision → son texte, mots séparés par des espaces.
export const texteDuBloc = (bloc) =>
  bloc.paragraphs.flatMap((p) => p.words.map((w) => w.symbols.map((s) => s.text).join(''))).join(' ');

assert.equal(
  texteDuBloc({ paragraphs: [{ words: [{ symbols: [{ text: 'Le' }] }, { symbols: [{ text: 'Mo' }, { text: 'nde' }] }] }] }),
  'Le Monde',
);

async function lirePhoto(chemin, cle) {
  const reponse = await fetch(`https://vision.googleapis.com/v1/images:annotate?key=${cle}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      requests: [{ image: { content: (await readFile(chemin)).toString('base64') }, features: [{ type: 'DOCUMENT_TEXT_DETECTION' }] }],
    }),
  });
  const corps = await reponse.json();
  const resultat = corps.responses?.[0];
  if (!reponse.ok || resultat?.error) throw new Error(`Vision, ${chemin} : ${JSON.stringify(corps.error ?? resultat.error)}`);
  // shortcut: un bloc de texte = un livre ; une tranche peut donner plusieurs blocs (titre, auteur, logo), c'est ce que le test mesure.
  return (resultat.fullTextAnnotation?.pages ?? [])
    .flatMap((page) => page.blocks.map(texteDuBloc))
    .filter((texte) => texte.replace(/\W/g, '').length >= 3);
}

async function chercherLivre(texte) {
  const url = new URL('https://openlibrary.org/search.json');
  url.search = new URLSearchParams({ q: texte, limit: '1', fields: 'title,author_name,publisher' });
  const reponse = await fetch(url, { headers: { 'User-Agent': 'mes-livres-test-ocr' } });
  if (!reponse.ok) return { erreur: `Open Library ${reponse.status}` };
  return (await reponse.json()).docs?.[0] ?? null;
}

const cellule = (v) => String(v ?? '').replace(/\|/g, '/').replace(/\s+/g, ' ').trim() || '—';

const cle = process.env.GOOGLE_VISION_KEY;
if (!cle) throw new Error('GOOGLE_VISION_KEY manque : copier .env.example en .env et y mettre la clé.');

const dossier = 'test-ocr/photos';
const photos = (await readdir(dossier)).filter((f) => /\.(jpe?g|png|webp)$/i.test(f)).sort();
if (!photos.length) throw new Error(`Aucune photo JPEG, PNG ou WebP dans ${dossier}.`);

const lignes = ['# Résultats du test OCR', '', `Lancé le ${new Date().toISOString().slice(0, 10)}. À compléter à la main : le nombre réel de livres par photo, et la colonne « Juste ? ».`, ''];
for (const photo of photos) {
  const blocs = await lirePhoto(`${dossier}/${photo}`, cle);
  lignes.push(`## ${photo}`, '', `Blocs de texte détectés : **${blocs.length}**. Livres réels sur la photo : ___`, '');
  lignes.push('| # | Texte lu | Titre (Open Library) | Auteur | Éditeur | Juste ? |', '|---|---|---|---|---|---|');
  for (const [i, texte] of blocs.entries()) {
    const livre = await chercherLivre(texte);
    lignes.push(`| ${i + 1} | ${cellule(texte)} | ${cellule(livre?.erreur ?? livre?.title ?? 'non trouvé')} | ${cellule(livre?.author_name?.[0])} | ${cellule(livre?.publisher?.[0])} | |`);
  }
  lignes.push('');
  console.log(`${photo} : ${blocs.length} blocs`);
}
await writeFile('test-ocr/resultats.md', lignes.join('\n'));
console.log('Résultats : test-ocr/resultats.md');
