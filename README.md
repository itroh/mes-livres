# Mes livres : votre bibliothèque, sans rien saisir

Une appli web pour téléphone (PWA) qui fait l'inventaire de vos livres. Vous scannez un code-barres, ou vous photographiez une étagère entière, et l'appli retrouve les livres au catalogue. Vous savez ce que vous avez, en quel exemplaire, où il est rangé et à qui vous l'avez prêté.

C'est un projet d'exploration et de portfolio. « Mes livres » est un nom provisoire. L'appli est en ligne, mais l'inscription est fermée : seuls les comptes existants s'y connectent.

## Ce que fait l'appli

- **Ajouter un livre :** on scanne son code-barres ou on saisit son ISBN. La fiche (titre, auteur, couverture, éditeur, année de l'édition) vient de la BnF, d'Inventaire ou d'Open Library. Sans ISBN, on photographie la couverture : une IA en lit le titre, l'auteur et l'éditeur, et la couverture est détourée sur la photo.
- **Ajouter une étagère d'un coup :** on photographie une étagère. Une IA lit les tranches, le catalogue de la BnF confirme chaque livre, et on valide la liste. Les livres illisibles sont montrés sur la photo, pour les scanner ensuite.
- **Gérer sa bibliothèque :** chercher, trier et filtrer la liste ; modifier ou supprimer un livre ; noter son lieu et son prêt (« prêté à », « prêté par »). Une fiche incomplète se complète à partir des éditions du catalogue.
- **Les doublons :** l'appli prévient quand vous avez déjà un livre, sans jamais bloquer.

Rien n'entre dans la bibliothèque sans votre validation, et une information inconnue reste vide : elle n'est jamais devinée.

## Comment c'est fait

- **L'appli :** Svelte 5, Vite et TypeScript, installable sur le téléphone. Le code-barres se lit avec `barcode-detector` (ZXing en WebAssembly), car Safari sur iPhone n'a pas de lecteur intégré.
- **Le serveur :** des Cloudflare Pages Functions, dans le même dépôt. Elles interrogent les catalogues et appellent l'API de Claude : Claude Haiku pour une couverture, Claude Sonnet pour une étagère. La clé de l'IA reste côté serveur. Chaque appel vérifie la session, et un plafond quotidien limite les appels à l'IA par personne.
- **Les données :** Supabase (base Postgres, connexion par e-mail et mot de passe). Chacun ne voit que ses livres (RLS). Les photos d'étagère ne sont gardées nulle part ; seule la couverture détourée est conservée.
- **La publication :** GitHub Actions vérifie, construit et publie sur Cloudflare Pages à chaque push sur `main`.

## La doc

Le projet est mené comme un produit, et la doc en garde la trace :

- [`docs/PRODUCT.md`](docs/PRODUCT.md) : le problème, les cibles, les KPI, les user stories et les règles métier.
- [`docs/PARCOURS.md`](docs/PARCOURS.md) : les étapes, les écrans et le lexique.
- [`docs/DESIGN.md`](docs/DESIGN.md) : le design system.
- [`docs/DECISION.md`](docs/DECISION.md) : le journal des décisions, avec leurs raisons.
- [`docs/EXPLORATION.md`](docs/EXPLORATION.md) : les tests de l'IA sur de vraies étagères, les hypothèses et les outils de test.
- [`docs/BACKLOG.md`](docs/BACKLOG.md) : ce qui est en cours et à venir.
- [`AGENTS.md`](AGENTS.md) : les consignes des agents de code et la carte du code.

## Lancer le projet

Il faut Node.js 24 ou plus, un projet Supabase et une clé de l'API d'Anthropic.

1. Dans Supabase, lancez `supabase/schema.sql` (SQL Editor).
2. Copiez `.env.example` en `.env`, avec l'URL et la clé publique de Supabase.
3. Pour les fonctions serveur, créez `.dev.vars` avec `SUPABASE_URL`, `SUPABASE_SECRET_KEY` et `ANTHROPIC_API_KEY`. Ce fichier n'est jamais versionné.

```bash
npm install
npm run dev        # l'appli seule, sans les fonctions serveur
npm run check      # types et tests

npm run build && npx wrangler@4 pages dev dist   # l'appli avec les fonctions serveur
```

## Les données des livres

Elles viennent du catalogue de la BnF (Licence ouverte), d'[Inventaire](https://inventaire.io) (CC0) et d'[Open Library](https://openlibrary.org). Les couvertures appartiennent aux éditeurs : l'appli les affiche, elle ne les redistribue pas.

## Licence

Le code et la doc sont sous licence MIT : voir [`LICENSE`](LICENSE). Le skill `.claude/skills/hallmark/` garde sa propre licence MIT. Les données et les couvertures des livres n'en font pas partie : elles restent à leurs sources et à leurs éditeurs.
