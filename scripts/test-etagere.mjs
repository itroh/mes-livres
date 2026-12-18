// Teste la photo d'étagère par l'API (V2, H1) : le comptage, l'identification et la place de chaque tranche sur la photo,
// pour Claude Haiku 5.5 et Claude Sonnet 5.5 côte à côte.
// Lancer : node --env-file=.env scripts/test-etagere.mjs [filtre]   (ANTHROPIC_API_KEY dans .env ; MODELES=claude-haiku-5-5 pour un seul modèle ; TOURNER=90 pour tourner la photo d'un quart de tour)
// Écrit les photos annotées dans test-ocr/etageres/ et le bilan dans test-ocr/resultats-etageres.md, à noter à la main.
import Anthropic from '@anthropic-ai/sdk';
import sharp from 'sharp';
import assert from 'node:assert/strict';
import { mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join, extname, basename } from 'node:path';

const MODELES = (process.env.MODELES ?? 'claude-haiku-5-5,claude-sonnet-5-5').split(',');
// $ par million de jetons (entrée, sortie), d'après la grille officielle du 2026-11-03.
const PRIX = { 'claude-haiku-5-5': [0.1, 0.5], 'claude-sonnet-5-5': [2, 10] };
const EFFORT = process.env.EFFORT ?? 'medium';
// Quart de tour en plus, sens horaire (TOURNER=90) : les tranches qui se lisent de bas en haut passent à l'horizontale.
const TOURNER = Number(process.env.TOURNER ?? 0);
const SUFFIXE = TOURNER ? `-tournee-${TOURNER}` : '';

/** La taille à laquelle Claude verrait l'image (2 576 px de côté, 4 784 jetons visuels au plus) : on l'envoie déjà à cette taille,
 * pour que les cadres rendus soient en pixels de l'image envoyée. */
export function tailleEnvoi(l, h, cote = 2576, jetons = 4784) {
  const tient = (w, y) => Math.ceil(w / 28) * 28 <= cote && Math.ceil(y / 28) * 28 <= cote && Math.ceil(w / 28) * Math.ceil(y / 28) <= jetons;
  if (tient(l, h)) return [l, h];
  if (h > l) return tailleEnvoi(h, l, cote, jetons).reverse();
  let bas = 1, haut = l;
  while (bas + 1 < haut) {
    const m = (bas + haut) >> 1;
    if (tient(m, Math.max(Math.round(m * h / l), 1))) bas = m; else haut = m;
  }
  return [bas, Math.max(Math.round(bas * h / l), 1)];
}
assert.deepEqual(tailleEnvoi(1000, 800), [1000, 800]);
const [tl, th] = tailleEnvoi(4000, 3000);
assert.ok(Math.ceil(tl / 28) * Math.ceil(th / 28) <= 4784 && tl <= 2576);

// La consigne de référence (DEC-03, EXPLORATION.md), plus la place de chaque tranche.
const consigne = (l, h) => `Tu inventories des livres à partir d'une photo d'étagère.
Règles :
- Ne compte que les livres de l'étagère principale, celle qui est entièrement visible. Ignore les étagères coupées en haut ou en bas de la photo.
- Ignore tout ce qui n'est pas un livre (objets, magazines, cadres, papiers).
- Un livre dont tu ne lis pas le titre est quand même compté, avec le titre « illisible ». N'invente rien, ne complète pas de mémoire.
- Compte aussi les livres couchés à plat sur cette étagère (en pile, posés sur les livres debout ou à côté) : ce sont des livres de l'étagère principale.
- Donne d'abord les livres debout, de gauche à droite, puis les livres couchés, pile par pile de gauche à droite et de haut en bas.
- L'image fait ${l} × ${h} pixels, origine en haut à gauche. Pour chaque livre, « cadre » est le rectangle de sa tranche visible, en pixels : x1, y1 en haut à gauche, x2, y2 en bas à droite.
- Un champ que tu ne lis pas reste une chaîne vide.`;

const nombre = { type: 'integer' };
const SCHEMA = {
  type: 'object',
  properties: {
    livres: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          titre: { type: 'string' }, auteur: { type: 'string' }, editeur: { type: 'string' },
          cadre: { type: 'object', properties: { x1: nombre, y1: nombre, x2: nombre, y2: nombre }, required: ['x1', 'y1', 'x2', 'y2'], additionalProperties: false },
        },
        required: ['titre', 'auteur', 'editeur', 'cadre'],
        additionalProperties: false,
      },
    },
  },
  required: ['livres'],
  additionalProperties: false,
};

const echapper = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/\|/g, '\\|');

const dossier = 'test-ocr/photos';
const sortie = 'test-ocr/etageres';
mkdirSync(sortie, { recursive: true });
const photos = readdirSync(dossier).filter((f) => /\.(jpe?g|png|webp)$/i.test(extname(f)) && f.includes(process.argv[2] ?? '')).sort();
if (!photos.length) throw new Error(`Aucune photo dans ${dossier}.`);

const ia = new Anthropic();
const couts = Object.fromEntries(MODELES.map((m) => [m, 0]));
const bilan = ['# Test de la photo d\'étagère par l\'API', '',
  `Lancé le ${new Date().toISOString().slice(0, 10)}, ${photos.length} photos, ${MODELES.join(' et ')}, effort ${EFFORT}${TOURNER ? `, photo tournée de ${TOURNER}° (sens horaire)` : ''}.`, '',
  'Pour chaque photo et chaque modèle : la photo avec les cadres numérotés rendus par le modèle (vert : titre lu ; rouge : illisible), puis la liste. À remplir : les livres réels, et « juste ? » (titre et auteur) et « cadre ? » (le cadre est sur la bonne tranche) pour chaque ligne.', ''];

for (const photo of photos) {
  const nom = basename(photo, extname(photo));
  // rotate() sans angle applique l'orientation EXIF ; le quart de tour demandé se fait ensuite, sur une copie sans perte.
  const droite = await sharp(join(dossier, photo)).rotate().png().toBuffer();
  const image = sharp(droite).rotate(TOURNER);
  const { width: lo, height: ho } = await sharp(await image.clone().png().toBuffer()).metadata();
  const [l, h] = tailleEnvoi(lo, ho);
  const jpeg = await image.resize(l, h).jpeg({ quality: 85 }).toBuffer();
  bilan.push(`## ${photo}`, '', `Envoyée en ${l} × ${h} px. Livres réels sur l'étagère principale : ___`, '');

  for (const modele of MODELES) {
    console.log(`${photo} · ${modele}`);
    const debut = Date.now();
    let r;
    try {
      r = await ia.messages.create({
        model: modele,
        max_tokens: 16000,
        output_config: { effort: EFFORT, format: { type: 'json_schema', schema: SCHEMA } },
        messages: [{ role: 'user', content: [
          { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: jpeg.toString('base64') } },
          { type: 'text', text: consigne(l, h) },
        ] }],
      });
    } catch (e) {
      if (e instanceof Anthropic.AuthenticationError) throw new Error('Clé refusée : vérifier ANTHROPIC_API_KEY dans .env.');
      if (e instanceof Anthropic.RateLimitError) throw new Error(`Limite atteinte : ${e.message}`);
      if (e instanceof Anthropic.APIError) { bilan.push(`### ${modele}`, '', `Erreur de l'API : ${e.status} ${e.message}`, ''); continue; }
      throw e;
    }
    const duree = ((Date.now() - debut) / 1000).toFixed(1);
    const [pe, ps] = PRIX[modele];
    const cout = (r.usage.input_tokens * pe + r.usage.output_tokens * ps) / 1e6;
    couts[modele] += cout;
    const entete = `Durée : ${duree} s. Jetons : ${r.usage.input_tokens} en entrée, ${r.usage.output_tokens} en sortie. Coût : ${cout.toFixed(4)} $.`;
    if (r.stop_reason !== 'end_turn') {
      bilan.push(`### ${modele}`, '', entete, '', `Réponse incomplète : ${r.stop_reason}${r.stop_details?.explanation ? `, ${r.stop_details.explanation}` : ''}.`, '');
      continue;
    }
    const livres = JSON.parse(r.content.find((b) => b.type === 'text').text).livres;

    // Les cadres numérotés, dessinés sur la photo envoyée.
    const traits = livres.map((b, i) => {
      const { x1, y1, x2, y2 } = b.cadre;
      const couleur = /illisible/i.test(b.titre) || !b.titre ? 'red' : 'lime';
      return `<rect x="${x1}" y="${y1}" width="${Math.max(x2 - x1, 1)}" height="${Math.max(y2 - y1, 1)}" fill="none" stroke="${couleur}" stroke-width="4"/>
        <text x="${(x1 + x2) / 2}" y="${Math.max(y1 - 8, 30)}" font-size="34" font-family="sans-serif" font-weight="bold" text-anchor="middle" fill="${couleur}" stroke="black" stroke-width="1.5">${i + 1}</text>`;
    }).join('');
    const fichier = `${nom}-${modele}${SUFFIXE}.jpg`;
    const calque = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${l}" height="${h}" viewBox="0 0 ${l} ${h}">${traits}</svg>`);
    // Dans un même pipeline, sharp réduit avant de composer : on compose d'abord, on réduit ensuite.
    const annotee = await sharp(jpeg).composite([{ input: calque }]).toBuffer();
    await sharp(annotee).resize(1200, 1200, { fit: 'inside' }).jpeg({ quality: 80 }).toFile(join(sortie, fichier));
    writeFileSync(join(sortie, fichier.replace(/\.jpg$/, '.json')), JSON.stringify({ largeur: l, hauteur: h, tournee: TOURNER, livres }, null, 1));

    bilan.push(`### ${modele}`, '', entete, `Livres comptés : ${livres.length}.`, '', `<img src="etageres/${fichier}" width="700">`, '',
      '| n° | titre | auteur | éditeur | juste ? | cadre ? |', '|---|---|---|---|---|---|',
      ...livres.map((b, i) => `| ${i + 1} | ${echapper(b.titre)} | ${echapper(b.auteur)} | ${echapper(b.editeur)} |  |  |`), '');
  }
}

bilan.push('## Coût total', '', ...MODELES.map((m) => `- ${m} : ${couts[m].toFixed(4)} $ pour ${photos.length} photos, soit ${(couts[m] / photos.length).toFixed(4)} $ par photo.`), '');
writeFileSync(`test-ocr/resultats-etageres${SUFFIXE}.md`, bilan.join('\n'));
console.log(MODELES.map((m) => `${m} : ${couts[m].toFixed(4)} $`).join(' · '), `→ test-ocr/resultats-etageres${SUFFIXE}.md`);
