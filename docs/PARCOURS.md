# Parcours : Mes livres

Ce fichier décrit les étapes, les écrans et les mots de l'interface. Une étape qui change de but, de ce qu'elle demande ou de ce qu'elle rend passe par une entrée de [`DECISION.md`](DECISION.md).

## La promesse d'écran

**Votre bibliothèque, sans rien saisir.**

## Les règles du jeu

- **Le scan d'abord.** On ne demande jamais de taper ce qu'un code-barres peut donner. La saisie à la main n'est qu'un secours.
- **Rien sans validation.** La fiche trouvée reste une proposition tant que l'utilisateur ne l'a pas confirmée.
- **L'inconnu se montre.** Un champ que la source ne donne pas reste vide, jamais deviné. Un ISBN introuvable est annoncé comme tel.
- **Prévenir, jamais bloquer.** Un doublon est signalé, et on peut toujours ajouter le livre.
- **Pas de fouillis.** Le titre et l'auteur d'abord. L'éditeur et l'édition restent en retrait.

## Vue d'ensemble

```
① Se connecter  →  ② Voir sa bibliothèque  →  ③ Scanner un livre  →  ④ Confirmer la fiche  →  ② 
                                                        ↓ ISBN introuvable
                                                ⑤ Saisir le livre à la main  →  ②
```

La bibliothèque est l'écran d'accueil. On y revient après chaque ajout. La navigation détaillée (onglets, retours) est à définir.

## ① Se connecter

- **But :** retrouver sa collection.
- **On demande :** l'adresse e-mail et le mot de passe. La première fois, on crée son compte avec les deux.
- **On renvoie :** la bibliothèque.
- **Mots bannis :** à définir.
- **Sortie :** vers ②, une fois connecté.
- **User stories :** US-01.

## ② Voir sa bibliothèque

- **But :** savoir ce qu'on possède.
- **On demande :** rien.
- **On renvoie :** la liste des livres, avec pour chacun sa couverture, son titre, son auteur et son année d'édition. La première fois, la liste est vide et propose de scanner un premier livre.
- **Mots bannis :** à définir.
- **Sortie :** vers ③ (scanner un livre).
- **User stories :** US-07.

## ③ Scanner un livre

- **But :** trouver la fiche d'un livre sans la taper.
- **On demande :** le code-barres du livre devant la caméra, ou l'ISBN tapé à la main si la lecture échoue.
- **On renvoie :** une attente pendant la recherche (RM-09), puis la fiche trouvée.
- **Mots bannis :** à définir.
- **Sortie :** vers ④ si une fiche est trouvée. Si l'ISBN est introuvable, on le dit et on propose ⑤, avec l'ISBN déjà rempli.
- **User stories :** US-02.

## ④ Confirmer la fiche

- **But :** avoir une fiche juste avant de l'enregistrer.
- **On demande :** les corrections éventuelles, puis la confirmation.
- **On renvoie :** le titre, l'auteur, la couverture, l'éditeur et l'« Année de l'édition » (RM-10). Les champs vides le restent, et tous sont modifiables. Si le livre est déjà dans la bibliothèque (RM-01), un message le dit :
  - même année d'édition : « Ce livre est déjà dans votre bibliothèque. L'ajouter quand même ? » ;
  - autre année : « Vous avez déjà ce livre dans une autre édition (2012). Ajouter celle de 2019 ? ».
- **Mots bannis :** à définir.
- **Sortie :** vers ② après la confirmation. L'enregistrement garde la source, les champs corrigés et les champs manquants (RM-08).
- **User stories :** US-03, US-04.

## ⑤ Saisir le livre à la main

- **But :** ajouter un livre que les sources ne connaissent pas.
- **On demande :** le titre, l'auteur, l'éditeur, l'année et l'ISBN (facultatif).
- **On renvoie :** la même vérification des doublons qu'en ④.
- **Mots bannis :** à définir.
- **Sortie :** vers ② après la confirmation.
- **User stories :** US-06, US-04.

## Les écrans

| Écran | Adresse ou nom technique | Étapes servies | Fichier |
|---|---|---|---|
| Connexion | à définir | ① | `src/Connexion.svelte` |
| Bibliothèque (accueil) | à définir | ② | `src/Bibliotheque.svelte` |
| Scan et confirmation | à définir | ③, ④ (et ⑤ quand l'ISBN est introuvable) | `src/Ajout.svelte`, `src/Scanner.svelte` (caméra) |
| Saisie à la main | à définir | ⑤ | à définir |

## Ce qui n'est pas dans le parcours, volontairement

- La photo d'étagère analysée par l'IA, et le prêt : voir « Hors périmètre » dans [`PRODUCT.md`](PRODUCT.md) (DEC-05).
- L'emplacement et l'état du livre, l'édition avancée, le tri et la recherche : voir « Hors périmètre » dans [`PRODUCT.md`](PRODUCT.md).
- Les notes et critiques : voir DEC-01.

## À tester avec de vrais utilisateurs

- Le scan du code-barres dans une pièce mal éclairée, sur un livre ancien ou abîmé : combien d'ISBN faut-il taper à la main ?
- La part des fiches qu'on corrige avant de confirmer (RM-08).

## Lexique

| On dit | On ne dit jamais |
|---|---|
| livre | ouvrage |
| bibliothèque, collection | à définir |
| scanner (le code-barres) | à définir |
| photographier (l'étagère, à terme) | à définir |
| prêté à, prêté par (à terme) | en retard |
