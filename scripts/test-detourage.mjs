// Teste le détourage des couvertures : Claude Haiku donne les quatre coins de la couverture, en plus de la lecture,
// puis src/lib/detourage.ts redresse et recadre la photo.
// Lancer : node --env-file=.env scripts/test-detourage.mjs [dossier]   (ANTHROPIC_API_KEY dans .env ; dossier par défaut test-ocr/couvertures)
// Écrit les images dans test-ocr/couvertures-detourees/ et le bilan dans test-ocr/resultats-detourage.md.
import Anthropic from '@anthropic-ai/sdk';
import sharp from 'sharp';
import { mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join, extname, basename } from 'node:path';
import { CONSIGNE_COUVERTURE, MODELE_COUVERTURE, SCHEMA_COUVERTURE, nettoyerLecture } from '../src/lib/couverture.ts';
import { coinsValides, redresser } from '../src/lib/detourage.ts';

const dossier = process.argv[2] ?? 'test-ocr/couvertures';
const sortie = 'test-ocr/couvertures-detourees';
mkdirSync(sortie, { recursive: true });
const photos = readdirSync(dossier).filter((f) => /\.(jpe?g|png|webp)$/i.test(extname(f))).sort();

const point = { type: 'object', properties: { x: { type: 'integer' }, y: { type: 'integer' } }, required: ['x', 'y'], additionalProperties: false };
const schema = {
  ...SCHEMA_COUVERTURE,
  properties: {
    ...SCHEMA_COUVERTURE.properties,
    coins: {
      type: 'object',
      properties: { haut_gauche: point, haut_droit: point, bas_droit: point, bas_gauche: point },
      required: ['haut_gauche', 'haut_droit', 'bas_droit', 'bas_gauche'],
      additionalProperties: false,
    },
  },
  required: [...SCHEMA_COUVERTURE.required, 'coins'],
};
const consigne = (l, h) => `${CONSIGNE_COUVERTURE}
- L'image fait ${l} × ${h} pixels, origine en haut à gauche. Dans « coins », donne en pixels les quatre coins de la couverture du livre : le bord physique du livre, pas le texte ni l'illustration.
- Nomme les coins selon la couverture lue à l'endroit, pas selon la photo : « haut_gauche » est le coin en haut à gauche quand on lit le titre, même si le livre est couché ou à l'envers sur la photo.`;

const ia = new Anthropic();
let coutTotal = 0;
const bilan = ['# Test du détourage des couvertures', '', `Lancé le ${new Date().toISOString().slice(0, 10)}, ${photos.length} photos, ${MODELE_COUVERTURE}.`, '',
  'À gauche, la photo telle qu\'envoyée, avec en rouge les coins donnés par Haiku ; à droite, la couverture redressée.', ''];

for (const photo of photos) {
  console.log(photo);
  // Comme l'appli : la photo réduite à 1200 px, en JPEG ; Haiku la voit à cette taille, sans la réduire (moins de 4 784 jetons visuels).
  const { data: jpeg, info } = await sharp(join(dossier, photo)).rotate().resize(1200, 1200, { fit: 'inside' }).jpeg({ quality: 85 }).toBuffer({ resolveWithObject: true });
  const debut = Date.now();
  const r = await ia.messages.create({
    model: MODELE_COUVERTURE,
    max_tokens: 2000,
    output_config: { effort: 'low', format: { type: 'json_schema', schema } },
    messages: [{ role: 'user', content: [
      { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: jpeg.toString('base64') } },
      { type: 'text', text: consigne(info.width, info.height) },
    ] }],
  });
  const duree = Date.now() - debut;
  const cout = (r.usage.input_tokens * 0.1 + r.usage.output_tokens * 0.5) / 1e6;
  coutTotal += cout;
  const texte = r.content.find((b) => b.type === 'text')?.text;
  const brut = texte ? JSON.parse(texte) : {};
  const lu = nettoyerLecture(brut);
  const c = brut.coins;
  const nom = basename(photo, extname(photo));

  const poly = c ? [c.haut_gauche, c.haut_droit, c.bas_droit, c.bas_gauche].map((p) => `${p.x},${p.y}`).join(' ') : '';
  const trace = Buffer.from(`<svg width="${info.width}" height="${info.height}"><polygon points="${poly}" fill="none" stroke="red" stroke-width="5"/></svg>`);
  const annotee = await sharp(jpeg).composite([{ input: trace }]).jpeg().toBuffer();
  await sharp(annotee).resize(400).jpeg().toFile(join(sortie, `${nom}-coins.jpg`));

  let resultat = 'coins invalides : pas de détourage';
  if (c && coinsValides(c, info.width, info.height)) {
    const { data, info: brutInfo } = await sharp(jpeg).raw().toBuffer({ resolveWithObject: true });
    const droit = redresser({ data, width: brutInfo.width, height: brutInfo.height, channels: brutInfo.channels }, c, 600, 0.015);
    const fichier = join(sortie, `${nom}-detouree.jpg`);
    // normalise : un contraste automatique léger, pour une photo un peu terne.
    const { size } = await sharp(Buffer.from(droit.data), { raw: { width: droit.width, height: droit.height, channels: droit.channels } })
      .normalise().jpeg({ quality: 80 }).toFile(fichier);
    resultat = `<img src="couvertures-detourees/${nom}-detouree.jpg" width="200"> (${droit.width} × ${droit.height}, ${Math.round(size / 1024)} Ko)`;
  }
  bilan.push(`## ${photo}`, '', `<img src="couvertures-detourees/${nom}-coins.jpg" width="300"> ${resultat}`, '',
    `Lu : ${lu.titre ?? '—'} / ${lu.auteur ?? '—'} / ${lu.editeur ?? '—'}. Haiku : ${(duree / 1000).toFixed(1)} s, ${r.usage.input_tokens} + ${r.usage.output_tokens} jetons, ${cout.toFixed(4)} $.`, '',
    'Détourage juste ? ', '');
}
bilan.push(`**Coût total : ${coutTotal.toFixed(4)} $.**`, '');
writeFileSync('test-ocr/resultats-detourage.md', bilan.join('\n'));
console.log('Écrit : test-ocr/resultats-detourage.md');
