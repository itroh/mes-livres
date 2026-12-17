---
name: "Mes livres"
description: "Clair et sobre, pas surchargé : à préciser avec le skill hallmark."
---

# Design system : Mes livres

Ce fichier est la seule source des couleurs, polices et composants. On réutilise un composant existant avant d'en créer un, et on n'invente ni couleur ni police. Un changement passe par une entrée de [`DECISION.md`](DECISION.md).

## Vue d'ensemble

- **La référence :** l'appli Babelio. On vise des écrans clairs, pas trop chargés.
- **L'ambiance :** elle doit servir la réassurance (voir la personnalité de marque dans [`PRODUCT.md`](PRODUCT.md)). L'image directrice est à définir.

**Ce qu'on rejette :**
- le fouillis (voir les antiréférences de [`PRODUCT.md`](PRODUCT.md)) ;
- les marqueurs du design fait par une IA (voir « À éviter » plus bas).

## Couleurs

À définir avec le skill `/hallmark`. On n'en utilise aucune avant d'avoir rempli cette section.

## Typographie

À définir.

## Mise en page

Mobile d'abord. Le reste (grille, marges, espacements) est à définir.

## Profondeur

À définir.

## Formes

À définir.

## Composants

Aucun composant n'existe encore, et aucun design system n'est réutilisé.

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
