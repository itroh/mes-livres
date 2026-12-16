# Parcours : Mes livres

Ce fichier décrit les étapes, les écrans et les mots de l'interface. Une étape qui change de but, de ce qu'elle demande ou de ce qu'elle rend passe par une entrée de [`DECISION.md`](DECISION.md).

## La promesse d'écran

**Votre bibliothèque, sans rien saisir.**

## Les règles du jeu

- **La photo d'abord.** On ne demande jamais de saisir ce qu'une photo peut donner.
- **Rien sans validation.** La liste détectée reste un brouillon tant que l'utilisateur ne l'a pas validée.
- **L'inconnu se montre.** Un livre non identifié s'affiche comme non identifié, jamais deviné.
- **Pas de fouillis.** Le titre et l'auteur d'abord. L'éditeur et l'édition restent en retrait.

## Vue d'ensemble

```
① Se connecter  →  ② Photographier une étagère  →  ③ Corriger la liste  →  ④ Voir sa bibliothèque  →  ⑤ Noter un prêt
```

La bibliothèque est l'écran d'accueil. On y revient après chaque validation. Depuis la bibliothèque, on lance une nouvelle photo ou on ouvre la fiche d'un livre. La navigation détaillée (onglets, retours) est à définir.

## ① Se connecter

- **But :** retrouver sa collection.
- **On demande :** l'adresse e-mail.
- **On renvoie :** la bibliothèque, vide la première fois, avec une invitation à photographier une étagère.
- **Mots bannis :** à définir.
- **Sortie :** vers ④, une fois connecté.
- **User stories :** US-01.

## ② Photographier une étagère

- **But :** obtenir la liste des livres d'une étagère.
- **On demande :** une photo, prise avec l'appareil photo ou choisie dans la galerie.
- **On renvoie :** une attente pendant la lecture de la photo, puis la liste détectée.
- **Mots bannis :** à définir.
- **Sortie :** vers ③ quand la liste est prête. Si la lecture échoue, on propose de reprendre la photo.
- **User stories :** US-02.

## ③ Corriger la liste

- **But :** avoir une liste juste avant de l'enregistrer.
- **On demande :** les corrections (modifier, supprimer, ajouter un livre), puis la validation.
- **On renvoie :** le nombre de livres détectés et, pour chaque livre, le titre et l'auteur, plus l'éditeur s'il est trouvé. Les livres non identifiés sont signalés.
- **Mots bannis :** à définir.
- **Sortie :** vers ④ après la validation. La photo est alors supprimée (RM-05).
- **User stories :** US-03.

## ④ Voir sa bibliothèque

- **But :** savoir ce qu'on possède, et ce qu'on a en double.
- **On demande :** rien.
- **On renvoie :** la collection, avec les doublons signalés (RM-01) et les prêts visibles.
- **Mots bannis :** à définir.
- **Sortie :** vers ② (nouvelle photo) ou vers ⑤ (fiche d'un livre).
- **User stories :** US-04.

## ⑤ Noter un prêt

- **But :** savoir où est un livre.
- **On demande :** le sens du prêt (prêté à ou prêté par) et le nom de la personne.
- **On renvoie :** la fiche du livre, avec son état de prêt. Le prêt se retire en un geste.
- **Mots bannis :** « retard », « relance » : il n'y a pas d'échéance (RM-03).
- **Sortie :** retour vers ④.
- **User stories :** US-05.

## Les écrans

| Écran | Adresse ou nom technique | Étapes servies | Fichier |
|---|---|---|---|
| Connexion | à définir | ① | à définir |
| Bibliothèque (accueil) | à définir | ④ | à définir |
| Prise de photo | à définir | ② | à définir |
| Liste à corriger | à définir | ③ | à définir |
| Fiche d'un livre | à définir | ⑤ | à définir |

## Ce qui n'est pas dans le parcours, volontairement

- L'ajout d'un livre à l'unité, par scan ISBN ou par photo de couverture : voir « Hors périmètre » dans [`PRODUCT.md`](PRODUCT.md).
- L'emplacement et l'état du livre : voir « Hors périmètre » dans [`PRODUCT.md`](PRODUCT.md).
- Les notes et critiques : voir DEC-01.

## À tester avec de vrais utilisateurs

- La qualité de la liste détectée sur de vraies étagères (H1 dans [`PRODUCT.md`](PRODUCT.md)) : combien de corrections faut-il avant de valider ?
- La correction d'une longue liste sur un petit écran : reste-t-elle rapide ?

## Lexique

| On dit | On ne dit jamais |
|---|---|
| livre | ouvrage |
| bibliothèque, collection | à définir |
| prêté à, prêté par | en retard |
| photographier ou scanner : à définir | à définir |
