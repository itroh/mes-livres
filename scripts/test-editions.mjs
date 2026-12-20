// DEC-39 : « Compléter la fiche » cherche les éditions d'un livre au catalogue de la BnF, avec le titre, l'auteur et l'éditeur de sa fiche.
// Ce test le fait pour chaque livre lu sur les photos d'étagère (lecture de Sonnet), comme si on complétait sa fiche après l'ajout.
// Lancer : node scripts/test-editions.mjs [bilan] [modèle]   (par défaut test-ocr/resultats-etageres-tournee-90.md, claude-sonnet-5-5)
// Écrit test-ocr/resultats-editions.md : pour chaque livre, les éditions dans l'ordre de l'écran, avec une colonne « la mienne ? » à remplir.
import { writeFileSync } from 'node:fs';
import { editions, imagesEditions, illisible } from '../src/lib/etagere.ts';
import { lire } from './note-etageres.mjs';

if (import.meta.main) {
  const fichier = process.argv[2] ?? 'test-ocr/resultats-etageres-tournee-90.md';
  const modele = process.argv[3] ?? 'claude-sonnet-5-5';
  const t = { livres: 0, panne: 0, aucune: 0, trouves: 0, editions: 0, premiereEditeur: 0, avecEditeur: 0, couverturePremiere: 0, isbnPremiere: 0, plusieursAuteurs: 0 };
  const durees = [], lignes = [];
  for (const [photo, parModele] of Object.entries(lire(fichier))) {
    const livres = (parModele[modele] ?? []).filter((l) => !illisible(l.titre));
    // Un livre à la fois, comme dans l'appli : chacun envoie déjà ses requêtes au catalogue en même temps, et la BnF refuse au-delà.
    for (let i = 0; i < livres.length; i++) {
      const res = await Promise.all(livres.slice(i, i + 1).map(async (l) => {
        const debut = Date.now();
        const e = await editions(l);
        durees.push(Date.now() - debut);
        // La couverture de la première édition seulement : l'écran les demande toutes, après la liste (/api/images).
        if (e?.[0]?.isbn) e[0].couverture = (await imagesEditions([{ isbn: e[0].isbn, auteur: l.auteur ?? e[0].auteur }]))[0] ?? undefined;
        return { l, e };
      }));
      for (const { l, e } of res) {
        t.livres++;
        if (e === null) { t.panne++; lignes.push(`| ${photo} | ${l.titre} | ${l.auteur ?? ''} | ${l.editeur ?? ''} | panne | | |`); continue; }
        if (!e.length) { t.aucune++; lignes.push(`| ${photo} | ${l.titre} | ${l.auteur ?? ''} | ${l.editeur ?? ''} | aucune | | |`); continue; }
        t.trouves++; t.editions += e.length;
        if (l.editeur) { t.avecEditeur++; if (e[0].memeEditeur) t.premiereEditeur++; }
        if (e[0].couverture) t.couverturePremiere++;
        if (e[0].isbn) t.isbnPremiere++;
        if (new Set(e.map((x) => (x.auteur ?? '?').split(',')[0])).size > 1) t.plusieursAuteurs++;
        const decrire = (x) => [x.editeur, x.collection, x.annee, x.pages && `${x.pages} p.`, x.isbn, x.couverture ? `[image](${x.couverture.url})` : 'sans image'].filter(Boolean).join(' · ').replace(/\|/g, '/');
        lignes.push(`| ${photo} | ${l.titre} | ${l.auteur ?? ''} | ${l.editeur ?? ''} | ${e.length} | ${e.map((x, k) => `${k + 1}. ${x.memeEditeur ? '**✓** ' : ''}${decrire(x)}${x.auteur && !l.auteur ? ` (${x.auteur})` : ''}`).join('<br>')} | |`);
      }
      process.stdout.write('.');
    }
  }
  durees.sort((a, b) => a - b);
  const q = (p) => (durees[Math.floor(p * (durees.length - 1))] / 1000).toFixed(1);
  const sortie = [
    '# Les éditions de chaque livre d\'étagère au catalogue (DEC-39)', '',
    `Bilan : \`${fichier}\`, modèle ${modele}. ${t.livres} livres lus (hors illisibles).`, '',
    `**${t.trouves} livres ont au moins une édition** (${t.editions} éditions en tout, ${(t.editions / (t.trouves || 1)).toFixed(1)} par livre) ; ${t.aucune} n'en ont aucune ; ${t.panne} pannes du catalogue. ` +
      `Quand l'éditeur est lu (${t.avecEditeur} livres), la première édition est de cet éditeur pour ${t.premiereEditeur}. Première édition avec une image : ${t.couverturePremiere} ; avec un ISBN : ${t.isbnPremiere}. ` +
      `Livres dont les éditions ont des auteurs différents : ${t.plusieursAuteurs}.`, '',
    `Durée par livre jusqu'à la liste : médiane ${q(0.5)} s, 90e centile ${q(0.9)} s, pire ${q(1)} s.`, '',
    '**✓** : de l\'éditeur lu. « la mienne ? » : le numéro de mon édition dans la liste, ou « absente ».', '',
    '| photo | titre lu | auteur lu | éditeur lu | éditions | dans l\'ordre de l\'écran | la mienne ? |', '|---|---|---|---|---|---|---|', ...lignes, '',
  ];
  writeFileSync('test-ocr/resultats-editions.md', sortie.join('\n'));
  console.log('\n' + sortie.slice(2, 7).join('\n'));
}
