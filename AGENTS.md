# Mes livres : consignes pour les agents

Ce fichier est lu au début de chaque session. Il tient en moins de 200 lignes : au-delà, on renvoie vers un autre fichier.

## Mes livres en bref

Une PWA pour téléphone qui constitue la bibliothèque d'une personne à partir de photos de ses étagères. Elle signale les doublons et garde la trace des prêts. La promesse : « Votre bibliothèque, sans rien saisir. » C'est un projet d'exploration et de portfolio d'Hortense, et le nom est provisoire. Le détail est dans `PRODUCT.md`.

- **Hors champ :** l'ajout à l'unité (scan ISBN, photo de couverture), l'emplacement et l'état du livre, les objets génériques, les notes et critiques, les retards de prêt.
- **Ton :** le vouvoiement, des phrases courtes, de la réassurance (détail dans `PRODUCT.md`).

## Règles du produit

- **Voix :** le vouvoiement. On dit « livre », jamais « ouvrage ». Le lexique est dans `PARCOURS.md`.
- **Design :** couleurs, polices et composants viennent de `DESIGN.md`. Réutilise un composant existant avant d'en créer un ; n'invente ni couleur ni police. Tant que `DESIGN.md` ne les définit pas, passe par `/hallmark` et fais valider.
- **Règles métier :** elles sont dans `PRODUCT.md` (RM-xx) ; le code les applique à un seul endroit (voir la carte du code).
- **Honnêteté :** une donnée inconnue s'affiche comme inconnue, jamais devinée. Un livre non identifié reste non identifié. Aucun chiffre, témoignage ou source inventé.
- **Accessibilité :** WCAG 2.2 AA, contraste d'au moins 4,5:1, cibles tactiles d'au moins 44 px, jamais d'information portée par la seule couleur.
- **Pas de saisie inutile :** on ne fait jamais saisir ce qu'une photo peut donner.
- **Seulement ce qui sert :** le titre et l'auteur d'abord, l'éditeur et l'édition en retrait.
- **L'utilisateur garde la main :** rien n'entre dans la collection sans sa validation (RM-04).

## Travailler avec Hortense

- **Un pas à la fois :** un premier écran, son retour, puis la suite.
- **Dans le doute, une question.**
- **Git :** les commits sont libres. Le push demande toujours l'accord d'Hortense. Un changement de stack, de modèle de données, de parcours ou de design passe d'abord par elle.
- **Tests :** `npm run check`, plus un test sur une photo d'exemple, avant de rendre un travail.

## Technique

- **Stack :** Svelte 5, Vite, TypeScript, en PWA. Node.js 24 ou plus.
- **Hébergement :** Cloudflare Pages, publié par GitHub Actions à chaque push sur `main` (comme pousse-dehors).
- **Données :** Supabase (base, connexion par e-mail, RLS : chacun ne voit que ses livres). La lecture des photos se fait par une IA multimodale (l'OCR est écarté, DEC-02) ; le choix de l'IA et de la solution de production attend le test. Open Library peut compléter l'éditeur.
- **Données personnelles :** l'e-mail de connexion, les noms des personnes liées aux prêts et les photos. Les photos sont supprimées une fois la liste validée (RM-05). La base légale est l'exécution du service.
- **Secrets :** dans `.env`, jamais committé (`.gitignore`). Jamais de clé en dur dans le code. L'URL et la clé publique de Supabase vont dans `.env`. Une clé d'API d'IA, s'il en faut une, reste côté serveur, jamais dans le navigateur.

```bash
npm install
npm run dev
npm run check
```

Une tâche n'est finie que si `npm run check` passe.

### Dans le code

| Pour… | Regarde… |
|---|---|
| les photos de test d'Hortense | `test-ocr/photos/` (non versionné) |
| tester un modèle d'IA par l'API sur ces photos | `scripts/test-ia.mjs` : clé `ANTHROPIC_API_KEY` dans `.env`, lancer `node --env-file=.env scripts/test-ia.mjs [texte du nom des photos]` (autre modèle : variable `MODELE`, prix à ajouter dans `PRIX`), résultats dans `test-ocr/resultats-<modèle>.md` |
| chercher ces résultats dans Open Library (H2) | `node scripts/completer-openlibrary.mjs test-ocr/resultats-<modèle>.md` : propositions dans `test-ocr/openlibrary-<fichier>.json`, à charger dans la page de notation ; lent (plusieurs secondes par livre) |
| noter ces résultats et calculer les KPI | `scripts/noter-test.html`, à ouvrir dans le navigateur : charger le fichier de résultats et les photos, noter chaque ligne, télécharger le bilan |
| le code de l'appli | à définir : il n'existe pas encore |

## La doc

Chaque information est écrite à un seul endroit ; partout ailleurs, un lien y renvoie. Ces fichiers sont la mémoire commune de tous les agents : ce que tu apprends de durable (une décision, un piège, une priorité) y entre avant la fin de la session.

| Fichier | Ce qu'il contient | À reprendre quand… |
|---|---|---|
| [`DECISION.md`](DECISION.md) | les choix tranchés et leurs raisons (DEC-xx) | un choix produit, design ou technique est fait ; on ajoute, on ne réécrit pas |
| [`BACKLOG.md`](BACKLOG.md) | le backlog, le seul (Now, Next, Later) | une tâche avance, une piste apparaît ; une tâche terminée quitte la liste |
| [`PRODUCT.md`](PRODUCT.md) | problème, cibles, objectifs, KPI, solution, user stories, règles métier, hors périmètre, marque, principes | la cible, la promesse, une règle métier, le périmètre ou la voix changent ; une hypothèse est confirmée ou écartée |
| [`PARCOURS.md`](PARCOURS.md) | promesse d'écran, règles UX, étapes, écrans, lexique | une étape ou un écran change, un mot entre au lexique |
| [`DESIGN.md`](DESIGN.md) | couleurs, polices, composants, accessibilité | une couleur, une police ou un composant change |
| [`README.md`](README.md) | la présentation publique du dépôt | la promesse ou la façon de lancer le projet changent |
| ce fichier | les règles, la stack, les commandes, la carte du code | une règle, une commande ou un dossier change |

Une décision s'écrit d'abord dans `DECISION.md`, puis dans le fichier qu'elle touche. Rien ne correspond à ce que tu as fait ? Ne touche pas à la doc. Dans Claude Code, `.claude/hooks/doc-reminder.sh` te le rappelle quand du code a changé sans elle.
