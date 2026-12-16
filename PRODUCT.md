# Produit : Mes livres

Ce fichier dit pourquoi le produit existe, pour qui, et ce qu'il fait ou ne fait pas. Un changement de cible, de promesse, de périmètre ou de voix passe d'abord par une entrée de [`DECISION.md`](DECISION.md).

Contexte : « Mes livres » est un nom provisoire. Le projet sert d'exploration et de portfolio à Hortense : il porte sur le scan mobile et la maîtrise de l'IA.

## Plateforme

Web (PWA installable), sur téléphone d'abord : on photographie ses étagères là où sont les livres.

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
  - le vécu d'Hortense : elle a voulu faire l'état des lieux d'une bibliothèque familiale pour repérer les doublons, et le besoin portait sur l'analyse d'une photo d'étagères (entretien de lancement, 2026-12-16).
- **On n'a pas encore :**
  - d'entretiens avec d'autres personnes qui ont beaucoup de livres ;
  - de mesure de la qualité d'une IA multimodale sur des photos d'étagères ;
  - de connaissance du taux de couverture d'Open Library pour des livres français (éditeur, édition).

## Les hypothèses à tester

| # | Hypothèse | Comment la vérifier | Seuil de validation | Statut |
|---|---|---|---|---|
| H1 | Une IA multimodale (Claude, testé dans l'appli du téléphone) compte et identifie les livres d'une photo d'étagère. | Le jeu de test : des photos des étagères d'Hortense, prises avec le téléphone et comparées à la réalité à la main (DEC-02). | Les deux KPI ci-dessous sont atteints. | confirmée sur 4 étagères : les deux KPI sont atteints (DEC-03, DEC-04) |
| H2 | Open Library connaît assez bien les livres français pour compléter l'éditeur quand l'IA ne le lit pas. | La part des livres identifiés par l'IA qu'Open Library retrouve. | À définir | à tester |

L'OCR (Google Cloud Vision, Tesseract.js) a été écarté : voir DEC-02.

## Cibles et personas

Toute personne qui veut faire l'état des lieux des livres qu'elle a chez elle, et Hortense en premier.

**1. La personne qui veut y voir clair dans sa bibliothèque**
- **Situation :** elle a beaucoup de livres chez elle.
- **Besoin :** savoir ce qu'elle possède, repérer ses doublons et savoir où sont ses livres. Plus tard, elle voudra aussi l'édition et l'état de chaque livre.
- **Frein :** la saisie livre par livre est trop longue.

**2. La personne qui prête et emprunte des livres**
- **Situation :** elle prête des livres à ses proches et en emprunte.
- **Besoin :** savoir quel livre est prêté à qui, et quel livre lui a été prêté par qui.
- **Frein :** sans base de ses livres, elle oublie de noter les prêts. Une bibliothèque numérique rend le suivi plus fiable.

**Pas visés :**
- les bibliothèques publiques et les libraires : leurs besoins sont professionnels ;
- le réseau social de lecteurs (notes, critiques) : c'est déjà le terrain de Babelio.

## Objectifs

- **Pour l'utilisateur :** inventorier sa bibliothèque uniquement à partir de photos d'ensemble, sans saisir les livres un par un.
- **Pour Hortense :** progresser sur le scan mobile et sur la maîtrise de l'IA, et disposer d'un projet présentable dans un portfolio.

## KPI

| KPI | Cible | Échéance | Mesure (outil, événement) |
|---|---|---|---|
| Comptage : livres détectés / livres visibles sur la photo | 100 % | première version de l'app (date à définir) | à la main, sur le jeu de test (photos prises avec le téléphone) |
| Identification : livres avec titre et auteur justes / livres lisibles sur la photo (l'éditeur est un bonus, RM-02) | plus de 80 % | première version de l'app (date à définir) | à la main, sur le jeu de test (photos prises avec le téléphone) |

**Métrique d'activation :** la première photo d'étagère donne une liste que l'utilisateur valide. On la compte à la main au début. Aucun outil d'analytics n'est prévu dans la V1.

## Solution retenue

On photographie une étagère. Un modèle d'IA multimodal regarde la photo, compte les livres de l'étagère principale et rend pour chacun le titre, l'auteur et l'éditeur. Open Library peut compléter l'éditeur. L'utilisateur corrige la liste, puis la valide, et les livres entrent dans sa collection. L'OCR a été écarté parce qu'il ne sait ni séparer les tranches, ni ignorer les objets, ni compter (DEC-02). Le test dans l'appli Claude a confirmé l'approche (DEC-03). Le choix de l'endroit où tourne l'appli (une PWA, ou une page dans l'appli Claude) reste à faire. Les alternatives écartées sont dans DEC-01 et DEC-02 de [`DECISION.md`](DECISION.md).

**La consigne testée** (DEC-03), envoyée avec chaque photo :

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

**Positionnement :** on ne saisit pas sa bibliothèque livre par livre, on la photographie, étagère par étagère.

## User stories

### US-01 · Se connecter
En tant que personne qui veut y voir clair dans sa bibliothèque, je veux me connecter, pour retrouver ma collection sur n'importe quel appareil.
- Critères d'acceptation : la connexion se fait par e-mail. Chaque utilisateur ne voit que ses propres livres (RM-06).

### US-02 · Photographier une étagère
En tant que personne qui veut y voir clair dans sa bibliothèque, je veux photographier une étagère, pour obtenir la liste de ses livres sans rien saisir.
- Critères d'acceptation : la photo vient de l'appareil photo ou de la galerie. La liste affiche le nombre de livres détectés et, pour chaque livre, le titre et l'auteur, plus l'éditeur s'il est trouvé. Un livre non identifié apparaît comme tel, il n'est jamais deviné.

### US-03 · Corriger la liste
En tant que personne qui veut y voir clair dans sa bibliothèque, je veux corriger la liste avant de la valider, pour que ma collection soit juste.
- Critères d'acceptation : on peut modifier un titre ou un auteur, supprimer un livre et ajouter un livre oublié. Rien n'est enregistré avant la validation (RM-04).

### US-04 · Voir ses doublons
En tant que personne qui veut y voir clair dans sa bibliothèque, je veux voir mes doublons, pour savoir quels livres j'ai en double.
- Critères d'acceptation : deux livres de même titre et de même auteur sont signalés dans la bibliothèque (RM-01).

### US-05 · Noter un prêt
En tant que personne qui prête et emprunte des livres, je veux noter qu'un livre est prêté à quelqu'un, ou prêté par quelqu'un, pour savoir où il est.
- Critères d'acceptation : depuis la fiche du livre, on choisit le sens du prêt et on saisit le nom de la personne en texte libre. Le prêt se retire en un geste. Le livre reste dans la collection (RM-03).

## Règles métier

- **RM-01 :** deux livres sont des doublons s'ils ont le même titre et le même auteur. Ignorer les majuscules et les accents dans la comparaison : à confirmer.
- **RM-02 :** l'éditeur et l'édition sont des informations secondaires. Ils n'entrent pas dans la détection des doublons.
- **RM-03 :** un prêt est un état du livre, « prêté à <nom> » ou « prêté par <nom> ». Le livre reste dans la collection. Il n'y a pas de notion de retard, ni de date limite, ni de relance.
- **RM-04 :** rien n'entre dans la collection sans la validation de l'utilisateur.
- **RM-05 :** la photo est supprimée une fois la liste validée. Pour une photo dont la liste n'est jamais validée, le délai de suppression est à définir.
- **RM-06 :** chaque utilisateur ne voit et ne modifie que ses propres livres.
- **RM-07 :** sur une photo, on ne compte que les livres de l'étagère principale, celle qui est entièrement visible. Les étagères coupées en haut ou en bas de la photo, les objets, les magazines et les papiers sont ignorés. Un livre dont le titre est illisible est compté quand même, comme « illisible ».

## Hors périmètre

Pour la V1 :
- le scan du code-barres ISBN et la photo de couverture, pour l'ajout d'un livre à l'unité : prévus pour plus tard ;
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

- **Pas de saisie inutile :** on ne fait jamais saisir ce qu'une photo peut donner.
- **Seulement ce qui sert :** une information n'est montrée que si elle sert. L'éditeur et l'édition restent secondaires.
- **L'utilisateur garde la main :** rien n'entre dans la collection sans sa validation, pour qu'il puisse avoir confiance.

## Questions ouvertes

- Le nom définitif du produit (« Mes livres » est provisoire) : tout le projet.
- Les alternatives autres que Babelio (applis d'inventaire, tableur), et la vérification que Babelio n'inventorie pas à partir d'une photo d'étagère : PRODUCT.md, « Ce que les gens font aujourd'hui ».
- Le seuil de validation de H2 : PRODUCT.md, « Les hypothèses à tester ».
- La date d'échéance des KPI : PRODUCT.md, « KPI ».
- La comparaison des doublons doit-elle ignorer les majuscules et les accents ? PRODUCT.md, RM-01.
- Le délai de suppression d'une photo dont la liste n'est jamais validée : PRODUCT.md, RM-05.
- « Photographier » ou « scanner » dans l'interface : PARCOURS.md, « Lexique ».
- Les couleurs et les polices : DESIGN.md.
- La solution de production après le test : une PWA avec une IA multimodale gratuite (Gemini, offre gratuite : quotas et besoin d'une carte bancaire à vérifier), ou une page dans l'appli Claude (ouverture de l'appareil photo à vérifier, utilisateurs limités aux comptes Claude) : DEC-02.
