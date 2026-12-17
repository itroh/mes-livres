---
name: "Mes livres"
description: "Outil net : blanc, noir sans teinte, Epilogue, coins doux, filets fins (DEC-15)."
---

# Design system : Mes livres

Ce fichier est la seule source des couleurs, polices et composants. On réutilise un composant existant avant d'en créer un, et on n'invente ni couleur ni police. Un changement passe par une entrée de [`DECISION.md`](DECISION.md).

## Vue d'ensemble

- **La référence :** l'appli Babelio. On vise des écrans clairs, pas trop chargés.
- **L'image directrice :** un outil net, comme un bon guichet de bibliothèque : rapide, sûr, sans ornement (DEC-15). Elle sert la réassurance (voir la personnalité de marque dans [`PRODUCT.md`](PRODUCT.md)).
- **La maquette de référence :** la direction B de [`maquettes/bibliotheque-directions.html`](../maquettes/bibliotheque-directions.html), tirée du thème Ink de `/hallmark`.

**Ce qu'on rejette :**
- le fouillis (voir les antiréférences de [`PRODUCT.md`](PRODUCT.md)) ;
- les marqueurs du design fait par une IA (voir « À éviter » plus bas).

## Couleurs

Toutes passent par ces jetons CSS, déclarés dans `src/app.css` ; aucune couleur écrite en dur ailleurs.

| Jeton | Valeur | Rôle |
|---|---|---|
| `--color-paper` | `oklch(99.5% 0.003 100)` | le fond |
| `--color-paper-2` | `oklch(97% 0.004 100)` | les champs, le survol d'une ligne |
| `--color-paper-3` | `oklch(94% 0.006 100)` | l'appui sur une ligne, le fond d'une couverture qui charge |
| `--color-ink` | `oklch(16% 0 0)` | les titres, le bouton principal, le filet du haut de la liste |
| `--color-ink-2` | `oklch(28% 0 0)` | le texte courant |
| `--color-muted` | `oklch(44% 0 0)` | le texte secondaire (éditeur, lieu, compteur, « inconnu ») |
| `--color-rule` | `oklch(89% 0.004 100)` | les filets entre les livres, les bords des champs |
| `--color-accent` | `oklch(50% 0.095 188)` | le focus clavier, le survol d'un lien |
| `--color-accent-soft` / `--color-accent-soft-ink` | `oklch(93% 0.05 190)` / `oklch(27% 0.045 190)` | la pastille du prêt |

Le bleu-vert reste rare : jamais de grand aplat de couleur. Le noir est sans teinte : c'est voulu.

## Typographie

- **Une seule police :** Epilogue, 400, 600 et 700, servie par l'appli (`@fontsource-variable/epilogue`) et non par Google Fonts : rien ne part chez Google, et la police reste là hors ligne.
- **Titre d'écran :** 700, 32 px, interlettrage -0,04 em, interligne 1,05.
- **Titre d'un livre :** 600, 16 px. **Texte courant :** 400, 16 px, interligne 1,5. **Secondaire :** 400, 14 à 15 px, en `--color-muted`.
- **Chiffres** (année, compteur) : chiffres tabulaires. Jamais de libellé en capitales espacées.

## Mise en page

Mobile d'abord, colonne unique, marges latérales de 20 px. Espacements sur une échelle de 4 px (4, 8, 12, 16, 20, 24, 32). L'action principale est en bas de l'écran, à portée de pouce.

## Profondeur

Plate. Une ombre (`0 20px 40px oklch(20% 0 0 / 0.16)`) seulement sous ce qui flotte : un menu, une boîte de dialogue.

## Formes

- Rayon de 10 px sur les boutons et les champs, de 4 px sur les couvertures, pastilles entièrement arrondies.
- Filet de 1 px noir au-dessus d'une liste, filets de 1 px `--color-rule` entre les lignes. Pas de cartes.

## Composants

Dessinés sur la maquette de référence ; à reprendre tels quels dans `src/`.

- **Ligne de livre :** couverture 48 × 72 px à gauche ; titre puis auteur au centre, puis le lieu et la pastille du prêt s'ils sont renseignés ; année à droite. Toute la ligne est un lien vers la fiche (cible d'au moins 44 px).
- **Couverture manquante :** cadre en pointillé avec une icône de livre barré, et « Pas de couverture » pour les lecteurs d'écran. Une année inconnue s'écrit « Année inconnue ».
- **Pastille du prêt :** « Prêté à Camille », fond `--color-accent-soft`. Le texte porte l'information, pas la couleur.
- **Bouton principal :** noir, texte blanc, 52 px de haut, toute la largeur, icône de code-barres. Un seul par écran.
- **Recherche et tri :** un champ « Titre ou auteur » avec une loupe, et une liste déroulante « Par titre / Par auteur / Par date d'ajout », sur une ligne.
- **Écran vide :** « Votre bibliothèque est vide. », une phrase, le bouton « Scanner mon premier livre », un lien « Mon livre n'a pas de code-barres ».
- **Fiche d'un livre** (DEC-17, à valider sur le téléphone) : lien « Ma bibliothèque » en haut ; filet noir, couverture 120 × 180 px, titre 700 à 24 px, auteur ; liste de détails en lignes à filets (libellé en `--color-muted` à gauche, valeur à droite), l'ISBN et la date d'ajout en plus petit ; « Modifier » en bouton principal, « Supprimer ce livre » en lien. La confirmation de suppression remplace ces actions, sous un filet noir : la question en 600, « Supprimer définitivement » en bouton principal, « Annuler » en lien.
- **Champ de saisie :** libellé 600 à 15 px au-dessus, champ de 48 px de haut, fond `--color-paper-2`, bord `--color-rule`, rayon de 10 px.
- **À dessiner :** l'attente (chargement), l'erreur, la fiche à confirmer, la connexion.

## Accessibilité

- **Niveau visé :** WCAG 2.2 AA.
- Contraste du texte d'au moins 4,5:1, cibles tactiles d'au moins 44 px.
- Jamais une information portée par la seule couleur : toujours un libellé, une icône ou une forme. Cela vaut pour les doublons et les prêts.
- Chaque icône a un nom lisible par les lecteurs d'écran ; tout se fait au clavier, avec un focus visible.
- Besoins propres au public : à définir.

## À faire et à éviter

Les « À éviter » de départ sont les marqueurs du design fait par une IA : garde-les, sauf raison précise.

### À faire
- Le titre et l'auteur d'abord, l'éditeur en retrait.

### À éviter
- Inter ou la police système partout.
- Les dégradés violet-bleu, le texte en dégradé, les effets de verre décoratifs.
- Des cartes dans des cartes, un petit titre en capitales au-dessus de chaque section.
- Des emojis à la place des icônes de l'interface.
