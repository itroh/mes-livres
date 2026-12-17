// Compare l'OCR (Tesseract.js, sur l'appareil, gratuit) et Claude Haiku (DEC-12) sur des photos de couvertures.
// Lancer : node --env-file=.env scripts/test-couvertures.mjs [dossier]   (ANTHROPIC_API_KEY dans .env ; dossier par défaut test-ocr/couvertures)
// Écrit test-ocr/resultats-couvertures.md, avec une colonne « juste ? » à remplir à la main.
import Anthropic from '@anthropic-ai/sdk';
import { createWorker } from 'tesseract.js';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, extname } from 'node:path';
import sharp from 'sharp';
import { MODELE_COUVERTURE, SCHEMA_COUVERTURE, consigneCouverture, nettoyerLecture } from '../src/lib/couverture.ts';
import { couvertureParTexte, requeteParTexte } from '../src/lib/fiche.ts';

const dossier = process.argv[2] ?? 'test-ocr/couvertures';
const TYPES = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp' };
const photos = readdirSync(dossier).filter((f) => TYPES[extname(f).toLowerCase()]).sort();
if (!photos.length) throw new Error(`Aucune photo dans ${dossier}.`);

// Ce que ferait l'appli avec l'OCR : sans comprendre la couverture, on suppose que le titre est le texte le plus grand, puis l'auteur.
function devinerParLaTaille(lignes) {
  const tri = [...lignes].sort((a, b) => b.hauteur - a.hauteur);
  return { titre: tri[0]?.texte ?? '', auteur: tri[1]?.texte ?? '', editeur: '' };
}

const cellule = (t) => (t || '—').replace(/\|/g, '/');
const ocr = await createWorker('fra');
const ia = new Anthropic();
let coutTotal = 0;
const sortie = [`# Test des couvertures : OCR et ${MODELE_COUVERTURE}`, '', `Lancé le ${new Date().toISOString().slice(0, 10)}, ${photos.length} photos.`, ''];

for (const photo of photos) {
  const chemin = join(dossier, photo);
  const octets = readFileSync(chemin);
  console.log(photo);

  let debut = Date.now();
  const { data } = await ocr.recognize(octets, {}, { blocks: true });
  const dureeOcr = Date.now() - debut;
  const lignes = (data.blocks ?? []).flatMap((b) => b.paragraphs.flatMap((p) => p.lines))
    .map((l) => ({ texte: l.text.replace(/\s+/g, ' ').trim(), hauteur: l.bbox.y1 - l.bbox.y0, confiance: Math.round(l.confidence) }))
    .filter((l) => l.confiance >= 50 && /\p{L}{2}/u.test(l.texte));
  const devine = devinerParLaTaille(lignes);

  // L'API refuse les images de plus de 5 Mo ; l'appli, elle, réduit la photo avant l'envoi.
  let lu = null, dureeIa = 0, noteIa = '';
  if (octets.length > 5_000_000) noteIa = 'photo trop lourde pour l\'API (plus de 5 Mo), à réduire';
  else {
    const taille = await sharp(octets).metadata();
    debut = Date.now();
    const r = await ia.messages.create({
      model: MODELE_COUVERTURE,
      max_tokens: 2000,
      output_config: { effort: 'low', format: { type: 'json_schema', schema: SCHEMA_COUVERTURE } },
      messages: [{ role: 'user', content: [
        { type: 'image', source: { type: 'base64', media_type: TYPES[extname(photo).toLowerCase()], data: octets.toString('base64') } },
        { type: 'text', text: consigneCouverture(taille.width, taille.height) },
      ] }],
    });
    dureeIa = Date.now() - debut;
    const texte = r.content.find((b) => b.type === 'text')?.text;
    lu = nettoyerLecture(texte ? JSON.parse(texte) : null);
    const cout = (r.usage.input_tokens * 0.1 + r.usage.output_tokens * 0.5) / 1e6;
    coutTotal += cout;
    noteIa = `${r.usage.input_tokens} jetons en entrée, ${r.usage.output_tokens} en sortie, ${cout.toFixed(4)} $`;
  }

  // DEC-13 : l'image du catalogue que l'appli proposerait, cherchée avec ce qui a été lu.
  const image = lu ? await couvertureParTexte(lu) : undefined;
  sortie.push(`## ${photo}`, '',
    '| Champ | OCR (le plus grand texte) | Claude Haiku | OCR juste ? | Haiku juste ? |', '|---|---|---|---|---|',
    ...['titre', 'auteur', 'editeur'].map((c) => `| ${c} | ${cellule(devine[c])} | ${cellule(lu?.[c])} |  |  |`), '',
    `Image du catalogue : ${image ? `![](${image.url}) (${image.source})` : 'aucune'}. Recherche : \`${lu ? requeteParTexte(lu) : '—'}\`. Bonne édition ? `, '',
    `Durées : OCR ${(dureeOcr / 1000).toFixed(1)} s (sur ce PC, plus lent sur un téléphone), Haiku ${(dureeIa / 1000).toFixed(1)} s. Haiku : ${noteIa}.`, '',
    '<details><summary>Tout le texte lu par l\'OCR (hauteur en pixels, confiance)</summary>', '',
    ...lignes.map((l) => `- ${l.texte} (${l.hauteur} px, ${l.confiance} %)`), '', '</details>', '');
}
await ocr.terminate();
sortie.push(`**Coût total de Haiku : ${coutTotal.toFixed(4)} $.**`, '');
writeFileSync('test-ocr/resultats-couvertures.md', sortie.join('\n'));
console.log('Écrit : test-ocr/resultats-couvertures.md');
