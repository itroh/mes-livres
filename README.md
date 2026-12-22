# Mes livres : votre bibliothèque, sans rien saisir

Une appli web pour téléphone (PWA) pour faire l'inventaire de vos livres. Vous scannez le code-barres d'un livre, et l'appli retrouve sa fiche : titre, auteur, couverture, éditeur et année. Elle vous prévient quand vous avez déjà un livre. Vous retrouvez ensuite vos livres dans une liste où vous pouvez chercher, trier, noter où chacun est rangé et à qui vous l'avez prêté. Plus tard, vous photographierez vos étagères, et une IA reconnaîtra les livres. C'est un projet d'exploration et de portfolio. « Mes livres » est un nom provisoire.

## Le problème

Faire l'inventaire de ses livres demande de tout ressaisir à la main. Sans cet inventaire, on ne sait pas ce qu'on a en double. Mes livres part du code-barres : la fiche vient de la BnF, d'Inventaire ou d'Open Library, et vous la confirmez. Le détail est dans [`docs/PRODUCT.md`](docs/PRODUCT.md).

## Lancer le projet

Il faut Node.js 24 ou plus, et un fichier `.env` rempli d'après `.env.example`.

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
- [`docs/EXPLORATION.md`](docs/EXPLORATION.md) : les premiers tests et l'ajout en masse par photo, à venir.

Les données des livres viennent du catalogue de la BnF (Licence ouverte), d'[Inventaire](https://inventaire.io) (CC0) et d'[Open Library](https://openlibrary.org).

## Licence

Le code et la doc sont sous licence MIT : voir [`LICENSE`](LICENSE). Le skill `.claude/skills/hallmark/` garde sa propre licence MIT. Les données et les couvertures des livres n'en font pas partie : elles restent à leurs sources et à leurs éditeurs.
