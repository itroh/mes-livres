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
- **RM-05 :** la photo n'est rangée nulle part : elle part à l'IA, reste sur le téléphone le temps de la validation, puis disparaît (DEC-27, [`PRODUCT.md`](PRODUCT.md)).
- **RM-07 :** sur une photo, on ne compte que les livres de l'étagère principale, celle qui est entièrement visible. Les étagères coupées en haut ou en bas de la photo, les objets, les magazines et les papiers sont ignorés. Un livre dont le titre est illisible est compté quand même, comme « illisible ».

**La consigne de référence** (DEC-03, complétée par DEC-26 pour les livres couchés, puis par DEC-27 : ne rien compléter de mémoire, et l'ordre des livres), envoyée avec chaque photo. L'appli et `scripts/test-etagere.mjs` prennent la même, dans `consigneEtagere` (`src/lib/etagere.ts`), avec en plus le cadre en pixels de chaque tranche et une réponse en JSON :

```
Tu inventories des livres à partir d'une photo d'étagère.
Règles :
- Ne compte que les livres de l'étagère principale, celle qui est entièrement visible. Ignore les étagères coupées en haut ou en bas de la photo.
- Ignore tout ce qui n'est pas un livre (objets, magazines, cadres, papiers).
- Un livre dont tu ne lis pas le titre est quand même compté, avec le titre « illisible ». N'invente rien, ne complète pas de mémoire.
- Compte aussi les livres couchés à plat sur cette étagère (en pile, posés sur les livres debout ou à côté) : ce sont des livres de l'étagère principale.
- Donne d'abord les livres debout, de gauche à droite, puis les livres couchés, pile par pile de gauche à droite et de haut en bas.
```

La première version, testée dans l'appli Claude du téléphone (DEC-03), demandait à la place le nombre de livres puis un tableau (n°, titre, auteur, éditeur).

**Tranché par DEC-27 :** Claude Sonnet 5.5 (environ 0,03 $ par photo), la photo envoyée à l'endroit (DEC-40 ; DEC-27 la tournait d'un quart de tour), la vérification au catalogue de la BnF, l'écran de validation, et RM-05 (la photo n'est gardée nulle part). Essayé sur le téléphone d'Hortense après la publication : la lecture marche bien. **Reste à trancher :** l'échéance des KPI, et un test sur des étagères plus difficiles (reflets, poches serrés, photo de biais).

### Une couverture pour les livres d'étagère (test du 2026-12-20)

**Le besoin :** un livre ajouté par la photo d'une étagère n'a ni ISBN, ni année, ni couverture. Dans la liste, chacun affiche « pas de couverture ». Hortense veut d'abord les couvertures. La couverture d'une autre édition du même livre lui va, comme pour la couverture lue (DEC-13). À défaut, l'utilisateur tape l'ISBN ou photographie la couverture.

**Le résultat :** sur les 5 étagères (lecture de Sonnet, photo tournée), 132 des 138 livres lisibles sont confirmés au catalogue. **116 ont une couverture (88 %)**, sans geste de l'utilisateur : 49 de la BnF, 41 d'Open Library, 26 d'Inventaire. Aucune image ne sert à deux titres différents.

**Les images vérifiées par Hortense** (le 2026-12-20, à l'œil, sur trois passages) :

| Passage | Images notées | Justes | Autre édition | Fausses |
|---|---|---|---|---|
| Premier | 115 | 85 (74 %) | 28 (24 %) | 2 |
| Avec l'auteur vérifié chez Open Library et l'éditeur lu d'abord | 98 | 81 (83 %) | 17 (17 %) | 0 |

Le dernier passage ne compte que 98 images : la BnF n'a confirmé que 112 livres, faute de réponses (voir « À savoir »). « Autre édition » : le bon livre, une autre couverture, surtout des BD rééditées (Tintin, Astérix).

Ce que chaque passage a appris :
- **Les deux fausses du premier passage venaient des sources.** Chez Open Library, l'ISBN de *On a marché sur la Lune* est rangé sous Gilbert Delahaye (*Martine*, chez Casterman aussi), avec l'image de cet autre livre : on vérifie maintenant l'auteur de la fiche d'Open Library avant de prendre son image. Chez Inventaire, la fiche de *La Marque de Windfield* (Robert Laffont) a une image fausse, déposée par un utilisateur.
- **Mettre Inventaire en dernier ne vaut pas le coup.** Sur les 16 images que ça changeait : 7 justes au lieu de 9, 1 fausse au lieu de 2. Les images d'Inventaire montrent plus souvent l'édition que les lecteurs ont en main : on garde l'ordre BnF, Open Library, Inventaire, édition par édition.
- **L'éditeur lu sur la tranche vise la bonne édition.** On essaie d'abord la notice dont l'éditeur ou la collection est celui lu (Folio, Actes Sud, Le Livre de poche…) : sur les 15 images que ça changeait, 14 justes au lieu de 10. L'IA lit un éditeur pour 87 livres sur 144 ; elle prend parfois l'auteur pour l'éditeur (« Maester »).

**Ce qui marchait moins bien :**
- `couvertureParTexte` (DEC-13), lancée avec ce que l'IA a lu, en trouve 77, dont au moins 14 fausses. Elle coupe le titre au « : », et tous les tomes d'une série prennent la même image.
- La notice qui confirme le livre (`verifierLivre`) n'en donne que 44. C'est la première qui ressemble : pour Tintin, souvent un DVD ou une cassette, sans ISBN.

**Comment on y arrive :** on reprend les requêtes de la vérification, limitées aux textes imprimés (`bib.doctype any "a"`), en gardant 20 notices au lieu de 10. Sans ce filtre, les albums de Tintin arrivaient après 15 à 18 DVD, cassettes et livres audio, au-delà de la 20e notice. On ne garde que les notices qui sont bien ce livre, puis on essaie leurs ISBN : image de la BnF, sinon d'Open Library, sinon d'Inventaire. Une notice est gardée si :
- son titre est presque le même, mot pour mot (au moins 0,75 de mots en commun), sans accents ni ligatures, les nombres en chiffres : l'IA lit « Sœur » et « Les Sept Boules de cristal », la BnF écrit « Soeur » et « Les 7 boules de cristal » ;
- pour une série, la série et le numéro de la notice (zones 225 et 461) correspondent : *Les Cahiers d'Esther Histoires de mes 10 ans*, ou *Le Combat ordinaire* II, qui s'appelle *Les quantités négligeables* au catalogue. Quand le titre lu est écrit « Série : Tome », seul le titre du tome compte, sinon un nom de série long suffit ;
- le numéro de tome lu (« Tome 5 », « (2) », « IV ») est celui de la notice. Sinon, pas d'image : une image fausse vaut moins que pas d'image ;
- le titre de partie d'un recueil ne suffit pas : *L'Île noire* n'est pas *Archives Hergé : 1937* ;
- une notice à moitié moins proche que la meilleure, ou pire, est écartée : l'album *Astérix chez Rahãzade* passe, son *carnet de croquis* non. Un complément plus léger reste : *La Ballade des Dalton : et autres histoires*, c'est bien l'album ;
- le nom de l'auteur collé au titre par l'IA (« Peter May - L'Île du serment ») est retiré.

Parmi les notices gardées, l'édition de l'éditeur lu passe d'abord, puis une édition en français : *El tresor de Rackham le Rouge* (en picard) ressemble assez au titre lu pour passer. Une édition dans une autre langue reste possible : *Vida del Buscón* est en espagnol sur l'étagère.

**Pas d'image au hasard :** sans auteur lu, un titre que portent des livres d'auteurs différents ne dit pas lequel on a. *Arrêts sur images* est le titre de 4 livres (Schneidermann, Guinard…), *Le Skateboard* de 7. Ces titres n'ont pas d'image. Une notice sans auteur compte comme un livre de plus.

**Ce qui reste sans couverture (16 livres) :**
- 6 ont un ISBN, mais aucune image à la BnF, chez Open Library ou chez Inventaire : *Ratapoil*, *La face nord de René Desmaison*, *Sonates pour un homme seul*, le tome 2 de *Sœur Marie-Thérèse*, *Vida del Buscón* (l'IA a lu un titre plus court que celui de l'édition), *Heureux les humbles* (la réédition de 2017). il leur reste l'ISBN tapé ou la photo de la couverture (Google Books reste écarté : DEC-06, confirmé par Hortense le 2026-12-20) ;
- 6 n'ont aucun ISBN à essayer : les livres anciens (*Lectures morales* 1903, *Romans de Voltaire* 1867), *Langages de rue*, et des titres lus autrement qu'au catalogue (*Yosemite Camp 4* pour *Camp 4, chroniques du Yosemite*, où « 4 » est pris pour un tome ; *Kapital* pour *Kapital, un an de graffiti à Paris*). Pour *Acquefacques : L'Épaisseur du miroir*, la BnF ne renvoie rien, sans qu'on sache pourquoi ;
- 4 ont un titre ambigu, sans auteur lu (voir plus haut).

**À savoir :**
- d'un passage à l'autre, 2 ou 3 livres gagnent ou perdent leur image, et la vérification confirme de 112 à 132 livres : la BnF répond moins bien quand on enchaîne les requêtes, et de moins en moins après plusieurs passages dans la journée ;
- une adaptation au même titre peut arriver à égalité avec le livre : pour *Le Rouge et le Noir*, un manga ;
- les règles sont réglées sur ces 5 étagères seulement ;
- dans l'appli, la vérification prend elle aussi le filtre des textes imprimés. Testé le 2026-12-20 sur les 5 étagères, livre par livre dans le même passage : il ne fait perdre aucun livre confirmé (132 avec ou sans), il en gagne un (« Les Vieux Fourneaux : La Magicienne »). La couverture (`couvrir`, `src/lib/etagere.ts`) est demandée après la vérification, en fond (`/api/couvertures`) : la chercher dans la même passe faisait passer la vérification d'un livre de 0,4 s à 1 s en médiane, de 1,3 s à 5 s au 90e centile, de 8 s à 11 s au pire, et la liste attend le livre le plus lent. Un livre coûte jusqu'à 15 requêtes ; Cloudflare en permet 50 par appel, d'où 3 livres par appel et un plafond de 16 par livre, qui n'a coupé aucune couverture (116 sur 132 confirmés, les mêmes images qu'avant le portage dans l'appli).

### Les éditions d'un livre, pour compléter sa fiche (test du 2026-12-20, DEC-39)

**Le besoin :** sur la fiche d'un livre sans ISBN ni année, lister ses éditions au catalogue de la BnF, avec ce que la fiche a déjà (titre, auteur, éditeur), pour qu'on touche la sienne.

**Le résultat :** sur les 138 livres lisibles des 5 étagères (lecture de Sonnet, comme s'ils étaient déjà dans la bibliothèque), **133 ont au moins une édition**, 3,6 en moyenne ; 5 n'en ont aucune. Quand l'éditeur est lu sur la tranche (82 livres), l'édition de cet éditeur vient en premier pour 71. La première édition a une image pour 91 livres, un ISBN pour 113. Une recherche prenait 2 s en médiane, 4 s au 90e centile, 11 s au pire, presque tout pour les images (Open Library : 2 à 4 s) ; la liste arrive maintenant en 0,4 s en médiane, 1,3 s au 90e centile, 8 s au pire (un délai dépassé), et les images après (DEC-39, « Plus rapide »).

**Ce qu'on en retient :**
- les règles sont celles de la couverture d'étagère (`garder`, `src/lib/etagere.ts`) : les deux s'appuient sur le même code ;
- une requête avec l'éditeur passe d'abord (celle de DEC-13) : sans elle, l'édition de l'éditeur lu se perd souvent parmi les 20 notices des autres (68 livres sur 81 l'avaient en premier, 70 sur 82 avec) ;
- les anciennes notices collent l'auteur au titre (« Malataverne . Bernard Clavel », J'ai lu, 1969) : la partie avant « . » compte aussi (71 sur 82). La couverture des étagères n'en change pas (les mêmes 117 images) ;
- restent derrière : une édition que la BnF classe en « multimédia multisupport » (« Les Fils de la nuit » chez Libertalia, sans doute avec un disque), écartée comme les DVD de Tintin ; des éditeurs que le catalogue n'a pas pour ce titre ; pour ceux-là, le scan ou l'ISBN tapé ;
- les couvertures des éditions sont cherchées sur le serveur, à part (`/api/images`, une fois la liste affichée), avec le contrôle de l'auteur d'Open Library : une image fausse ferait choisir la mauvaise édition. 8 éditions au plus, 48 requêtes au plus par appel (Cloudflare en permet 50).

**À savoir :** deux tests qui interrogent la BnF en même temps se gênent : lancés ensemble, la couverture d'étagère a perdu 5 livres confirmés et changé de source pour 2 images. Les lancer l'un après l'autre.

## Les outils de test

| Pour… | Regarde… |
|---|---|
| les photos de test d'Hortense | `test-ocr/photos/` (non versionné) |
| tester un modèle d'IA par l'API sur ces photos | `scripts/test-ia.mjs` : clé `ANTHROPIC_API_KEY` dans `.env`, lancer `node --env-file=.env scripts/test-ia.mjs [texte du nom des photos]` (autre modèle : variable `MODELE`, prix à ajouter dans `PRIX`), résultats dans `test-ocr/resultats-<modèle>.md` |
| tester la photo d'étagère par l'API, avec la place de chaque tranche | `node --env-file=.env scripts/test-etagere.mjs [texte du nom des photos]` : Claude Haiku 5.5 et Claude Sonnet 5.5 côte à côte (un seul : variable `MODELES`), la consigne de référence plus un cadre par tranche ; photos annotées dans `test-ocr/etageres/`, bilan à noter dans `test-ocr/resultats-etageres.md` ; `TOURNER=90` tourne la photo d'un quart de tour |
| noter les essais de la photo d'étagère | `node scripts/note-etageres.mjs` : compare chaque bilan `test-ocr/resultats-etageres*.md` à la liste juste de chaque photo, corrigée à la main dans `test-ocr/reference-etageres.md` ; livres justes, auteurs faux, illisibles, en trop et oubliés dans `test-ocr/notes-etageres.md` |
| vérifier les livres lus dans le catalogue de la BnF | `node scripts/test-catalogues.mjs [bilan]` : chaque livre lu est cherché par titre et auteur (requêtes de la plus précise à la plus large) ; confirmé, auteur différent ou à vérifier, comparé à la référence (erreurs attrapées, fausses alertes) dans `test-ocr/resultats-catalogues.md` |
| lister les éditions de chaque livre d'étagère (DEC-39) | `node scripts/test-editions.mjs [bilan] [modèle]` : pour chaque livre lu, les éditions que montrerait « Compléter la fiche », dans l'ordre de l'écran, avec éditeur, collection, année, pages, ISBN et image, dans `test-ocr/resultats-editions.md`, avec une colonne « la mienne ? » à remplir |
| trouver une couverture aux livres d'étagère confirmés | `node scripts/test-couvertures-etagere.mjs [bilan] [modèle]` (par défaut le bilan des photos tournées, Sonnet) : chaque livre est vérifié à la BnF, puis sa couverture cherchée avec les garde-fous décrits plus haut ; titre de la notice, image et source dans `test-ocr/resultats-couvertures-etagere.md`, avec une colonne « juste ? » à remplir |
| chercher ces résultats dans Open Library (H2) | `node scripts/completer-openlibrary.mjs test-ocr/resultats-<modèle>.md` : propositions dans `test-ocr/openlibrary-<fichier>.json`, à charger dans la page de notation ; lent (plusieurs secondes par livre) |
| noter ces résultats et calculer les KPI | `scripts/noter-test.html`, à ouvrir dans le navigateur : charger le fichier de résultats et les photos, noter chaque ligne, télécharger le bilan |
