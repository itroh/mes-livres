// V2 : une couverture pour chaque livre d'étagère confirmé au catalogue, sans geste de l'utilisateur (DEC-38, bilan dans docs/EXPLORATION.md).
// Chaque livre lu passe par le code du serveur : verifierLivre (/api/verifier), puis couvrir (/api/couvertures), règles dans src/lib/etagere.ts.
// Pour un livre confirmé sans image, la recherche est refaite sans plafond de requêtes, pour en dire la raison.
// Lancer : node scripts/test-couvertures-etagere.mjs [bilan] [modèle]   (par défaut test-ocr/resultats-etageres-tournee-90.md, claude-sonnet-5-5)
// Écrit test-ocr/resultats-couvertures-etagere.md, avec une colonne « juste ? » à remplir en regardant les images.
import { writeFileSync } from 'node:fs';
import { couvertureLue, couvrir, illisible, verifierLivre } from '../src/lib/etagere.ts';
import { lire } from './note-etageres.mjs';

if (import.meta.main) {
  const fichier = process.argv[2] ?? 'test-ocr/resultats-etageres-tournee-90.md';
  const modele = process.argv[3] ?? 'claude-sonnet-5-5';
  const total = { lus: 0, confirmes: 0, couvertures: 0, bnf: 0, openlibrary: 0, inventaire: 0, sansImage: 0, sansIsbn: 0, ambigu: 0, plafond: 0 };
  const lignes = [], parIsbn = new Map();
  for (const [photo, parModele] of Object.entries(lire(fichier))) {
    const livres = (parModele[modele] ?? []).filter((l) => !illisible(l.titre));
    // 4 livres à la fois : la BnF répond moins bien quand on enchaîne les requêtes.
    for (let i = 0; i < livres.length; i += 4) {
      const res = await Promise.all(livres.slice(i, i + 4).map(async (l) => {
        const { etat, notice } = await verifierLivre(l);
        const couverture = etat === 'confirme' ? await couvrir(l) : undefined;
        const essayes = new Set();
        // Sans image : la raison, en cherchant de nouveau sans plafond (une image trouvée alors, c'est le plafond qui a coupé).
        const sans = etat === 'confirme' && !couverture ? await couvertureLue(l, fetch, essayes) : undefined;
        const image = couverture ? { ...couverture, titre: notice?.titre } : sans?.url ? { plafond: true } : sans;
        return { l, etat, essayes, image };
      }));
      for (const { l, etat, essayes, image } of res) {
        total.lus++;
        if (etat !== 'confirme') continue;
        total.confirmes++;
        const raison = image?.plafond ? 'plafond' : image?.ambigu ? 'ambigu' : image ? null : essayes.size ? 'sansImage' : 'sansIsbn';
        if (raison) total[raison]++;
        else {
          total.couvertures++;
          total[image.source]++;
          (parIsbn.get(image.url) ?? parIsbn.set(image.url, []).get(image.url)).push(l.titre);
        }
        const quoi = { plafond: 'plafond de requêtes atteint', ambigu: 'titre ambigu', sansImage: 'pas d\'image', sansIsbn: 'pas d\'ISBN' }[raison] ?? `[${image.source}](${image.url})`;
        lignes.push(`| ${photo} | ${l.titre} | ${l.auteur ?? ''} | ${image?.titre ?? ''} | ${quoi} | |`.replace(/\n/g, ' '));
      }
      process.stdout.write('.');
    }
  }
  const partages = [...parIsbn].filter(([, t]) => new Set(t).size > 1).map(([isbn, t]) => `${isbn} : ${t.join(' / ')}`);
  const sortie = [
    '# Couvertures des livres d\'étagère confirmés', '',
    `Bilan : \`${fichier}\`, modèle ${modele}. ${total.lus} livres lus (hors illisibles), ${total.confirmes} confirmés au catalogue.`, '',
    `**${total.couvertures} couvertures** : BnF ${total.bnf}, Open Library ${total.openlibrary}, Inventaire ${total.inventaire}. Sans couverture : ${total.sansImage} avec un ISBN mais sans image, ${total.sansIsbn} sans aucun ISBN, ${total.ambigu} au titre ambigu (sans auteur lu, plusieurs livres de ce titre), ${total.plafond} coupés par le plafond de requêtes.`, '',
    `Une même image pour des titres différents : ${partages.join(' ; ') || 'aucune'}.`, '',
    '| photo | titre lu | auteur lu | titre de la notice confirmée | image | juste ? |', '|---|---|---|---|---|---|', ...lignes, '',
  ];
  writeFileSync('test-ocr/resultats-couvertures-etagere.md', sortie.join('\n'));
  console.log('\n' + sortie.slice(2, 7).join('\n'));
}
