// Note chaque essai de la photo d'étagère (V2) contre la référence corrigée à la main : livres justes, auteurs faux, en trop, oubliés.
// Lancer : node scripts/note-etageres.mjs   (lit test-ocr/reference-etageres.md et test-ocr/resultats-etageres*.md)
// Écrit test-ocr/notes-etageres.md.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';

import { illisible, memeAuteur, ressemblance } from '../src/lib/etagere.ts';

/** Associe les livres lus aux livres réels, les plus ressemblants d'abord. */
export function noter(reference, lus) {
  const paires = [];
  lus.forEach((l, i) => reference.forEach((r, j) => {
    const s = illisible(l.titre) || illisible(r.titre) ? (illisible(l.titre) && illisible(r.titre) ? 0.6 : 0) : ressemblance(l.titre, r.titre);
    if (s >= 0.5) paires.push([s, i, j]);
  }));
  paires.sort((a, b) => b[0] - a[0]);
  const pris = new Set(), servis = new Set(), n = { justes: 0, auteurs: 0, illisibles: 0, enTrop: [], oublies: [] };
  for (const [, i, j] of paires) {
    if (pris.has(i) || servis.has(j)) continue;
    pris.add(i); servis.add(j);
    if (illisible(lus[i].titre)) { n.illisibles++; continue; }
    n.justes++;
    if (!memeAuteur(reference[j].auteur, lus[i].auteur)) n.auteurs++;
  }
  lus.forEach((l, i) => { if (!pris.has(i)) illisible(l.titre) ? n.illisibles++ : n.enTrop.push(l.titre); });
  // Un livre lu « illisible » sans pendant illisible dans la référence occupe sans doute la place d'un livre réel : on ne le compte pas oublié.
  const libres = lus.filter((l, i) => !pris.has(i) && illisible(l.titre)).length;
  reference.forEach((r, j) => { if (!servis.has(j)) n.oublies.push(r.titre); });
  n.oublies.splice(0, Math.min(libres, n.oublies.length));
  return n;
}
const essai = noter([{ titre: 'Tintin au Tibet', auteur: 'Hergé' }, { titre: 'Gaston 7', auteur: 'Franquin' }],
  [{ titre: 'Tintin au Tibet', auteur: 'Peyo' }, { titre: 'Astérix', auteur: '' }]);
assert.deepEqual([essai.justes, essai.auteurs, essai.enTrop, essai.oublies], [1, 1, ['Astérix'], ['Gaston 7']]);

/** Les listes d'un fichier : { photo: { modele: [{ titre, auteur }] } }, depuis les tableaux d'un bilan ou les blocs de la référence. */
export function lire(fichier) {
  const r = {}; let photo, modele, bloc = false;
  for (const ligne of readFileSync(fichier, 'utf8').split(/\r?\n/)) {
    if (ligne.startsWith('## IMG')) { photo = ligne.slice(3).trim(); modele = 'reference'; }
    else if (ligne.startsWith('### ')) { modele = ligne.slice(4).trim(); (r[photo] ??= {})[modele] = []; }
    else if (ligne.startsWith('```')) { bloc = !bloc; if (bloc) (r[photo] ??= {})[modele] = []; }
    else if (bloc && ligne.includes('|')) { const [titre, auteur] = ligne.split('|').map((c) => c.trim()); r[photo][modele].push({ titre, auteur }); }
    else if (/^\| \d+ \|/.test(ligne)) {
      const c = ligne.replace(/\\\|/g, '/').split('|').map((x) => x.trim().replace(/&amp;/g, '&'));
      r[photo][modele].push({ titre: c[2], auteur: c[3], editeur: c[4] });
    }
  }
  return r;
}

if (import.meta.main) {
const reference = lire('test-ocr/reference-etageres.md');
const ESSAIS = {
  'resultats-etageres-v1.md': 'premier passage',
  'resultats-etageres.md': 'consigne des livres couchés',
  'resultats-etageres-tournee-90.md': 'livres couchés, photo tournée',
};
const lignes = ['# Notes des essais de la photo d\'étagère', '',
  'Contre `reference-etageres.md`. **Justes** : titre reconnu (auteur compris) ; **auteur faux** : titre juste, auteur différent ; **en trop** : titre lu qui ne correspond à aucun livre réel (livre inventé ou titre faux) ; **oubliés** : livre réel absent de la liste ; **illisibles** : livres signalés sans titre. Un titre faux compte à la fois en trop et oublié.', ''];
const totaux = {};
for (const photo of Object.keys(reference)) {
  const ref = reference[photo].reference;
  lignes.push(`## ${photo} (${ref.length} livres dans la référence)`, '', '| essai | modèle | comptés | justes | auteur faux | illisibles | en trop | oubliés |', '|---|---|---|---|---|---|---|---|');
  const details = [];
  for (const fichier of readdirSync('test-ocr').filter((f) => ESSAIS[f])) {
    for (const [modele, lus] of Object.entries(lire(`test-ocr/${fichier}`)[photo] ?? {})) {
      const n = noter(ref, lus);
      lignes.push(`| ${ESSAIS[fichier]} | ${modele} | ${lus.length} | ${n.justes} | ${n.auteurs} | ${n.illisibles} | ${n.enTrop.length} | ${n.oublies.length} |`);
      if (n.enTrop.length || n.oublies.length) details.push(`- ${ESSAIS[fichier]}, ${modele} : en trop ${n.enTrop.map((t) => `« ${t} »`).join(', ') || '—'} ; oubliés ${n.oublies.map((t) => `« ${t} »`).join(', ') || '—'}`);
      const t = (totaux[`${ESSAIS[fichier]} · ${modele}`] ??= { photos: 0, livres: 0, justes: 0, auteurs: 0, illisibles: 0, enTrop: 0, oublies: 0 });
      Object.assign(t, { photos: t.photos + 1, livres: t.livres + ref.length, justes: t.justes + n.justes, auteurs: t.auteurs + n.auteurs,
        illisibles: t.illisibles + n.illisibles, enTrop: t.enTrop + n.enTrop.length, oublies: t.oublies + n.oublies.length });
    }
  }
  lignes.push('', ...details, '');
}
lignes.push('## Total', '', '| essai · modèle | photos | livres réels | justes | auteur faux | illisibles | en trop | oubliés |', '|---|---|---|---|---|---|---|---|',
  ...Object.entries(totaux).map(([k, t]) => `| ${k} | ${t.photos} | ${t.livres} | ${t.justes} (${Math.round(t.justes / t.livres * 100)} %) | ${t.auteurs} | ${t.illisibles} | ${t.enTrop} | ${t.oublies} |`), '');
writeFileSync('test-ocr/notes-etageres.md', lignes.join('\n'));
console.log(lignes.slice(-Object.keys(totaux).length - 2).join('\n'));
}
