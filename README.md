# Mes livres : votre bibliothèque, sans rien saisir

Une appli web pour téléphone (PWA). Vous scannez le code-barres de vos livres, et l'appli retrouve leur fiche : titre, auteur, couverture, éditeur et année. Elle vous prévient quand vous avez déjà un livre. À terme, vous photographierez vos étagères, et une IA reconnaîtra les livres. C'est un projet d'exploration et de portfolio. « Mes livres » est un nom provisoire.

## Le problème

Faire l'inventaire de ses livres demande de tout ressaisir à la main. Sans cet inventaire, on ne sait pas ce qu'on a en double. Mes livres part du code-barres : la fiche vient de la BnF, d'Inventaire ou d'Open Library, et vous la confirmez. Le détail est dans [`docs/PRODUCT.md`](docs/PRODUCT.md).

## Lancer le projet

Le code n'existe pas encore. Les commandes prévues :

```bash
npm install
npm run dev
npm run check
```

## La doc

- [`docs/PRODUCT.md`](docs/PRODUCT.md) : pourquoi, pour qui, ce que fait le produit.
- [`docs/PARCOURS.md`](docs/PARCOURS.md) : les étapes et les écrans.
- [`docs/DESIGN.md`](docs/DESIGN.md) : le design system.
- [`docs/BACKLOG.md`](docs/BACKLOG.md) : ce qui est en cours et à venir.
- [`docs/DECISION.md`](docs/DECISION.md) : le journal des décisions.

Les données des livres viennent du catalogue de la BnF (Licence ouverte), d'[Inventaire](https://inventaire.io) (CC0) et d'[Open Library](https://openlibrary.org).

## Licence

Tous droits réservés : voir [`LICENSE`](LICENSE).
