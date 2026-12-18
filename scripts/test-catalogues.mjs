// V2, piste B : chaque livre lu sur une photo d'étagère est cherché à la BnF par son titre et son auteur.
// Un livre trouvé est confirmé (avec le titre du catalogue) ; un livre introuvable est « à vérifier ».
// Lancer : node scripts/test-catalogues.mjs [bilan]   (par défaut test-ocr/resultats-etageres-tournee-90.md)
// Compare à test-ocr/reference-etageres.md : les erreurs attrapées, et les bons livres signalés à tort. Écrit test-ocr/resultats-catalogues.md.
import { writeFileSync } from 'node:fs';
import { illisible, memeAuteur, ressemblance, verifierLivre } from '../src/lib/etagere.ts';
import { lire } from './note-etageres.mjs';

const VERDICTS = { confirme: 'confirmé', auteur: 'auteur différent', serie: 'à vérifier', introuvable: 'à vérifier', panne: 'panne' };
const cache = new Map();
const verifier = async (l) => {
  const cle = `${l.titre}|${l.auteur}`;
  if (!cache.has(cle)) cache.set(cle, verifierLivre(l));
  const { etat, notice } = await cache.get(cle);
  return { verdict: VERDICTS[etat], notice };
};

/** Le livre lu est-il juste d'après la référence ? (titre ressemblant et même auteur) */
const juste = (ref, l) => ref.some((r) => !illisible(r.titre) && ressemblance(l.titre, r.titre) >= 0.5 && memeAuteur(r.auteur, l.auteur));

if (import.meta.main) {
  const fichier = process.argv[2] ?? 'test-ocr/resultats-etageres-tournee-90.md';
  const lus = lire(fichier), reference = lire('test-ocr/reference-etageres.md');
  const sortie = ['# Vérification des livres lus dans le catalogue de la BnF', '', `Bilan vérifié : \`${fichier}\`. Référence : \`reference-etageres.md\`.`, '',
    '**Erreur attrapée** : un livre faux d\'après la référence et signalé (à vérifier ou auteur différent). **Fausse alerte** : un livre juste signalé quand même.', ''];
  const total = {};
  for (const [photo, parModele] of Object.entries(lus)) {
    const ref = reference[photo]?.reference;
    if (!ref) continue;
    sortie.push(`## ${photo}`, '');
    for (const [modele, livres] of Object.entries(parModele)) {
      const t = (total[modele] ??= { livres: 0, confirmes: 0, auteur: 0, verifier: 0, panne: 0, fauxAttrapes: 0, faux: 0, faussesAlertes: 0 });
      sortie.push(`### ${modele}`, '', '| titre lu | auteur lu | verdict | titre et auteur au catalogue | juste d\'après la référence ? |', '|---|---|---|---|---|');
      const lisibles = livres.filter((l) => !illisible(l.titre));
      const verdicts = [];
      for (let i = 0; i < lisibles.length; i += 4) verdicts.push(...await Promise.all(lisibles.slice(i, i + 4).map(verifier)));
      lisibles.forEach((l, i) => {
        const { verdict, notice } = verdicts[i], ok = juste(ref, l), signale = verdict === 'à vérifier' || verdict === 'auteur différent';
        t.livres++; t[{ 'confirmé': 'confirmes', 'auteur différent': 'auteur', 'à vérifier': 'verifier', panne: 'panne' }[verdict]]++;
        if (!ok) { t.faux++; if (signale) t.fauxAttrapes++; } else if (signale) t.faussesAlertes++;
        sortie.push(`| ${l.titre} | ${l.auteur ?? ''} | ${verdict} | ${notice ? `${notice.titre} / ${notice.auteur}`.replace(/\|/g, '/').slice(0, 140) : ''} | ${ok ? 'oui' : '**non**'} |`);
      });
      sortie.push('');
    }
  }
  sortie.push('## Total', '', '| modèle | livres lus (hors illisibles) | confirmés | auteur différent | à vérifier | panne | erreurs attrapées | fausses alertes |', '|---|---|---|---|---|---|---|---|',
    ...Object.entries(total).map(([m, t]) => `| ${m} | ${t.livres} | ${t.confirmes} | ${t.auteur} | ${t.verifier} | ${t.panne} | ${t.fauxAttrapes} sur ${t.faux} | ${t.faussesAlertes} |`), '');
  writeFileSync('test-ocr/resultats-catalogues.md', sortie.join('\n'));
  console.log(sortie.slice(-Object.keys(total).length - 2).join('\n'));
}
