// V2, piste B : chaque livre lu sur une photo d'étagère est cherché à la BnF par son titre et son auteur.
// Un livre trouvé est confirmé (avec le titre du catalogue) ; un livre introuvable est « à vérifier ».
// Lancer : node scripts/test-catalogues.mjs [bilan]   (par défaut test-ocr/resultats-etageres-tournee-90.md)
// Compare à test-ocr/reference-etageres.md : les erreurs attrapées, et les bons livres signalés à tort. Écrit test-ocr/resultats-catalogues.md.
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { lireUnimarc } from '../src/lib/fiche.ts';
import { lire, illisible, ressemblance, memeAuteur, mots } from './note-etageres.mjs';

const communs = (a, b) => { const B = new Set(mots(b)); return new Set(mots(a).filter((m) => B.has(m))).size; };

const UA = { 'User-Agent': 'mes-livres (test)' };
const sru = (q) => `https://catalogue.bnf.fr/api/SRU?version=1.2&operation=searchRetrieve&recordSchema=unimarcXchange&maximumRecords=10&query=${encodeURIComponent(q)}`;
// Les mots seuls : guillemets, deux-points et points de suspension casseraient la requête SRU.
const propre = (t = '') => t.replace(/[^\p{L}\p{N}'’ -]+/gu, ' ').replace(/\s+/g, ' ').trim();

/** Le titre sans numéro de tome : « Tome 5 », « (2) », « 6. », « N°10 », « 1/2 », chiffres romains en fin de titre. */
export const sansTome = (t) => propre(t.replace(/\b(tome|t\.|vol\.?|volume|n°|no)\s*\d+\b/gi, ' ').replace(/\(\d+\)|\b\d+\s*\/\s*\d+\b|\b\d+\.(?=\s)|\s\d+$/g, ' ')
  .replace(/\s+(I{1,3}|IV|V|VI{0,3}|IX|X)$/, ''));
assert.equal(sansTome('Sœur Marie-Thérèse des Batignolles Tome 5'), 'Sœur Marie-Thérèse des Batignolles');
assert.equal(sansTome('Le retour à la terre 6. Les Métamorphoses'), 'Le retour à la terre Les Métamorphoses');
assert.equal(sansTome('Le Combat ordinaire IV'), 'Le Combat ordinaire');
assert.equal(sansTome('Le Rapport de Brodeck 1/2'), 'Le Rapport de Brodeck');
assert.ok(requetes({ titre: 'Peter May - L\'Île du serment', auteur: 'Peter May' }).includes('bib.title all "L\'Île du serment" and bib.author all "May"'));

/** Les requêtes, de la plus précise à la plus large : titre entier et auteur, chaque partie du titre et auteur, titre seul. */
export function requetes({ titre, auteur }) {
  const nom = propre(auteur?.split(/,| et | & |\+/)[0]).split(' ').at(-1);
  // Le nom de l'auteur glissé dans le titre (« Peter May - L'Île du serment ») est retiré.
  const sansAuteur = nom ? titre.replace(new RegExp(`${propre(auteur?.split(/,| et | & |\+/)[0])}\\s*[-:]?\\s*`, 'i'), '') : titre;
  const parties = [titre, sansAuteur, ...sansAuteur.split(/ : | \/ | - |\s\(\d+\)\s|\s\d+\.\s|…|\.\.\./)].map(sansTome).filter((p) => p.length > 1);
  const qs = [...new Set(parties)].map((p) => `bib.title all "${p}"` + (nom ? ` and bib.author all "${nom}"` : ''));
  if (nom) qs.push(`bib.title all "${sansTome(titre)}"`);
  return [...new Set(qs)];
}

const cache = new Map();
async function notices(q) {
  if (!cache.has(q)) {
    cache.set(q, fetch(sru(q), { headers: UA, signal: AbortSignal.timeout(10000) }).then((r) => r.text())
      .then((xml) => xml.split('<srw:record>').slice(1).map(lireUnimarc)).catch(() => null));
  }
  return cache.get(q);
}

/** Le verdict pour un livre lu : confirmé, auteur différent, à vérifier (introuvable) ou panne. */
export async function verifier(livre) {
  // Un nom de série et un numéro (« Tintin n°18 ») ne disent pas quel livre c'est : à vérifier.
  if (mots(sansTome(livre.titre)).length < 2 && sansTome(livre.titre) !== propre(livre.titre)) return { verdict: 'à vérifier' };
  let panne = false, approchant;
  for (const q of requetes(livre)) {
    const ns = await notices(q);
    if (!ns) { panne = true; continue; }
    for (const n of ns) {
      if (ressemblance(livre.titre, n.titre) < 0.5 && ressemblance(sansTome(livre.titre), n.titre) < 0.5) continue;
      if (communs(livre.titre, n.titre) < Math.min(2, mots(sansTome(livre.titre)).length)) continue; // « Tintin n°18 » n'est pas « Tintin au Tibet »
      if (!livre.auteur || !n.auteur || memeAuteur(n.auteur, livre.auteur)) return { verdict: 'confirmé', notice: n };
      approchant ??= n;
    }
  }
  if (approchant) return { verdict: 'auteur différent', notice: approchant };
  return { verdict: panne ? 'panne' : 'à vérifier' };
}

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
