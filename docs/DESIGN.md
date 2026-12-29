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
| `--color-ink` | `oklch(16% 0 0)` | les titres, le bouton principal |
| `--color-ink-2` | `oklch(28% 0 0)` | le texte courant |
| `--color-muted` | `oklch(44% 0 0)` | le texte secondaire (éditeur, lieu, compteur, « inconnu ») |
| `--color-rule` | `oklch(89% 0.004 100)` | les filets entre les livres, les bords des champs |
| `--color-accent` | `oklch(50% 0.095 188)` | le focus clavier, le survol d'un lien |
| `--color-accent-soft` / `--color-accent-soft-ink` | `oklch(93% 0.05 190)` / `oklch(27% 0.045 190)` | la pastille du prêt |
| `--color-aplat` | `oklch(94.5% 0.013 250)` | l'aplat de la tête de fiche (DEC-18), seul grand aplat de l'appli |
| `--color-danger` | `oklch(50% 0.18 28)` | ce qui efface et ce qui a échoué : la corbeille, « Supprimer définitivement », les erreurs (6,5:1 sur le blanc, DEC-21) |
| `--color-danger-soft` | `oklch(96% 0.02 28)` | le fond d'un encadré d'erreur |
| `--color-attention` / `--color-attention-soft` / `--color-attention-ink` | `oklch(58% 0.13 70)` / `oklch(96% 0.045 85)` / `oklch(30% 0.06 60)` | l'ambre d'un avertissement (un doublon, DEC-33) : le filet et le pictogramme, le fond, le texte (plus de 10:1) |
| `--color-field-border` | `oklch(64% 0 0)` | le bord d'un champ de saisie (3,3:1 sur le blanc) |

Le bleu-vert reste rare : jamais de grand aplat de couleur. Le noir est sans teinte : c'est voulu.

## Typographie

- **Une seule police :** Epilogue, 400, 600 et 700, servie par l'appli (`@fontsource-variable/epilogue`) et non par Google Fonts : rien ne part chez Google, et la police reste là hors ligne.
- **Titre de la liste** (« Ma bibliothèque ») : 700, 32 px, interlettrage -0,04 em, interligne 1,05. **Nom des autres écrans** (`.titre-ecran`, « Ajouter un livre », « Modifier le livre »…) : 700, 17 px. Le titre d'un livre sur sa fiche et le nom de l'appli à la connexion ont leur taille (voir les composants).
- **Titre d'un livre :** 600, 16 px. **Texte courant :** 400, 16 px, interligne 1,5. **Secondaire :** 400, 14 à 15 px, en `--color-muted`.
- **Chiffres** (année, compteur) : chiffres tabulaires. Jamais de libellé en capitales espacées.

## Mise en page

Mobile d'abord, colonne unique, marges latérales de 20 px. En portrait seulement : l'appli installée ne tourne pas en paysage (`orientation` du manifeste, DEC-29) ; dans un onglet du navigateur, le téléphone décide. Espacements sur une échelle de 4 px (4, 8, 12, 16, 20, 24, 32). L'action principale est en bas de l'écran, à portée de pouce.

## Profondeur

Plate. Une ombre (`--shadow-float`) seulement sous ce qui flotte : un menu, une boîte de dialogue, la feuille de confirmation. Une exception : la couverture de la fiche d'un livre porte `--shadow-cover`, comme un livre posé (DEC-18).

## Formes

- Rayon de 10 px sur les boutons et les champs, de 4 px sur les couvertures, pastilles entièrement arrondies.
- Filets de 1 px `--color-rule` entre les lignes. Pas de cartes. L'aplat de la tête délimite le haut de l'écran (DEC-19).

## Composants

Dessinés sur la maquette de référence ; à reprendre tels quels dans `src/`.

- **Tête d'écran** (DEC-19, classes `.tete`, `.barre`, `.titre-ecran` de `src/app.css`) : sur chaque écran, l'aplat pleine largeur ; la barre de 56 px (navigation à gauche, pictogrammes à droite), puis le nom de l'écran. Sur la liste, « Ma bibliothèque » (titre d'écran, 32 px) et le nombre de livres en `--color-muted` ; le pictogramme du compte à droite. Avec `.tete-cheval`, l'aplat s'arrête à 176 px pour qu'une couverture ou un viseur soit posé à cheval sur son bord.
- **Feuille du compte :** « Mon compte », « Votre adresse de connexion : … », « Me déconnecter » en bouton principal, « Fermer » en lien, qui reçoit le focus.
- **Ligne de livre :** couverture 48 × 72 px à gauche ; titre puis auteur au centre, puis le lieu et la pastille du prêt s'ils sont renseignés ; année à droite. Toute la ligne est un lien vers la fiche (cible d'au moins 44 px).
- **Couverture manquante :** cadre en pointillé avec une icône de livre barré, et « Pas de couverture » pour les lecteurs d'écran. Une année inconnue s'écrit « Année inconnue ».
- **Pastille du prêt** (`src/Pret.svelte`, DEC-22) : « Prêté à Camille », fond `--color-accent-soft`, pictogramme d'une personne ; « Prêté par Lucie », fond `--color-aplat`, texte `--color-ink`, pictogramme d'une étiquette. Le texte porte l'information ; la couleur et le pictogramme la redoublent.
- **Lieu dans la liste :** sous l'auteur, en `--color-muted` à 14 px, précédé d'une épingle.
- **Segments** (`.segments` de `src/app.css`) : pour un choix unique parmi quatre au plus (le prêt, le tri) ; de vrais boutons radio, dans un contour noir de 1,5 px, 48 px de haut ; le choix fait en noir avec une coche.
- **Suggestions d'un champ :** la liste du navigateur (`<datalist>`), nourrie des valeurs déjà saisies ; son apparence est celle du système.
- **Bouton secondaire** (`.btn-secondaire`) : contour noir de 1,5 px, fond blanc, 48 px de haut, toute la largeur. Pour une action en second quand l'écran a déjà son bouton principal (« Chercher le livre », à côté du scan).
- **Viseur** (`.viseur`) : l'image de la caméra, rayon de 12 px, `--shadow-cover`, à cheval sur l'aplat comme une couverture ; 240 px de haut pour le code-barres, 340 px pour une couverture.
- **Bouton principal :** noir, texte blanc, 52 px de haut, toute la largeur, icône de code-barres. Un seul par écran.
- **Recherche et tri** (DEC-23) : au repos, la loupe et le filtre, deux pictogrammes d'action sur la ligne de « Ma bibliothèque » (sur la liste seulement). La loupe ouvre un champ « Titre ou auteur » sous l'aplat, avec « Annuler ». Le filtre ouvre une feuille « Trier et filtrer », avec une croix en haut à droite pour la fermer sans rien changer : segments du tri, segments du prêt, listes déroulantes de la personne et du lieu, segments « Afficher » (tous, en double, sans ISBN, DEC-45), bouton « Voir N livres », lien « Tout effacer ». Un point noir sur le picto quand une recherche ou un filtre est en cours.
- **Pastille de filtre** (`.puce`) : ce qu'on cherche, noir sur blanc inversé, 32 px de haut (44 px sous le doigt), avec une croix pour le retirer ; sous l'aplat, collée en haut quand on fait défiler.
- **Liste déroulante :** comme un champ de saisie (48 px, bord `--color-field-border`), la flèche du système.
- **Écran vide :** « Votre bibliothèque est vide. », « Photographiez une étagère, ou ajoutez un livre. », le bouton principal « Ajouter des livres », sans icône. À l'ouverture de l'appli, l'ajout le recouvre, sur l'étagère ; sous le viseur, la phrase d'accueil en 600, centrée, avant la consigne (DEC-47).
- **Fiche d'un livre** (DEC-17, DEC-18) : la tête repose sur `--color-aplat` (176 px de haut, pleine largeur) ; la barre porte « Ma bibliothèque » à gauche, le crayon et la corbeille à droite. La couverture, 128 × 192 px avec `--shadow-cover`, est à cheval sur le bord de l'aplat ; à côté, le titre (700, 23 px) et l'auteur. Dessous, les détails en lignes à filets (libellé en `--color-muted` à gauche, valeur à droite), l'ISBN et la date d'ajout en plus petit. En édition, la même tête : « Modifier le livre » et une croix, puis « Reprendre la photo » et « Retirer la couverture » (en `--color-muted`) à côté de la couverture, les champs, et « Enregistrer » en bouton principal en bas.
- **Pictogramme d'action :** un tracé de 24 px, nu (sans contour ni fond), dans une cible ronde de 44 px qui se teinte au survol ; toujours nommé pour les lecteurs d'écran. En `--color-danger` s'il efface.
- **Compléter la fiche** (DEC-39) : sur la fiche, sous l'aplat et avant les détails, une note (`.note`) : ce qui manque en 600, « Le catalogue peut aider à les retrouver. », puis le bouton secondaire « Compléter la fiche » avec la loupe, posé dans la note comme « Réessayer » dans une erreur. La loupe est dessinée bas dans son carré : remontée de 2 px dans un bouton. L'écran : l'aplat avec « Compléter la fiche » et la croix, le livre en une ligne ; « N éditions trouvées au catalogue. Touchez la vôtre. » ; chaque édition en ligne (vignette 48 × 72, éditeur et collection en 600, année · pages · ISBN en gris, « ✓ L'éditeur de votre fiche » sous la première quand c'est elle) ; puis « Votre édition n'est pas là ? » et un bouton secondaire, « Scanner ou saisir l'ISBN », qui ouvre la caméra et, dessous, « Ou saisissez l'ISBN » et « Chercher le livre » avec la loupe, comme à l'ajout d'un livre. La feuille « La fiche gagne » : l'édition en question, les champs gagnés en lignes, les champs gardés en gris avec l'écart, « Compléter la fiche » en bouton plein, « Annuler » en lien.
- **Feuille de confirmation :** une `<dialog>` modale qui monte du bas (rayon de 20 px en haut, `--shadow-float`), sur un voile noir à 45 % ; la question en 700 à 19 px, une phrase sur les conséquences, l'action en bouton plein (rouge s'il efface, plus sombre au survol : 20 % de `--color-ink` mêlés au rouge), « Annuler » en lien, qui reçoit le focus.
- **Champ de saisie :** libellé 600 à 15 px au-dessus, champ de 48 px de haut sur fond blanc, bord `--color-field-border`, rayon de 10 px ; jamais de fond gris, qui se lit comme désactivé (DEC-18).
- **Connexion** (DEC-19) : l'aplat porte « Mes livres » (700, 40 px) et la promesse ; dessous, « Se connecter », les champs et le bouton principal. L'inscription est fermée (DEC-30) : pas de lien « Créer un compte ».
- **Icône de l'appli** (DEC-20, provisoire) : un signet noir sur l'aplat, `public/icone.svg`.
- **Attente** (DEC-21) : une liste qui se charge montre quatre lignes fantômes (`.fantome`, qui pulsent, immobiles si le téléphone demande moins d'animations) ; une action en cours, la roue (`.roue`) et le mot dans son bouton, qui reste lisible (opacité de 85 %).
- **Erreur d'écran** (`src/Alerte.svelte`) : à angles droits, comme l'avertissement et la note (DEC-33) ; fond `--color-danger-soft`, filet rouge de 3 px à gauche, pictogramme rouge, la première phrase (ce qui s'est passé) en 600, la suite (le conseil) en texte courant, « Réessayer » en bouton secondaire quand on peut réessayer.
- **Erreur de champ** : le bord du champ en rouge (2 px, `aria-invalid`), et sous lui la phrase en rouge, en 600 à 14 px, avec le pictogramme, reliée au champ par `aria-describedby`.
- **Avertissement** (`.attention`, DEC-33) : ce qui demande l'attention sans être une erreur. La même forme que l'erreur d'écran : fond `--color-attention-soft`, filet ambre de 3 px à gauche, pictogramme ambre, la première phrase en 600, la suite en texte courant, en `--color-attention-ink`.
- **Note** (`.note`) : pour une information à ne pas manquer, comme un e-mail envoyé ; fond `--color-paper-2`, filet noir de 3 px à gauche.
- **Doublon signalé** (RM-01, DEC-33) : un avertissement en haut de l'écran, sous la couverture, avec le pictogramme de deux livres ; le bouton principal devient « Ajouter quand même ».
- **Pied de l'ajout** : le bouton principal, puis « Annuler » en lien centré dessous, à chaque ajout. Les boutons sont l'un sous l'autre, jamais côte à côte : pleine largeur sous le pouce, l'action d'abord dans l'ordre de lecture.
- **Choix du mode d'ajout** (DEC-27) : des segments « Un livre » et « Une étagère », sous la barre de « Ajouter un livre », sur fond blanc.
- **Photo d'étagère** (`src/Etagere.svelte`, DEC-27) : le viseur fait 260 px de haut et montre l'image entière de la caméra (`object-fit: contain`), comme la photo envoyée ; pendant la lecture, la photo prise reste à sa place, à 70 % d'opacité. Dans la liste, une bande de 230 px pleine largeur, collée en haut quand on fait défiler, montre la photo agrandie et centrée sur le livre touché. Chaque livre y a un cadre blanc filet noir et son numéro dans une pastille noire de 22 px ; le livre touché a un cadre plus épais, sa pastille en blanc, et le reste de la photo s'assombrit. Un livre illisible a un cadre en pointillé.
- **Ligne à cocher** (DEC-27) : la case de 22 px dans une cible de 44 × 48 px, le numéro en `--color-muted`, pour un livre reconnu sa couverture en vignette de 36 × 54 px (DEC-38 : la couverture de la ligne de livre en plus petit, son cadre en pointillé si elle manque, `--color-paper-3` pendant qu'elle se charge), le titre et l'auteur ; la raison d'un doute en 600 à 14 px, précédée de « ? ». La ligne touchée prend le fond `--color-paper-2`. Les sections (« À vérifier · 3 ») en 700 à 17 px.

## Accessibilité

- **Niveau visé :** WCAG 2.2 AA.
- Contraste du texte d'au moins 4,5:1, cibles tactiles d'au moins 44 px.
- Jamais une information portée par la seule couleur : toujours un libellé, une icône ou une forme. Cela vaut pour les doublons et les prêts.
- Chaque icône a un nom lisible par les lecteurs d'écran ; tout se fait au clavier, avec un focus visible.
- Chaque écran a un seul `h1` (le nom de l'écran, ou le titre du livre sur sa fiche), qui reçoit le focus à l'ouverture ; les sections en `h2`. Le titre de l'onglet suit l'écran : « Ajouter un livre · Mes livres » (DEC-37).
- Le texte d'exemple d'un champ (placeholder) est en `--color-muted`, pour garder 4,5:1 partout (Safari le met sinon en gris clair).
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
