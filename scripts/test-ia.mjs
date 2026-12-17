// Test d'un modèle d'IA sur les photos d'étagères (H1, DEC-03, DEC-04).
// Lancer : node --env-file=.env scripts/test-ia.mjs [filtre]   (ANTHROPIC_API_KEY dans .env ; MODELE=claude-sonnet-5-5 pour changer de modèle)
// Écrit test-ocr/resultats-<modele>.md, à comparer à la main avec les vraies étagères.
import { readdir, readFile, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import Anthropic from '@anthropic-ai/sdk';

const MODELE = process.env.MODELE ?? 'claude-haiku-5-5';
// Prix officiels en $ par million de jetons (entrée, sortie), pour estimer le coût.
const PRIX = { 'claude-haiku-5-5': { entree: 0.1, sortie: 0.5 }, 'claude-sonnet-5-5': { entree: 2, sortie: 10 } }[MODELE];
if (!PRIX) throw new Error(`Prix inconnu pour ${MODELE} : l'ajouter dans PRIX.`);

// Copie de « La consigne testée » de docs/PRODUCT.md : la garder identique.
const CONSIGNE = `Tu inventories des livres à partir d'une photo d'étagère.
Règles :
- Ne compte que les livres de l'étagère principale, celle qui est entièrement visible. Ignore les étagères coupées en haut ou en bas de la photo.
- Ignore tout ce qui n'est pas un livre (objets, magazines, cadres, papiers).
- Un livre dont tu ne lis pas le titre est quand même compté, avec le titre « illisible ». N'invente rien.
Réponds uniquement par :
1. Le nombre de livres comptés.
2. Un tableau, de gauche à droite : n°, titre, auteur, éditeur (vide si tu ne le lis pas).`;

const TYPES = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };
export const typeImage = (fichier) => TYPES[fichier.split('.').pop().toLowerCase()];
assert.equal(typeImage('a.JPEG'), 'image/jpeg');
assert.equal(typeImage('a.heic'), undefined);

const dossier = 'test-ocr/photos';
// Argument facultatif : ne tester que les photos dont le nom contient ce texte.
const photos = (await readdir(dossier)).filter((f) => typeImage(f) && f.includes(process.argv[2] ?? '')).sort();
if (!photos.length) throw new Error(`Aucune photo JPEG, PNG ou WebP dans ${dossier}.`);

const client = new Anthropic();
const lignes = [`# Test ${MODELE}`, '', `Lancé le ${new Date().toISOString().slice(0, 10)}, ${photos.length} photos.`, ''];
let cout = 0;

for (const photo of photos) {
  let reponse;
  try {
    reponse = await client.messages.create({
      model: MODELE,
      max_tokens: 16000,
      messages: [{
        role: 'user',
        content: [
          { type: 'image', source: { type: 'base64', media_type: typeImage(photo), data: (await readFile(`${dossier}/${photo}`)).toString('base64') } },
          { type: 'text', text: CONSIGNE },
        ],
      }],
    });
  } catch (erreur) {
    if (erreur instanceof Anthropic.AuthenticationError) throw new Error('Clé refusée : vérifier ANTHROPIC_API_KEY dans .env.');
    if (erreur instanceof Anthropic.RateLimitError) throw new Error(`Limite atteinte (quota ou plafond de dépense) : ${erreur.message}`);
    if (erreur instanceof Anthropic.APIError) throw new Error(`API, ${photo} : ${erreur.status} ${erreur.message}`);
    throw erreur;
  }
  const { input_tokens: entree, output_tokens: sortie } = reponse.usage;
  const coutPhoto = (entree * PRIX.entree + sortie * PRIX.sortie) / 1e6;
  cout += coutPhoto;
  const texte = reponse.stop_reason === 'refusal'
    ? `Refus du modèle : ${reponse.stop_details?.explanation ?? 'sans explication'}`
    : reponse.content.filter((b) => b.type === 'text').map((b) => b.text).join('\n');
  lignes.push(`## ${photo}`, '', `Jetons : ${entree} en entrée, ${sortie} en sortie. Coût : ${coutPhoto.toFixed(4)} $. Fin : ${reponse.stop_reason}.`, '', 'Livres réels sur l\'étagère principale : ___ · titre et auteur justes : ___', '', texte, '');
  console.log(`${photo} : ${entree} + ${sortie} jetons, ${coutPhoto.toFixed(4)} $`);
}

lignes.push(`**Coût total : ${cout.toFixed(4)} $.**`, '');
const sortieFichier = `test-ocr/resultats-${MODELE}.md`;
await writeFile(sortieFichier, lignes.join('\n'));
console.log(`Coût total : ${cout.toFixed(4)} $. Résultats : ${sortieFichier}`);
