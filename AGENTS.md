# Mes livres : consignes pour les agents

Ce fichier est lu au début de chaque session. Il tient en moins de 200 lignes : au-delà, on renvoie vers un autre fichier.

## Mes livres en bref

Une PWA pour téléphone qui constitue la bibliothèque d'une personne, en trois blocs (DEC-11) : (1) ajouter un livre, un par un, par le scan de son code-barres, son ISBN tapé ou une saisie à la main ; (2) gérer sa liste : chercher, trier, modifier, supprimer, noter le lieu et le prêt ; (3) ajouter en masse par la photo d'une étagère, analysée par une IA. La V1 réunit les blocs 1 et 2 ; le bloc 3 est la V2, en cours (DEC-27, tests dans `docs/EXPLORATION.md`). Elle signale les doublons. La promesse : « Votre bibliothèque, sans rien saisir. » C'est un projet d'exploration et de portfolio, et il s'appelle Tranchefile (DEC-42), « Mes livres » dans le code tant qu'il n'est pas renommé. Le détail est dans `docs/PRODUCT.md`.

- **Hors périmètre :** l'état du livre, les dates et relances de prêt, les objets génériques, les notes et critiques.
- **Ton :** le vouvoiement, des phrases courtes, de la réassurance (détail dans `docs/PRODUCT.md`).

## Règles du produit

- **Voix :** le vouvoiement. On dit « livre », jamais « ouvrage ». Le lexique est dans `docs/PARCOURS.md`.
- **Design :** couleurs, polices et composants viennent de `docs/DESIGN.md`. Réutilise un composant existant avant d'en créer un ; n'invente ni couleur ni police. Tant que `docs/DESIGN.md` ne les définit pas, passe par `/hallmark` et fais valider.
- **Règles métier :** elles sont dans `docs/PRODUCT.md` (RM-xx) ; le code les applique à un seul endroit (voir la carte du code).
- **Honnêteté :** une donnée inconnue s'affiche comme inconnue, jamais devinée. Un livre non identifié reste non identifié. Aucun chiffre, témoignage ou source inventé.
- **Accessibilité :** WCAG 2.2 AA, contraste d'au moins 4,5:1, cibles tactiles d'au moins 44 px, jamais d'information portée par la seule couleur.
- **Pas de saisie inutile :** on ne fait jamais taper ce qu'un scan ou une photo peut donner.
- **Seulement ce qui sert :** le titre et l'auteur d'abord, l'éditeur et l'édition en retrait.
- **L'utilisateur garde la main :** rien n'entre dans la collection sans sa validation (RM-04).

## Travailler avec Hortense

- **Un pas à la fois :** un premier écran, son retour, puis la suite.
- **Dans le doute, une question.**
- **Git :** les commits sont libres. Le push demande toujours l'accord d'Hortense. Un changement de stack, de modèle de données, de parcours ou de design passe d'abord par elle.
- **Tests :** `npm run check`, plus un test sur un vrai ISBN, avant de rendre un travail.

## Technique

- **Stack :** Svelte 5, Vite, TypeScript, en PWA. Node.js 24 ou plus. Le code-barres se lit avec `barcode-detector` (ZXing-C++ en WebAssembly, DEC-10) : Safari sur iPhone n'a pas `BarcodeDetector`. Son module `.wasm` est servi par notre site, et la version de `zxing-wasm` doit rester celle qu'attend `barcode-detector` (un test le vérifie). La caméra exige HTTPS.
- **Hébergement :** Cloudflare Pages, publié par GitHub Actions à chaque push sur `main` (comme pousse-dehors). Le code serveur est dans les Cloudflare Functions du même dépôt : `/api/isbn`, la lecture d'une couverture par l'IA (DEC-12), et pour la photo d'étagère (DEC-27) sa lecture par l'IA et la vérification des livres au catalogue. Toutes vérifient la session avec `src/lib/session-serveur.ts`, qui plafonne aussi les appels à l'IA par personne (DEC-30).
- **Données :** Supabase (base, connexion par e-mail et mot de passe, RLS : chacun ne voit que ses livres). Table `livres` : propriétaire, ISBN, titre, auteur, éditeur, année d'édition, URL de couverture, date d'ajout, lieu, prêt (sens et nom, DEC-22), temps de capture et de fiche (DEC-25), plus la source de chaque champ et les champs corrigés et manquants (RM-08). Une table de cache des ISBN, partagée, et une table des tokens de l'IA par personne (DEC-28) sont écrites par les fonctions serveur seulement.
- **Sources ISBN (RM-09, DEC-06) :** la BnF, puis Inventaire, puis Open Library, côté serveur (la BnF renvoie du XML, et l'accès depuis le navigateur n'est pas garanti). Chaque champ vient de la première source qui le donne. Chaque source a 6 s pour répondre ; une fiche à qui il manque une réponse n'entre pas dans le cache (DEC-09). `scripts/test-isbn.mjs` contient une lecture qui marche pour chacune.
  - **BnF :** `https://catalogue.bnf.fr/api/SRU?version=1.2&operation=searchRetrieve&recordSchema=unimarcXchange&maximumRecords=3&query=bib.fuzzyISBN all "<isbn>"`. Toujours `bib.fuzzyISBN`, jamais `bib.isbn` : beaucoup de notices n'ont que l'ISBN-10. Plusieurs notices : la plus ancienne (DEC-08) ; leurs ISBN-10 ont parfois une clé de contrôle mal recopiée. En UNIMARC : titre en 200 $a (+ $e), éditeur en 214 ou 210 $c, année de l'édition dans 100 $a (caractères 9 à 12), auteurs en 700, 701 et 702 avec leur rôle en $4 (070 auteur, 440 dessinateur : gardés ; 730 traducteur : écarté). Le Dublin Core oublie les dessinateurs. Licence ouverte : citer « BnF » et la date de récupération. En juin 2026, la BnF a changé de catalogue (Noemi) : surveiller le taux d'échec.
  - **Couverture BnF :** `https://openapi.bnf.fr/couverture/image/image/recupererImage?EAN=<isbn>&couverture=1` (bêta). Une erreur 500 veut dire « pas de couverture », pas une panne.
  - **Inventaire.io :** `https://inventaire.io/api/entities/by-uris?uris=isbn:<isbn>` donne l'édition (titre `wdt:P1476`, année `wdt:P577`, éditeur `wdt:P123`, image) ; l'œuvre (`wdt:P629`) donne les auteurs (`wdt:P50`), dont on demande ensuite le nom. Données CC0. Lecture seule : jamais `autocreate`.
  - **Open Library :** `https://openlibrary.org/api/books?bibkeys=ISBN:<isbn>&format=json&jscmd=data`. Ses auteurs mêlent parfois les traducteurs. Faible volume seulement, avec un lien de courtoisie vers Open Library.
  - **Couvertures :** elles appartiennent aux éditeurs. On les affiche, on ne les redistribue pas.
- **Données personnelles :** l'e-mail de connexion et les noms des personnes liées aux prêts (texte libre) . Les photos de couverture et d'étagère partent à l'API d'Anthropic ; seule la couverture détourée est gardée, dans Supabase Storage (DEC-12, DEC-14) ; la photo d'étagère n'est gardée nulle part (RM-05, DEC-27). La base légale est l'exécution du service.
- **Secrets :** dans `.env`, jamais committé (`.gitignore`). Jamais de clé en dur dans le code. L'URL et la clé publique de Supabase vont dans `.env`. La clé de service de Supabase et une clé d'API d'IA restent côté serveur (secrets Cloudflare), jamais dans le navigateur.

```bash
npm install
npm run dev
npm run check
```

Une tâche n'est finie que si `npm run check` passe.

### Dans le code

| Pour… | Regarde… |
|---|---|
| les outils de test de la photo d'étagère (V2) | `docs/EXPLORATION.md`, « Les outils de test » |
| comparer l'OCR et Claude Haiku sur des couvertures (DEC-12) | `node --env-file=.env scripts/test-couvertures.mjs [test-ocr/couvertures]` : Tesseract.js (titre et auteur devinés par la taille du texte) et la consigne de `src/lib/couverture.ts`, côte à côte dans `test-ocr/resultats-couvertures.md`, avec des colonnes « juste ? » à remplir |
| tester le détourage des couvertures | `node --env-file=.env scripts/test-detourage.mjs [test-ocr/couvertures]` : Claude Haiku lit la couverture et donne ses quatre coins, `src/lib/detourage.ts` la redresse ; images dans `test-ocr/couvertures-detourees/`, bilan dans `test-ocr/resultats-detourage.md` |
| refaire les icônes de l'appli | `node scripts/icones.mjs` : les PNG de `public/` (192, 512, 180 px) à partir de `public/icone.svg` (DEC-20) |
| tester les sources ISBN (H3) | `node scripts/test-isbn.mjs [test-ocr/isbn.txt]` : une ligne « photo isbn » par livre en entrée ; avec le code de `src/lib/fiche.ts`, fiches BnF, Inventaire et Open Library côte à côte, puis la fiche de la cascade et la source de chaque champ, dans `test-ocr/resultats-isbn.md`, avec une colonne « juste ? » à remplir |
| l'appli | `src/` : `app.css` (jetons de `DESIGN.md` et bouton principal, police Epilogue servie par l'appli), `App.svelte` (session), `Connexion.svelte` (e-mail et mot de passe, mot de passe oublié, DEC-24), `Bibliotheque.svelte` (la liste), `FicheLivre.svelte` (la fiche d'un livre : modifier, supprimer, DEC-17), `Completer.svelte` (« Compléter la fiche » : les éditions du catalogue, le scan ou l'ISBN tapé, ce que la fiche gagne, DEC-39) et `src/lib/completer.ts` (ce qui manque, ce qu'une édition apporte sans rien écraser), `Ajout.svelte` (ISBN, fiche à confirmer, doublon, enregistrement), `Scanner.svelte` (caméra et lecture du code-barres, DEC-10), `Couverture.svelte` (caméra de la couverture, DEC-12), `Alerte.svelte` (l'encadré d'erreur, DEC-21), `LieuPret.svelte` (le lieu et le prêt, à l'ajout et sur la fiche) et `Pret.svelte` (la pastille du prêt, DEC-22), `src/lib/detourage.ts` et `src/lib/photo.ts` (couverture détourée, DEC-14), `src/lib/couvertures.ts` (lecture, envoi et effacement d'une couverture) ; `src/lib/base.ts` (client Supabase), `src/lib/erreurs.ts` (messages d'erreur), `src/lib/icones.ts` (les tracés des pictogrammes servis à plusieurs endroits), `src/lib/fiche.ts` (ISBN et sources : la cascade, RM-09), `src/lib/ajout.ts` (mesure RM-08, doublons RM-01, lieu et prêt à enregistrer), `src/lib/liste.ts` (chercher, filtrer, trier la liste, DEC-23). Tests : `src/**/*.test.ts`, lancés par `npm test` |
| la base | `supabase/schema.sql` : tables `livres` (RLS : chacun les siens) `fiches_isbn` (cache, fermé au navigateur) et `tokens_ia` (les tokens de chaque appel à l'IA, par personne, fermée au navigateur, DEC-28), espace de stockage `couvertures` (public en lecture, chacun écrit dans son dossier, DEC-14), à coller dans Supabase > SQL Editor |
| la lecture d'une couverture (DEC-12) | `functions/api/couverture.ts` : `POST /api/couverture` avec le jeton de session et `{ image: <JPEG en base64> }` ; consigne, modèle et nettoyage dans `src/lib/couverture.ts` ; l'image cherchée ensuite à la BnF par titre, auteur et éditeur (`couvertureParTexte` dans `src/lib/fiche.ts`, DEC-13). Secret Cloudflare `ANTHROPIC_API_KEY`, et la même ligne dans `.dev.vars` en local |
| la photo d'étagère (DEC-27) | `src/Etagere.svelte` (prise, lecture, liste à valider, livres à scanner), `src/lib/etagere.ts` (consigne, modèle, nettoyage, cadres, vérification au catalogue de la BnF et couverture de chaque livre confirmé, DEC-38 : partagé avec les scripts de test), `src/lib/etageres.ts` (photo tournée, appels au serveur) ; `functions/api/etagere.ts` (`POST /api/etagere`, `{ image, largeur, hauteur }`, secret `ANTHROPIC_API_KEY`) et `functions/api/verifier.ts` (`POST /api/verifier`, 8 livres au plus par appel : Cloudflare limite les requêtes sortantes) et `functions/api/couvertures.ts` (`POST /api/couvertures`, la couverture des livres confirmés, demandée en fond une fois la liste affichée ; 3 livres au plus par appel, 16 requêtes au plus par livre, DEC-38) |
| compléter la fiche d'un livre (DEC-39) | `functions/api/editions.ts` : `POST /api/editions` avec `{ titre, auteur, editeur }`, les éditions du livre au catalogue de la BnF (`editions` dans `src/lib/etagere.ts`, mêmes règles que la couverture d'étagère), l'éditeur de la fiche d'abord, 8 au plus, sans couverture ; 502 si le catalogue ne répond pas ; puis `functions/api/images.ts` : `POST /api/images` avec `{ editions: [{ isbn, auteur }] }` (8 au plus), l'image de chacune (`imagesEditions`), demandée une fois la liste affichée |
| la fonction serveur | `functions/api/isbn/[isbn].ts` : `GET /api/isbn/<isbn>` avec le jeton de session (`Authorization: Bearer …`) ; lit le cache, sinon `chercherFiche` ; la durée de chaque étape dans l'en-tête `Server-Timing` (DEC-16). Variables Cloudflare `SUPABASE_URL` et secret `SUPABASE_SECRET_KEY` ; en local, les mêmes dans `.dev.vars` (non versionné), puis `npm run build && npx wrangler@4 pages dev dist` |
| les temps d'ajout (DEC-25) et les tokens de l'IA (DEC-28) | `supabase/mesures.sql`, à lancer dans Supabase > SQL Editor : médiane et 90e centile, par mois, pour l'ISBN et la couverture ; tokens par jour, par personne et par appel |
| la publication | `public/_headers` : le cache des fichiers et la politique de sécurité du contenu (DEC-35 : une nouvelle adresse d'image ou de service s'y ajoute, sinon elle est bloquée) ; `.github/workflows/site.yml` : vérifie, construit, publie sur Cloudflare Pages (projet `mes-livres`). Variables GitHub `VITE_SUPABASE_URL`, `VITE_SUPABASE_CLE_PUBLIQUE` ; secrets `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` |

## La doc

Chaque information est écrite à un seul endroit ; partout ailleurs, un lien y renvoie. Ces fichiers sont la mémoire commune de tous les agents : ce que tu apprends de durable (une décision, un piège, une priorité) y entre avant la fin de la session.

| Fichier | Ce qu'il contient | À reprendre quand… |
|---|---|---|
| [`docs/DECISION.md`](docs/DECISION.md) | les choix tranchés et leurs raisons (DEC-xx) | un choix produit, design ou technique est fait ; on ajoute, on ne réécrit pas |
| [`docs/BACKLOG.md`](docs/BACKLOG.md) | le backlog, le seul (Now, Next, Later) | une tâche avance, une piste apparaît ; une tâche terminée quitte la liste |
| [`docs/EXPLORATION.md`](docs/EXPLORATION.md) | les premiers tests, les hypothèses, la V2 à dégrossir et ses outils de test | un test sur la photo d'étagère avance, une hypothèse change de statut |
| [`docs/PRODUCT.md`](docs/PRODUCT.md) | problème, cibles, objectifs, KPI, solution, user stories, règles métier, hors périmètre, marque, principes | la cible, la promesse, une règle métier, le périmètre ou la voix changent ; une hypothèse est confirmée ou écartée |
| [`docs/PARCOURS.md`](docs/PARCOURS.md) | promesse d'écran, règles UX, étapes, écrans, lexique | une étape ou un écran change, un mot entre au lexique |
| [`docs/DESIGN.md`](docs/DESIGN.md) | couleurs, polices, composants, accessibilité | une couleur, une police ou un composant change |
| [`README.md`](README.md) | la présentation publique du dépôt | la promesse ou la façon de lancer le projet changent |
| ce fichier | les règles, la stack, les commandes, la carte du code | une règle, une commande ou un dossier change |

Une décision s'écrit d'abord dans `docs/DECISION.md`, puis dans le fichier qu'elle touche. Rien ne correspond à ce que tu as fait ? Ne touche pas à la doc. Dans Claude Code, `.claude/hooks/doc-reminder.sh` te le rappelle quand du code a changé sans elle.
