# Exploration : Mes livres

Ce fichier garde ce que les premiers tests ont appris, et ce qu'il reste à dégrossir pour la V2 : l'ajout en masse par la photo d'une étagère. Il ne décrit pas la V1 : elle est dans [`PRODUCT.md`](PRODUCT.md). Les choix tranchés restent dans [`DECISION.md`](DECISION.md) (DEC-02 à DEC-05).

## Ce qu'on sait déjà

- **On a :**
  - le vécu d'Hortense : elle a voulu faire l'état des lieux d'une bibliothèque familiale pour repérer les doublons, et le besoin portait sur l'analyse d'une photo d'étagères (entretien de lancement, 2026-12-16) ;
  - un premier test d'une IA multimodale sur 4 étagères d'Hortense : le comptage et l'identification atteignent leurs objectifs (DEC-03, DEC-04) ;
  - un test par l'API sur 5 étagères d'Hortense, avec Claude Haiku 5.5 et Claude Sonnet 5.5 (DEC-26) : les titres et auteurs sont globalement justes, et le cadre de chaque tranche à peu près bien placé ; les livres couchés n'étaient comptés qu'une fois la consigne complétée ;
  - un test des sources sur 10 ISBN de la bibliothèque d'Hortense : la BnF, puis Inventaire, puis Open Library trouvent les 10 fiches, avec leur couverture (DEC-06).
- **On n'a pas encore :**
  - d'entretiens avec d'autres personnes qui ont beaucoup de livres ;
  - de test sur un échantillon plus large que 10 livres, ni de mesure pendant l'usage réel (RM-08).

## Les hypothèses

| # | Hypothèse | Comment la vérifier | Seuil de validation | Statut |
|---|---|---|---|---|
| H1 | Une IA multimodale (Claude, testé dans l'appli du téléphone) compte et identifie les livres d'une photo d'étagère. | Le jeu de test : des photos des étagères d'Hortense, prises avec le téléphone et comparées à la réalité à la main (DEC-02). | Les KPI de la V2 sont atteints. | confirmée sur 4 étagères (DEC-03, DEC-04) |
| H2 | Open Library connaît assez bien les livres français pour compléter l'éditeur quand l'IA ne le lit pas. | La part des livres identifiés par l'IA qu'Open Library retrouve. | À définir | reportée à la V2 (DEC-05) |
| H3 | La BnF, puis Inventaire, puis Open Library retrouvent par leur ISBN la fiche de la plupart des livres d'Hortense. | Un test sur des ISBN réels (`scripts/test-isbn.mjs`), puis la mesure des sources pendant l'usage (RM-08). | Au moins 90 % des livres scannés ont une fiche trouvée, et au moins 95 % des fiches trouvées ont un titre et un auteur justes. | confirmée sur 10 livres : 100 % et 100 % (DEC-07) ; suivie par les KPI de la V1 |

L'OCR (Google Cloud Vision, Tesseract.js) a été écarté : voir DEC-02.

## V2 : l'ajout en masse, à dégrossir

**L'idée :** on photographie une étagère. Un modèle d'IA multimodal compte les livres de l'étagère principale et rend pour chacun le titre et l'auteur quand il en est sûr. Les livres qu'il n'identifie pas sont marqués sur la photo, pour qu'on sorte de l'étagère ceux à scanner. Plus tard encore, on pourra ajouter ou corriger un cadre à la main. Cette étape reprend telle quelle la recherche par ISBN de la V1, et rien n'entre dans la collection sans validation (RM-04).

**Les KPI testés :**

| KPI | Cible | Mesure |
|---|---|---|
| Comptage : livres détectés / livres visibles sur la photo | 100 % | à la main, sur le jeu de test (photos prises avec le téléphone) |
| Identification : livres avec titre et auteur justes / livres lisibles sur la photo (l'éditeur est un bonus, RM-02) | plus de 80 % | à la main, sur le jeu de test |

**Les règles déjà posées :**
- **RM-05 :** la photo est supprimée une fois la liste validée. Pour une photo dont la liste n'est jamais validée, le délai de suppression est à définir.
- **RM-07 :** sur une photo, on ne compte que les livres de l'étagère principale, celle qui est entièrement visible. Les étagères coupées en haut ou en bas de la photo, les objets, les magazines et les papiers sont ignorés. Un livre dont le titre est illisible est compté quand même, comme « illisible ».

**La consigne testée** (DEC-03, complétée par DEC-26 pour les livres couchés), envoyée avec chaque photo. Par l'API, `scripts/test-etagere.mjs` y ajoute un cadre en pixels pour chaque tranche et une réponse en JSON :

```
Tu inventories des livres à partir d'une photo d'étagère.
Règles :
- Ne compte que les livres de l'étagère principale, celle qui est entièrement visible. Ignore les étagères coupées en haut ou en bas de la photo.
- Ignore tout ce qui n'est pas un livre (objets, magazines, cadres, papiers).
- Un livre dont tu ne lis pas le titre est quand même compté, avec le titre « illisible ». N'invente rien.
- Compte aussi les livres couchés à plat sur cette étagère (en pile, posés sur les livres debout ou à côté) : ce sont des livres de l'étagère principale.
Réponds uniquement par :
1. Le nombre de livres comptés.
2. Un tableau, de gauche à droite : n°, titre, auteur, éditeur (vide si tu ne le lis pas).
```

**Tranché par DEC-27 :** Claude Sonnet 5.5 (environ 0,03 $ par photo), la photo tournée d'un quart de tour, la vérification au catalogue de la BnF, l'écran de validation, et RM-05 (la photo n'est gardée nulle part). Essayé sur le téléphone d'Hortense après la publication : la lecture marche bien. **Reste à trancher :** l'échéance des KPI, et un test sur des étagères plus difficiles (reflets, poches serrés, photo de biais).

## Les outils de test

| Pour… | Regarde… |
|---|---|
| les photos de test d'Hortense | `test-ocr/photos/` (non versionné) |
| tester un modèle d'IA par l'API sur ces photos | `scripts/test-ia.mjs` : clé `ANTHROPIC_API_KEY` dans `.env`, lancer `node --env-file=.env scripts/test-ia.mjs [texte du nom des photos]` (autre modèle : variable `MODELE`, prix à ajouter dans `PRIX`), résultats dans `test-ocr/resultats-<modèle>.md` |
| tester la photo d'étagère par l'API, avec la place de chaque tranche | `node --env-file=.env scripts/test-etagere.mjs [texte du nom des photos]` : Claude Haiku 5.5 et Claude Sonnet 5.5 côte à côte (un seul : variable `MODELES`), la consigne de référence plus un cadre par tranche ; photos annotées dans `test-ocr/etageres/`, bilan à noter dans `test-ocr/resultats-etageres.md` ; `TOURNER=90` tourne la photo d'un quart de tour |
| noter les essais de la photo d'étagère | `node scripts/note-etageres.mjs` : compare chaque bilan `test-ocr/resultats-etageres*.md` à la liste juste de chaque photo, corrigée à la main dans `test-ocr/reference-etageres.md` ; livres justes, auteurs faux, illisibles, en trop et oubliés dans `test-ocr/notes-etageres.md` |
| vérifier les livres lus dans le catalogue de la BnF | `node scripts/test-catalogues.mjs [bilan]` : chaque livre lu est cherché par titre et auteur (requêtes de la plus précise à la plus large) ; confirmé, auteur différent ou à vérifier, comparé à la référence (erreurs attrapées, fausses alertes) dans `test-ocr/resultats-catalogues.md` |
| chercher ces résultats dans Open Library (H2) | `node scripts/completer-openlibrary.mjs test-ocr/resultats-<modèle>.md` : propositions dans `test-ocr/openlibrary-<fichier>.json`, à charger dans la page de notation ; lent (plusieurs secondes par livre) |
| noter ces résultats et calculer les KPI | `scripts/noter-test.html`, à ouvrir dans le navigateur : charger le fichier de résultats et les photos, noter chaque ligne, télécharger le bilan |
