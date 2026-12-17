# Produit : Mes livres

Ce fichier dit pourquoi le produit existe, pour qui, et ce qu'il fait ou ne fait pas. Un changement de cible, de promesse, de périmètre ou de voix passe d'abord par une entrée de [`DECISION.md`](DECISION.md).

Contexte : « Mes livres » est un nom provisoire. Le projet sert d'exploration et de portfolio à Hortense : il porte sur le scan mobile et la maîtrise de l'IA.

## Plateforme

Web (PWA installable), sur téléphone d'abord : on scanne ses livres là où ils sont. Pas de publication sur les stores.

## Le problème

### Le déclencheur

La volonté de faire l'état des lieux d'une bibliothèque familiale, pour repérer les doublons, à partir d'une photo des étagères.

### Les douleurs

- Faire l'inventaire de ses livres demande de tout ressaisir à la main.
- Sans base de ses livres, on ne sait pas ce qu'on a en double.
- Sans base de ses livres, on oublie de noter les prêts, et on ne sait plus quel livre est chez qui.

### Pourquoi maintenant

Il n'y a pas d'urgence. C'est un prototype d'exploration et de portfolio.

## Ce que les gens font aujourd'hui

- **Les gestionnaires de bibliothèque comme Babelio** : la saisie se fait livre par livre. Il n'existe pas d'inventaire d'une étagère entière à partir d'une photo (à vérifier, voir les questions ouvertes).
- **Les autres alternatives** (applis d'inventaire, tableur, ne rien faire) : à définir.

## Ce qu'on sait déjà

- **On a :**
  - le vécu d'Hortense : elle a voulu faire l'état des lieux d'une bibliothèque familiale pour repérer les doublons, et le besoin portait sur l'analyse d'une photo d'étagères (entretien de lancement, 2026-12-16) ;
  - un premier test d'une IA multimodale sur 4 étagères d'Hortense : le comptage et l'identification atteignent leurs objectifs (DEC-03, DEC-04) ;
  - un test des sources sur 10 ISBN de la bibliothèque d'Hortense : la BnF, puis Inventaire, puis Open Library trouvent les 10 fiches, avec leur couverture (DEC-06).
- **On n'a pas encore :**
  - d'entretiens avec d'autres personnes qui ont beaucoup de livres ;
  - de test sur un échantillon plus large que 10 livres, ni de mesure pendant l'usage réel (RM-08).

## Les hypothèses à tester

| # | Hypothèse | Comment la vérifier | Seuil de validation | Statut |
|---|---|---|---|---|
| H1 | Une IA multimodale (Claude, testé dans l'appli du téléphone) compte et identifie les livres d'une photo d'étagère. | Le jeu de test : des photos des étagères d'Hortense, prises avec le téléphone et comparées à la réalité à la main (DEC-02). | Les KPI de la vision à terme sont atteints. | confirmée sur 4 étagères (DEC-03, DEC-04) |
| H2 | Open Library connaît assez bien les livres français pour compléter l'éditeur quand l'IA ne le lit pas. | La part des livres identifiés par l'IA qu'Open Library retrouve. | À définir | reportée à la vision à terme (DEC-05) |
| H3 | La BnF, puis Inventaire, puis Open Library retrouvent par leur ISBN la fiche de la plupart des livres d'Hortense. | Un test sur des ISBN réels (`scripts/test-isbn.mjs`), puis la mesure des sources pendant l'usage (RM-08). | Au moins 90 % des livres scannés ont une fiche trouvée, et au moins 95 % des fiches trouvées ont un titre et un auteur justes. | confirmée sur 10 livres : 100 % et 100 % (DEC-07) ; à confirmer pendant l'usage |

L'OCR (Google Cloud Vision, Tesseract.js) a été écarté : voir DEC-02.

## Cibles et personas

Toute personne qui veut faire l'état des lieux des livres qu'elle a chez elle, et Hortense en premier.

**1. La personne qui veut y voir clair dans sa bibliothèque**
- **Situation :** elle a beaucoup de livres chez elle.
- **Besoin :** savoir ce qu'elle possède, repérer ses doublons et savoir où sont ses livres. Plus tard, elle voudra aussi l'édition et l'état de chaque livre.
- **Frein :** la saisie livre par livre est trop longue.

**2. La personne qui prête et emprunte des livres** (servie après la V1 : le prêt est en « Later », DEC-05)
- **Situation :** elle prête des livres à ses proches et en emprunte.
- **Besoin :** savoir quel livre est prêté à qui, et quel livre lui a été prêté par qui.
- **Frein :** sans base de ses livres, elle oublie de noter les prêts. Une bibliothèque numérique rend le suivi plus fiable.

**Pas visés :**
- les bibliothèques publiques et les libraires : leurs besoins sont professionnels ;
- le réseau social de lecteurs (notes, critiques) : c'est déjà le terrain de Babelio.

## Objectifs

- **Pour l'utilisateur :** inventorier sa bibliothèque sans taper les livres un par un. En V1, en scannant leur code-barres ; à terme, à partir de photos d'étagères.
- **Pour Hortense :** progresser sur le scan mobile et sur la maîtrise de l'IA, et disposer d'un projet présentable dans un portfolio.

## KPI

**V1 : le scan de code-barres**

| KPI | Cible | Échéance | Mesure (outil, événement) |
|---|---|---|---|
| Fiches trouvées : livres dont au moins un champ vient d'une source / livres ajoutés par scan | au moins 90 % | première version de l'app (date à définir) | source de chaque champ dans la table `livres` (RM-08) |
| Erreurs et manques : pour chaque source et chaque champ (titre, auteur, éditeur, année, couverture), la part des fiches corrigées et la part des fiches incomplètes | titre ou auteur corrigé dans au plus 5 % des fiches ; les autres champs sont suivis sans cible | première version de l'app (date à définir) | colonnes des champs corrigés et manquants de la table `livres` (RM-08) |

**Vision à terme : la photo d'étagère**

| KPI | Cible | Échéance | Mesure (outil, événement) |
|---|---|---|---|
| Comptage : livres détectés / livres visibles sur la photo | 100 % | à définir | à la main, sur le jeu de test (photos prises avec le téléphone) |
| Identification : livres avec titre et auteur justes / livres lisibles sur la photo (l'éditeur est un bonus, RM-02) | plus de 80 % | à définir | à la main, sur le jeu de test (photos prises avec le téléphone) |

**Métrique d'activation :** le premier livre scanné entre dans la bibliothèque. On la compte à la main au début. Aucun outil d'analytics n'est prévu dans la V1.

## Solution retenue

**En V1 (DEC-05) :** on scanne le code-barres d'un livre. Une fonction serveur cherche sa fiche par l'ISBN : à la BnF, puis dans Inventaire, puis dans Open Library (DEC-06). L'utilisateur voit la fiche, la corrige si besoin, et la confirme : le livre entre dans sa bibliothèque. Si aucune source ne connaît l'ISBN, il saisit le livre à la main. L'appli prévient s'il a déjà ce livre, sans le bloquer.

**À terme :** on photographie une étagère. Un modèle d'IA multimodal compte les livres de l'étagère principale et rend pour chacun le titre et l'auteur quand il en est sûr. Les livres qu'il n'identifie pas sont marqués sur la photo, pour qu'on sorte de l'étagère ceux à scanner. Plus tard encore, on pourra ajouter ou corriger un cadre à la main. Cette étape reprend la recherche par ISBN de la V1 telle quelle. L'OCR a été écarté (DEC-02) ; le test dans l'appli Claude a confirmé l'IA multimodale (DEC-03).

**La consigne testée pour la photo** (DEC-03), envoyée avec chaque photo :

```
Tu inventories des livres à partir d'une photo d'étagère.
Règles :
- Ne compte que les livres de l'étagère principale, celle qui est entièrement visible. Ignore les étagères coupées en haut ou en bas de la photo.
- Ignore tout ce qui n'est pas un livre (objets, magazines, cadres, papiers).
- Un livre dont tu ne lis pas le titre est quand même compté, avec le titre « illisible ». N'invente rien.
Réponds uniquement par :
1. Le nombre de livres comptés.
2. Un tableau, de gauche à droite : n°, titre, auteur, éditeur (vide si tu ne le lis pas).
```

**Positionnement :** on ne tape pas sa bibliothèque livre par livre. On la scanne, puis, à terme, on la photographie étagère par étagère.

## User stories

### US-01 · Se connecter
En tant que personne qui veut y voir clair dans sa bibliothèque, je veux me connecter, pour retrouver ma collection sur n'importe quel appareil.
- Critères d'acceptation : la connexion se fait par e-mail et mot de passe. Un compte correspond à une bibliothèque. Chaque utilisateur ne voit que ses propres livres (RM-06).

### US-02 · Scanner un livre
En tant que personne qui veut y voir clair dans sa bibliothèque, je veux scanner le code-barres d'un livre, pour l'ajouter sans le taper.
- Critères d'acceptation : la caméra lit le code-barres ISBN. On peut aussi taper l'ISBN à la main. L'appli cherche la fiche (RM-09) et affiche le titre, l'auteur, la couverture, l'éditeur et l'année de l'édition. Un champ que la source ne donne pas reste vide, il n'est jamais deviné.

### US-03 · Confirmer la fiche
En tant que personne qui veut y voir clair dans sa bibliothèque, je veux corriger la fiche avant de la confirmer, pour que ma collection soit juste.
- Critères d'acceptation : on peut modifier chaque champ. Rien n'est enregistré avant la confirmation (RM-04). L'enregistrement garde la source, les champs corrigés et les champs manquants (RM-08).

### US-04 · Être prévenu d'un doublon
En tant que personne qui veut y voir clair dans sa bibliothèque, je veux être prévenu quand j'ajoute un livre que j'ai déjà, pour savoir ce que j'ai en double.
- Critères d'acceptation : à la confirmation, un doublon (RM-01) est signalé, avec l'année de l'édition qu'on possède déjà quand elle diffère. On peut toujours ajouter le livre.

### US-05 · Noter un prêt (Later)
En tant que personne qui prête et emprunte des livres, je veux noter qu'un livre est prêté à quelqu'un, ou prêté par quelqu'un, pour savoir où il est.
- Critères d'acceptation : depuis la fiche du livre, on choisit le sens du prêt et on saisit le nom de la personne en texte libre. Le prêt se retire en un geste. Le livre reste dans la collection (RM-03).

### US-06 · Saisir un livre à la main
En tant que personne qui veut y voir clair dans sa bibliothèque, je veux saisir un livre à la main quand son ISBN est introuvable, pour qu'il entre quand même dans ma collection.
- Critères d'acceptation : on saisit le titre, l'auteur, l'éditeur, l'année et l'ISBN, ce dernier étant facultatif. La source enregistrée est `manuel` (RM-08).

### US-07 · Voir sa bibliothèque
En tant que personne qui veut y voir clair dans sa bibliothèque, je veux voir la liste de mes livres, pour savoir ce que je possède.
- Critères d'acceptation : chaque livre affiche sa couverture, son titre, son auteur et son année d'édition. La première fois, la liste vide propose de scanner un premier livre.

## Règles métier

- **RM-01 :** deux livres sont des doublons s'ils ont le même titre et le même auteur. La comparaison ignore les majuscules et les accents. Un doublon est signalé, jamais bloqué. Si les années d'édition diffèrent, le message le dit.
- **RM-02 :** l'éditeur et l'édition sont des informations secondaires. Ils n'entrent pas dans la détection des doublons.
- **RM-03 (Later) :** un prêt est un état du livre, « prêté à <nom> » ou « prêté par <nom> ». Le livre reste dans la collection. Il n'y a pas de notion de retard, ni de date limite, ni de relance.
- **RM-04 :** rien n'entre dans la collection sans la validation de l'utilisateur.
- **RM-05 (vision à terme) :** la photo est supprimée une fois la liste validée. Pour une photo dont la liste n'est jamais validée, le délai de suppression est à définir.
- **RM-06 :** chaque utilisateur ne voit et ne modifie que ses propres livres.
- **RM-07 (vision à terme) :** sur une photo, on ne compte que les livres de l'étagère principale, celle qui est entièrement visible. Les étagères coupées en haut ou en bas de la photo, les objets, les magazines et les papiers sont ignorés. Un livre dont le titre est illisible est compté quand même, comme « illisible ».
- **RM-08 :** chaque livre enregistré garde, pour chaque champ, la source qui l'a donné (`bnf`, `inventaire`, `openlibrary` ou `manuel`). Il garde aussi les champs qu'aucune source n'a donnés et que l'utilisateur a remplis, et les champs donnés qu'il a modifiés.
- **RM-09 :** la fiche d'un ISBN est cherchée à la BnF, puis dans Inventaire, puis dans Open Library. Chaque champ, couverture comprise, vient de la première source qui le donne. Si aucune source ne connaît l'ISBN, il est introuvable et on propose la saisie à la main. Un ISBN trouvé est gardé en cache, pour ne jamais interroger une source deux fois pour le même livre.
- **RM-10 :** l'année affichée est l'année de l'édition qui correspond à l'ISBN, pas celle de l'impression de l'exemplaire. Elle est optionnelle et modifiable comme les autres champs ; elle sert surtout au message de doublon (RM-01). Quand la BnF ne répond pas à temps, elle peut venir d'une autre source et différer (DEC-09).

## Hors périmètre

Pour la V1 :
- la photo d'étagère analysée par l'IA : c'est la vision à terme (DEC-05) ;
- la photo de couverture pour ajouter un livre : prévue pour plus tard ;
- le prêt : prévu pour plus tard (DEC-05) ;
- l'édition avancée, le tri et la recherche dans la bibliothèque ;
- l'emplacement et l'état du livre : prévus pour plus tard ;
- l'inventaire d'objets autres que les livres : c'était l'idée de départ, mise de côté (DEC-01) ;
- les notes, critiques et fonctions sociales : c'est le terrain de Babelio ;
- les retards et relances de prêt (RM-03).

## Personnalité de marque

- **Traits :** simplicité, efficacité, culture.
- **Émotion visée :** la réassurance. On sait que tout y est, on a gagné du temps, on est serein.
- **Voix :** le vouvoiement, des phrases courtes.
- **Mots privilégiés :** bibliothèque, collection, livre.
- **Mots bannis :** ouvrage (le détail est dans le lexique de [`PARCOURS.md`](PARCOURS.md)).

## Antiréférences

- **Le fouillis :** il contredit la réassurance, car on ne voit plus si tout y est.

## Principes produit

- **Pas de saisie inutile :** on ne fait jamais taper ce qu'un scan ou une photo peut donner.
- **Seulement ce qui sert :** une information n'est montrée que si elle sert. L'éditeur et l'édition restent secondaires.
- **L'utilisateur garde la main :** rien n'entre dans la collection sans sa validation, pour qu'il puisse avoir confiance.

## Questions ouvertes

- Le nom définitif du produit (« Mes livres » est provisoire) : tout le projet.
- Les alternatives autres que Babelio (applis d'inventaire, tableur), et la vérification que Babelio n'inventorie pas à partir d'une photo d'étagère : PRODUCT.md, « Ce que les gens font aujourd'hui ».
- La date d'échéance des KPI : PRODUCT.md, « KPI ».
- La règle de choix quand la BnF renvoie plusieurs notices pour un même ISBN : DEC-06.
- Le délai de suppression d'une photo dont la liste n'est jamais validée : PRODUCT.md, RM-05.
- Les couleurs et les polices : DESIGN.md.
