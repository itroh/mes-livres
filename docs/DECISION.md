# Journal des décisions

Les plus récentes d'abord. Chaque entrée porte un numéro DEC-xx, une date et un titre, puis quatre lignes : ce qui est décidé, la raison, les fichiers et écrans touchés, et d'où vient la décision.

Une entrée publiée ne change plus. Pour revenir sur un choix, on écrit une nouvelle entrée qui le dit, et l'ancienne reçoit la mention « remplacée par DEC-xx ». Quand plus rien d'une entrée ne tient, elle descend dans « Archivées », en bas du fichier.

---

### DEC-47 · 2026-12-29 · Bibliothèque vide : l'ajout s'ouvre seul, sur l'étagère

- **Décision :** quand la bibliothèque est vide à l'ouverture de l'appli, « Ajouter des livres » s'ouvre de lui-même, sur le segment « Une étagère ». Sous le viseur, en gras : « Votre bibliothèque est vide. Commencez par une étagère : les livres seront reconnus sur la photo. », puis la consigne habituelle ; « Un livre » reste à un geste, sans la phrase. L'ouverture seule n'a lieu qu'une fois, au chargement de la liste : fermée par la croix, l'appli reste sur la liste vide, qui n'a plus qu'une phrase (« Photographiez une étagère, ou ajoutez un livre. ») et le bouton « Ajouter des livres », qui rouvre l'étagère. Une fois des livres ajoutés, le bouton du bas ouvre l'ajout sur « Un livre », comme avant. Le lien « Mon livre n'a pas de code-barres », prévu par `DESIGN.md` et essayé avant, est abandonné.
- **Pourquoi :** la promesse porte surtout sur l'étagère ; l'écran vide menait au scan d'un seul livre, et le lien proposé n'ajoutait qu'un autre chemin vers un livre seul. Hortense a choisi l'ouverture seule et l'étagère par défaut, sur captures des vrais écrans.
- **Conséquences :** `src/Bibliotheque.svelte` (`ouvrirAjout`, l'écran vide), `src/Ajout.svelte` et `src/Etagere.svelte` (`vide`), `PARCOURS.md` (②, ⑦), `PRODUCT.md` (US-07), `DESIGN.md` (écran vide).
- **Source :** choix d'Hortense dans Claude Code, 2026-12-29.

---

### DEC-46 · 2026-12-29 · Les e-mails partent par Brevo

- **Décision :** les e-mails de l'appli (mot de passe oublié, puis l'inscription) partent par le SMTP de Brevo, branché dans Supabase, à la place de l'envoi par défaut de Supabase. Resend, nommé dans le backlog sans raison écrite, est écarté.
- **Pourquoi :** Hortense préfère par défaut les outils français ou européens ; Brevo est une entreprise française, hébergée dans l'UE, et les adresses des inscrits passeront par lui. Il peut aussi envoyer depuis une adresse vérifiée sans domaine, au prix d'un risque d'indésirables ; le choix de l'adresse d'envoi (domaine à soi ou non) reste à trancher.
- **Conséquences :** `BACKLOG.md` (Next). Au moment de la mise en place : réglages hors du dépôt (compte Brevo, Supabase > Authentication > SMTP Settings), les modèles d'e-mails en français, `AGENTS.md` (stack, données personnelles), DEC-24 (l'e-mail n'est plus le modèle anglais).
- **Source :** choix d'Hortense dans Claude Code, 2026-12-29.

---

### DEC-45 · 2026-12-23 · Les doublons et les livres sans ISBN : un champ « Afficher » dans la feuille des filtres

- **Décision :** la feuille « Trier et filtrer » gagne, sous le lieu, un champ « Afficher » en trois segments : « Tous », « En double », « Sans ISBN », un seul à la fois. « En double » garde les livres qui ont un autre exemplaire dans la bibliothèque (RM-01, comptés sur toute la bibliothèque, même quand un autre filtre en cache un) ; les exemplaires d'un même livre se suivent, à la place du premier dans le tri choisi, sous « N titres en double ». « Sans ISBN » garde les livres sans ISBN (couverture, saisie à la main, étagère). Chacun devient une pastille, comme les autres filtres. Aucune marque sur la ligne du livre.
- **Pourquoi :** un doublon n'était signalé qu'à l'ajout ; ceux déjà dans la liste ne se voyaient pas. Les livres sans ISBN sont ceux qu'on voudra compléter (DEC-39). Les segments reprennent un composant de la feuille ; deux cases combinables (variante B) auraient ajouté une forme pour un besoin rare. Une marque « En double » sur chaque ligne chargerait la liste en permanence pour un usage ponctuel.
- **Conséquences :** `src/lib/liste.ts` (`filtrer`, `regrouper`, `cle`) et son test, `src/Bibliotheque.svelte`, `DESIGN.md`, `PRODUCT.md` (US-10), `PARCOURS.md` (②), `BACKLOG.md`. Maquette : `maquettes/doublons-sans-isbn.html`.
- **Source :** demande d'Hortense dans Claude Code, 2026-12-23 ; variante A retenue sur maquette, sans la marque sur la ligne.

---

### DEC-44 · 2026-12-22 · Le dépôt sous licence MIT

- **Décision :** le code et la doc du dépôt passent sous licence MIT, au nom d'`itroh`, à la place de « tous droits réservés ». Le skill `.claude/skills/hallmark/` garde sa propre licence MIT. Les données et les couvertures des livres ne sont pas concernées : elles restent à leurs sources (BnF, Inventaire, Open Library) et à leurs éditeurs. (DEC-42 et DEC-43 sont des numéros déjà pris par des commits annulés.)
- **Pourquoi :** le dépôt est public (DEC-41) et sert de portfolio ; la MIT est courte, très répandue, et laisse reprendre le code en gardant la mention de l'auteur.
- **Conséquences :** `LICENSE`, `README.md`.
- **Source :** demande d'Hortense dans Claude Code, 2026-12-22 ; la MIT, recommandée, retenue faute d'autre choix.

---

### DEC-41 · 2026-12-21 · Le brief de V1 retiré de l'historique git

- **Décision :** `mes-livres-brief.md` est retiré de tout l'historique git (réécrit par `git filter-branch`), et le commit qui l'ajoutait disparaît. Le contenu des fichiers ne change pas. Remplace, dans DEC-05, « il reste dans l'historique git ».
- **Pourquoi :** avant de rendre le dépôt public, Hortense ne veut pas que le portrait du brief soit lisible. Ce qui servait au projet est déjà repris dans la doc (DEC-05).
- **Conséquences :** les identifiants de tous les commits changent. GitHub gardait l'ancien commit après le push forcé : le dépôt public est un nouveau dépôt, `itroh/mes-livres`, poussé avec l'historique réécrit ; l'ancien, renommé `itroh/mes-livres-prive`, reste privé. L'identifiant de l'ancien commit est retiré de DEC-05, pour ne pas y mener.
- **Source :** relecture de la doc avant publication, demande d'Hortense dans Claude Code, 2026-12-21.

---

### DEC-40 · 2026-12-20 · La photo d'étagère part à l'endroit, sans quart de tour

- **Décision :** le téléphone envoie la photo d'étagère à Claude Sonnet telle qu'elle a été prise, sans la tourner d'un quart de tour ; les cadres rendus sont donc déjà dans la photo affichée. Remplace la photo tournée de DEC-27.
- **Pourquoi :** sur une étagère d'une quarantaine de BD debout, photographiée téléphone à la verticale, la photo tournée donne 8, 3 puis 50 livres selon l'essai ; à l'endroit, 43, 40 et 42. La consigne décrit la scène à l'endroit (étagères coupées en haut ou en bas, livres debout ou couchés, de gauche à droite) : tournée, l'étagère ressemble à une pile de livres couchés. Les 5 étagères notées de DEC-26 étaient toutes prises téléphone à l'horizontale ; sur elles, la rotation n'apportait presque rien (138 livres justes sur 145 tournée, 136 à l'endroit, Sonnet).
- **Conséquences :** `src/lib/etageres.ts` (plus de rotation ni de cadres à redresser), `src/lib/etagere.ts` (`redresserCadre` retiré), `functions/api/etagere.ts`, `EXPLORATION.md`.
- **Source :** ajout d'une étagère de BD par Hortense (10 livres reconnus sur 20 à 30 lisibles), tests dans Claude Code, 2026-12-20.

---

### DEC-39 · 2026-12-20 · « Compléter la fiche » : les éditions du catalogue, puis le scan ou l'ISBN tapé

- **Décision :** sur la fiche d'un livre à qui il manque quelque chose (ISBN, année, éditeur ou couverture), un bouton « Compléter la fiche », sous les détails, dit ce qui manque (« Il manque l'année de l'édition et l'ISBN. »). Il ouvre l'écran « Compléter la fiche », qui cherche le livre au catalogue de la BnF avec ce que la fiche a déjà (titre, auteur, éditeur), sans rien faire taper. L'écran liste les éditions trouvées, celle de l'éditeur de la fiche en premier : couverture, éditeur et collection, année, nombre de pages, ISBN ; on touche la sienne (variante A de la maquette). Dessous, « Votre édition n'est pas là ? » : « Scanner » (le code-barres) ou « Taper l'ISBN » (un ISBN imprimé sans code-barres). Le choix, ou l'ISBN, ouvre une feuille « La fiche gagne » : les champs vides sont remplis par le catalogue ; un champ déjà rempli (titre, auteur, éditeur, couverture) est gardé, et l'écart est dit (« Gardé : Folio (au catalogue : Gallimard) »). Rien n'est enregistré sans « Compléter la fiche » (RM-04). Aucune édition trouvée : on le dit, et seuls le scan et l'ISBN tapé restent.
- **Pourquoi :** un livre ajouté par une étagère, sa couverture ou à la main n'a ni ISBN ni année ; Hortense veut compléter ses fiches à partir du catalogue, et pouvoir donner l'ISBN quand il n'est imprimé qu'en texte. La liste oblige à désigner son édition, qu'on reconnaît à la couverture, à l'année et au nombre de pages ; une seule édition proposée (variante B) se serait acceptée sans regarder, avec une année et un ISBN faux, et se ferait au hasard pour une fiche sans éditeur. Ne jamais écraser : ce qui est sur la fiche vient du livre qu'on a en main.
- **Conséquences :** `maquettes/fiche-completer.html`, `PARCOURS.md` (⑥), `DESIGN.md`, `BACKLOG.md` ; à coder : la recherche des éditions (fonction serveur, les règles de `src/lib/etagere.ts`), `src/FicheLivre.svelte` et un écran de complément, le scan (`src/Scanner.svelte`) et la cascade de l'ISBN (`/api/isbn`), la source de chaque champ gagné (RM-08).
- **Source :** maquette dans Claude Code, choix d'Hortense, 2026-12-20.
- **Mise en œuvre, côté serveur (2026-12-20) :** `/api/editions` (`editions`, `src/lib/etagere.ts`) : une requête avec l'éditeur de la fiche d'abord, puis celles de la vérification d'étagère ; les notices gardées selon les règles de la couverture d'étagère ; une ligne par ISBN ; 8 éditions au plus, avec leur couverture, 48 requêtes au plus par appel. Testé sur les 5 étagères : 133 livres sur 138 ont au moins une édition, l'édition de l'éditeur lu vient en premier pour 71 sur 82 (`docs/EXPLORATION.md`).
- **Mise en œuvre, côté écran (2026-12-20) :** `src/Completer.svelte`, ouvert par le bouton de la fiche ; la règle « remplir le vide, garder le reste, dire l'écart » est dans `src/lib/completer.ts`. Les champs gagnés gardent leur source (RM-08) : `bnf` pour l'auteur, l'éditeur et l'année d'une édition, la source de son image pour la couverture, celles de la cascade pour un ISBN scanné ou tapé. L'ISBN n'a pas de source (RM-08 ne le mesure pas). Un ISBN introuvable au catalogue peut être ajouté seul. L'éditeur d'une édition est montré sans l'imprimeur (« Gallimard, Impr. Maury »). L'écart n'est pas dit pour le titre ni pour la couverture : ceux du livre restent.
- **Retours d'Hortense sur l'écran (2026-12-20) :** le bouton, d'abord sous les détails, monte en haut de la fiche, près des autres actions, dans une note (le style des informations à ne pas manquer, variante D de `maquettes/fiche-completer-2.html`) qui dit ce qui manque. Le scan et la saisie de l'ISBN sont proposés ensemble, sur un même écran (« Scanner ou saisir l'ISBN »), comme à l'ajout. On dit « saisir » l'ISBN, plus « taper » : « Ou saisissez l'ISBN » aussi à l'ajout, et dans les messages du scanner. « Chercher le livre » prend la loupe, aux deux endroits.
- **Plus rapide (2026-12-20) :** Hortense trouvait l'écran lent (plusieurs secondes). Le catalogue répond en moins d'une seconde ; c'étaient les images, surtout celles d'Open Library (2 à 4 s). La liste s'affiche dès la réponse du catalogue, ses requêtes envoyées ensemble ; les images viennent après, par `/api/images` (`imagesEditions`), avec une place grise tant qu'on les cherche. Sur les 5 étagères, la liste arrive en 0,4 s (médiane, 1,3 s au 90e centile) au lieu de 2,0 s, avec les mêmes éditions.
- **Un titre de série (2026-12-20) :** « Le Cycle des robots 2 » ne trouve rien : la BnF range ce tome sous son titre, *Les Cavernes d'acier*, sans le nom de la série, et on ne devine pas l'un à partir de l'autre. Quand aucune édition n'est trouvée et que le titre finit par un numéro de tome (`titreDeSerie`, `src/lib/completer.ts`, 30 au plus), l'écran le dit : « Ce titre semble être celui d'une série… Essayez avec le titre du livre (« Modifier »), ou scannez ou saisissez son ISBN. » Choix d'Hortense parmi trois pistes ; une recherche avec un autre titre sur l'écran reste possible, après maquette. À l'ajout par photo d'étagère, une notice d'ensemble (« Le cycle des robots », J'ai lu, 2001-, l'année ouverte) ne confirme plus un tome lu avec son numéro : elle lui aurait donné l'année et l'éditeur de la série (`verifierLivre`, `src/lib/etagere.ts`). Sur les 5 étagères, toujours 133 livres confirmés sur 138.
- **Une série et un numéro (2026-12-20) :** « Gaston 7 » (Franquin) ne trouvait rien : la requête sans le numéro (« Gaston ») ramène 226 notices, et les 20 lues n'ont pas le tome 7. La BnF range la série et le numéro du tome en 461, et sa recherche par titre les trouve : `editions` envoie aussi « Gaston 7 » avec l'auteur quand un numéro est lu. On y trouve 8 éditions, dont des albums différents (« Un gaffeur sachant gaffer », « Rafales de gaffes »…) : la numérotation de Gaston a changé d'une édition à l'autre, et c'est la couverture qui désigne la sienne. À l'étagère, « Gaston 7 » reste une série sans titre (à scanner) : le confirmer serait deviner l'album.
- **Le créateur d'une série, un mot mal lu (2026-12-20) :** « Les Schtroumpfs et la tempête blanche » (Peyo) était trouvé puis écarté : ses auteurs sont Jost, Culliford et Díaz Vizoso, Peyo n'y est que le créateur de la série (rôle 100, « auteur de l'œuvre adaptée »). Ce rôle compte maintenant pour reconnaître le livre, à l'étagère et pour compléter la fiche, sans devenir l'auteur affiché. Revers : l'adaptation en BD d'un roman (« Entrez dans la danse », Delcourt) entre dans la liste de ses éditions ; on la reconnaît à son éditeur et à ses pages. « Yakari et la tuileuse des mers » et « … l'équipe des pousssins » ne trouvaient rien : la BnF veut tous les mots du titre. Quand rien n'est trouvé, on cherche à nouveau sans un des mots longs du titre (2 requêtes à l'étagère, pour rester sous les 50 de Cloudflare ; 4 pour compléter la fiche), et deux mots presque identiques comptent pour égaux (`voisins`, `src/lib/etagere.ts` : 5 lettres au moins, une erreur par tranche de 4 lettres). Un livre trouvé ainsi doit avoir presque le même titre : sans cela, « Ratapoil Maillot jaune », absent du catalogue, confirmait « Maillot jaune » d'un autre auteur. Sur les 5 étagères : 134 livres confirmés au lieu de 133 (les Schtroumpfs), aucun autre changement. Le titre de la fiche n'est pas corrigé par « Compléter la fiche » : il se change avec « Modifier ».

---

### DEC-38 · 2026-12-20 · La couverture des livres d'étagère, en vignette dans la liste à valider

- **Décision :** dans la liste à valider de l'étagère, chaque livre « Reconnu » montre sa couverture en vignette de 36 × 54 px, entre son numéro et son titre, comme la ligne de la bibliothèque en plus petit (variante A de la maquette). Sans couverture trouvée : le cadre en pointillé avec le livre barré, celui de la bibliothèque. Pendant que les images arrivent, un fond `--color-paper-3` à leur place, pour que la liste ne bouge pas. Les livres « à vérifier » et les illisibles n'ont pas de vignette : ils ne sont pas confirmés au catalogue. Une couverture d'une autre édition du même livre n'est pas signalée (comme DEC-13). La couverture est cherchée selon le test de `docs/EXPLORATION.md` ; à défaut, l'utilisateur tape l'ISBN ou photographie la couverture. Google Books reste écarté (DEC-06).
- **Pourquoi :** un livre ajouté par la photo d'une étagère n'avait pas de couverture ; la liste de la bibliothèque affichait « pas de couverture » pour chacun. Sur les 5 étagères d'Hortense, 88 % des livres confirmés ont une image, et 83 % des images vérifiées à l'œil sont justes, aucune fausse. La vignette à gauche reprend une ligne qu'on connaît et permet de parcourir toutes les couvertures d'un coup d'œil ; le numéro posé sur la vignette (B) chargeait la liste de pastilles noires, la couverture dans la bande de photo (C) obligeait à toucher chaque ligne.
- **Conséquences :** `maquettes/etagere-couvertures.html`, `DESIGN.md` (ligne à cocher) ; à coder : `src/Etagere.svelte`, `src/lib/etagere.ts`, `functions/api/verifier.ts`, la source de la couverture (RM-08).
- **Source :** test et maquette dans Claude Code, choix d'Hortense, 2026-12-20.
- **Mise en œuvre, côté serveur (2026-12-20) :** la priorité est d'identifier les livres par leur tranche ; la couverture peut attendre (choix d'Hortense). La liste s'affiche dès la vérification (`/api/verifier`, 8 livres par appel), puis le téléphone demande les couvertures des livres confirmés en fond (`/api/couvertures`, 3 livres par appel, 16 requêtes au plus par livre : Cloudflare en permet 50 par appel). La chercher dans la même passe allongeait l'attente de la liste (le livre le plus lent : 11 s au lieu de 8). La vérification prend le filtre des textes imprimés, sans perte de livres confirmés (`docs/EXPLORATION.md`).
- **Mise en œuvre, côté écran (2026-12-20) :** les livres ajoutés gardent leur couverture avec sa source (RM-08 : `bnf`, `openlibrary` ou `inventaire`). « Ajouter N livres » n'attend pas les couvertures : un livre ajouté avant l'arrivée de la sienne entre sans couverture.

---

### DEC-32 · 2026-12-19 · PostHog suit les parcours, sans cookie ni contenu

- **Décision :** l'appli envoie des événements à PostHog, hébergé en Europe (eu.posthog.com). La personne est identifiée par son id Supabase, jamais par son e-mail ; pas de cookie (`persistence: 'memory'`), l'IP masquée, pas de replay de sessions. Aucune propriété ne porte de contenu : ni titre, ni ISBN, ni texte de recherche, ni nom lié à un prêt. PostHog ne reprend pas ce que la base mesure déjà (sources RM-08, temps d'ajout DEC-25) : il suit les parcours, les abandons et les erreurs. Les événements :
  - Compte : `connexion`, `mot_de_passe_oublie`.
  - Ajout d'un livre : `ajout_ouvert` (`mode` : scan, isbn, couverture, manuel), `camera_refusee` (`ecran`), `isbn_lu` (`via` : scan, saisie ; `duree_ms`), `fiche_affichee` (`resultat` : trouvee, introuvable, erreur ; `depuis_cache`), `couverture_lue` (`resultat`), `doublon_signale` (`suite` : ajoute, annule), `livre_ajoute` (`mode`, `premier`, `lieu_note`, `pret_note`), `ajout_abandonne` (`etape`, `duree_ms`).
  - La liste : `recherche_faite` (`nb_resultats`), `filtres_appliques` (`filtres`), `tri_change` (`tri`), `fiche_ouverte`, `livre_modifie` (`champs` : les noms des champs), `livre_supprime`.
  - L'étagère : `etagere_photo_prise` (`via` : camera, fichier), `etagere_lue` (`resultat`, `nb_livres`, `duree_ms`), `etagere_validee` (`nb_proposes`, `nb_ajoutes`, `nb_a_scanner`), `etagere_abandonnee` (`etape`).
  - Partout : `erreur_affichee` (`type` : la clé de `src/lib/erreurs.ts`).
  - Les vues suivies : l'activation (le premier `livre_ajoute`, `premier` vrai), l'entonnoir d'ajout ISBN (`ajout_ouvert` → `isbn_lu` → `fiche_affichee` → `livre_ajoute`, par mode), l'entonnoir de l'étagère (photo → lecture → validation) et la rétention (`livre_ajoute` d'une semaine sur l'autre).
- **Pourquoi :** GoatCounter, envisagé, ne compte que des pages vues, et l'appli n'a presque qu'un écran. PostHog suit des événements, des entonnoirs et la rétention, et son offre gratuite suffit. Il mesure l'activation, comptée jusqu'ici à la main, et les scans abandonnés, que la base ne voit pas (limite de DEC-25). Sans cookie, pas de bandeau de consentement. Pas de `compte_cree` : l'inscription est fermée (DEC-30). Pas de replay : il montrerait les noms des personnes liées aux prêts.
- **Conséquences :** `PRODUCT.md` (activation), `BACKLOG.md` (à mettre en place). Au moment du code : `.env` et variables GitHub (clé PostHog), `src/` (les appels), `AGENTS.md` (stack et données personnelles).
- **Source :** choix d'Hortense dans Claude Code, 2026-12-19.

---

### DEC-37 · 2026-12-19 · Un titre principal par écran, et le titre de l'onglet qui suit

- **Décision :** chaque écran a un `h1` : « Ma bibliothèque », le titre du livre sur sa fiche, « Modifier le livre », « Ajouter un livre », « Ajouter des livres » (l'étagère, dont les sections passent en `h2`). Le titre de l'onglet suit l'écran : « Ma bibliothèque · Mes livres », « Le Parfum · Mes livres », « Se connecter · Mes livres »… Le rendu ne change pas : les styles des titres étaient déjà fixés.
- **Pourquoi :** les lecteurs d'écran naviguent par titres et annoncent le titre de la page ; la fiche, l'ajout et l'étagère n'avaient qu'un `h2`, et l'onglet disait toujours « Mes livres » (revue, WCAG 2.4.2 et 1.3.1). Vérifié dans Chrome, écran par écran, retour du téléphone compris.
- **Conséquences :** `src/Bibliotheque.svelte`, `src/FicheLivre.svelte`, `src/Ajout.svelte`, `src/Etagere.svelte`, `src/Connexion.svelte`, `DESIGN.md` (accessibilité), `BACKLOG.md`.
- **Source :** revue du code, demande d'Hortense dans Claude Code, 2026-12-19.

---

### DEC-36 · 2026-12-19 · Des vignettes légères dans la liste

- **Décision :** la liste affiche les couvertures en petite taille quand la source sait la réduire : la taille moyenne d'Open Library (`-M.jpg` au lieu de `-L.jpg`) et le 200 × 300 d'Inventaire (`/img/entities/200x300/…`). L'adresse gardée dans la base ne change pas : la fiche montre toujours l'image entière. La BnF (déjà petite) et la couverture détourée restent telles quelles. Le tri réutilise un seul comparateur (`Intl.Collator`).
- **Pourquoi :** une vignette fait 48 × 72 px, 144 × 216 sur un écran de téléphone. Mesuré : Open Library passe de 56 à 20 Ko (−64 %), Inventaire de 36 à 16 Ko (−55 %), toujours nettes ; une liste de quelques centaines de livres télécharge plusieurs Mo de moins. Charger l'ajout et la fiche à la demande est écarté : 20 à 30 Ko au premier chargement seulement, les fichiers étant ensuite gardés un an (`public/_headers`).
- **Conséquences :** `src/lib/photo.ts` (`vignette`) et son test, `src/Bibliotheque.svelte`, `src/lib/liste.ts`, `BACKLOG.md` (la vignette de la photo détourée, en Later).
- **Source :** revue du code, demande d'Hortense dans Claude Code, 2026-12-19.

---

### DEC-35 · 2026-12-19 · Une politique de sécurité du contenu, et des tailles maximales dans la base

- **Décision :** `public/_headers` envoie une politique de sécurité du contenu (CSP) sur tout le site. Le navigateur n'accepte que nos fichiers, Supabase (requêtes et couvertures détourées), les images de la BnF, d'Inventaire et d'Open Library (qui renvoie vers `archive.org`), les aperçus `blob:`, la compilation du module du scanner (`'wasm-unsafe-eval'`) et les attributs `style` de Svelte ; aucun script en ligne, aucune page ne peut afficher l'appli dans un cadre (`frame-ancestors 'none'`). S'y ajoutent `X-Content-Type-Options`, `Referrer-Policy` et `Permissions-Policy` (caméra pour le site seul). La table `livres` reçoit une contrainte de tailles (`livres_tailles`) : 1 000 caractères pour le titre, l'auteur et l'éditeur, 200 pour le lieu et le nom du prêt, 2 000 pour l'adresse de la couverture ; les champs de saisie ont les mêmes limites. Pas de plafond sur `/api/verifier`.
- **Pourquoi :** la session Supabase est gardée dans le navigateur : sans CSP, une faille ou une dépendance compromise pourrait l'envoyer ailleurs, et l'appli pouvait être affichée dans une autre page. Vérifié dans Chrome sur le site servi par `wrangler pages dev` : couvertures de la BnF, d'Inventaire et d'Open Library chargées, scanner et module WebAssembly en marche, aucun blocage ; une image, une requête et un script d'ailleurs bloqués. Les tailles empêchent de remplir la base gratuite par l'API. L'inscription étant fermée (DEC-30), un plafond sur la vérification au catalogue ne protégerait que de soi-même.
- **Conséquences :** `public/_headers`, `supabase/schema.sql` (la contrainte, à ajouter dans Supabase), `src/Ajout.svelte`, `src/FicheLivre.svelte`, `src/LieuPret.svelte`, `src/Etagere.svelte`, `AGENTS.md`, `BACKLOG.md` (PostHog devra entrer dans la CSP). Toute nouvelle source d'images ou nouveau service passe d'abord par `public/_headers`.
- **Source :** revue du code, choix d'Hortense dans Claude Code, 2026-12-19.

---

### DEC-34 · 2026-12-19 · Le titre du doublon tient sur une ligne

- **Décision :** le titre de l'avertissement de doublon devient « Déjà dans votre bibliothèque », et pour une autre édition « Édition 2012 déjà présente ». La suite ne change pas (« Vous pouvez l'ajouter quand même. », « Vous pouvez ajouter celle de 2019. »). Remplace, dans DEC-33, les deux titres.
- **Pourquoi :** Hortense veut un titre sur une ligne. Sur un téléphone de 390 px, l'avertissement laisse 247 px au titre en gras : « Déjà présent dans votre bibliothèque » en demandait 301, « Vous avez déjà ce livre dans une autre édition (2012). » bien plus. Mesuré dans Chrome avec la police de l'appli.
- **Conséquences :** `src/lib/ajout.ts` (`messageDoublon`) et son test, `PARCOURS.md` (④).
- **Source :** choix d'Hortense dans Claude Code, 2026-12-19.

---

### DEC-33 · 2026-12-19 · Le doublon en ambre, en haut de l'écran, et « Annuler » sous l'ajout

- **Décision :** le doublon (RM-01) s'affiche en haut de la confirmation, sous la couverture, dans un avertissement : la forme de l'erreur d'écran (pictogramme, première phrase en gras, suite en texte courant), en ambre, une nouvelle couleur (`--color-attention`, `-soft`, `-ink`). Les textes deviennent « Ce livre est déjà dans votre bibliothèque. » / « Vous pouvez l'ajouter quand même. », et pour une autre édition « Vous avez déjà ce livre dans une autre édition (2012). » / « Vous pouvez ajouter celle de 2019. ». Sous le bouton d'ajout, « Annuler » en lien, à chaque ajout ; les deux boutons restent l'un sous l'autre. L'erreur d'écran perd ses coins arrondis, comme la note et l'avertissement.
- **Pourquoi :** la note du doublon était tout en bas du formulaire, sous le lieu et le prêt, hors de l'écran : on ne voyait que « Ajouter quand même », sans savoir pourquoi. En gris et noir, elle se lisait comme une description. L'ambre dit « attention » sans être une erreur (rouge), et ne se confond ni avec la pastille du prêt (bleu-vert) ni avec l'aplat (bleu). Hortense a comparé trois places (en haut, au-dessus du bouton, une pastille) et trois teintes (bleu-vert, ambre, bleu) sur captures. Les boutons empilés : pleine largeur sous le pouce, des libellés longs, l'action d'abord dans l'ordre de lecture, comme les feuilles de confirmation.
- **Conséquences :** `src/app.css` (jetons, `.attention`, `.seg-mode` devenu commun), `src/Ajout.svelte`, `src/lib/ajout.ts` (`messageDoublon` rend deux phrases), `src/Alerte.svelte`, `DESIGN.md`, `PARCOURS.md` (④). Avec la revue : l'échelle de 4 px tenue (14 et 18 px), et la feuille de suppression ne parle de couverture que si le livre en a une.
- **Source :** choix d'Hortense dans Claude Code, sur captures, 2026-12-19.

---

### DEC-31 · 2026-12-18 · Le retour du téléphone ramène à la liste

- **Décision :** ouvrir la fiche d'un livre ou l'ajout écrit une entrée dans l'historique du navigateur. Le retour du téléphone (geste ou bouton) ferme alors cet écran et ramène à la liste, à la même position ; la liste est relue, sans clignoter. Fermer l'écran par l'appli retire son entrée : un retour depuis la liste quitte l'appli. Les étapes à l'intérieur de l'ajout et de l'étagère n'ont pas d'entrée : le retour ferme tout l'écran, et une liste d'étagère non validée est perdue sans confirmation.
- **Pourquoi :** sur Android, le retour par geste depuis une fiche quittait l'appli, qui restait sur un écran noir jusqu'à ce qu'on la tue. L'appli n'avait qu'une entrée d'historique : il n'y avait pas d'écran précédent où revenir. Vérifié dans Chrome (retour depuis une fiche, puis fermeture par l'appli et retour).
- **Conséquences :** `src/Bibliotheque.svelte`, `PARCOURS.md`. L'écran noir à la sortie de l'appli, depuis la liste, dépend du navigateur qui l'a installée (un bogue connu de Firefox donne ce symptôme).
- **Source :** retour d'Hortense sur son téléphone Android, 2026-12-18.

---

### DEC-30 · 2026-12-18 · Revue complète : l'IA plafonnée, l'inscription fermée, l'étagère protégée

- **Décision :** après une revue du code entier (sécurité, bugs, rapidité, design), Hortense a tranché quatre points. (1) L'inscription est fermée dans Supabase (Auth > « Allow new users to sign up ») : seuls les comptes existants se connectent, et l'écran de connexion n'a plus de lien « Créer un compte ». (2) Chaque personne a un plafond d'appels à l'IA sur 24 heures glissantes, compté dans `tokens_ia` : 20 photos d'étagère et 100 couvertures ; au-delà, le serveur répond 429 et l'appli dit « Vous avez atteint la limite de lectures par l'IA pour aujourd'hui. Réessayez demain. ». Une limite de débit d'Anthropic répond désormais 503. Un plafond de dépense mensuel est fixé dans la console Anthropic. (3) Sur l'étagère, la croix de la liste demande « Reprendre la photo ? » avant d'effacer la lecture ; la section « Prêts à ajouter » devient « Reconnus », pour ne pas se confondre avec le prêt d'un livre. (4) La liste doit rester lisible hors ligne (service worker), à concevoir dans une prochaine étape.
- **Pourquoi :** avec l'inscription ouverte et sans quota, un compte jetable pouvait appeler Claude Sonnet en boucle et faire monter la facture. Une lecture d'étagère coûte environ 20 s et des tokens : une croix ne doit pas l'effacer d'un geste. Les plafonds sont des valeurs de départ, larges pour un usage normal.
- **Conséquences :** `src/lib/session-serveur.ts` (`PLAFONDS`, `plafondAtteint`), `functions/api/etagere.ts`, `functions/api/couverture.ts`, `src/lib/etageres.ts`, `src/lib/couvertures.ts`, `src/Etagere.svelte`, `PARCOURS.md` (⑦), `AGENTS.md`, `BACKLOG.md` (hors ligne). Réglages hors du dépôt : Supabase (inscription) et console Anthropic (plafond de dépense).
- **Source :** choix d'Hortense dans Claude Code, après la revue, 2026-12-18.

---

### DEC-29 · 2026-12-18 · L'appli reste en portrait

- **Décision :** l'appli installée sur le téléphone reste en portrait : le manifeste déclare `"orientation": "portrait"`.
- **Pourquoi :** les écrans sont dessinés pour une colonne de téléphone tenu droit ; en paysage, le viseur, la photo d'étagère et le bouton du bas laissent trop peu de place. Le navigateur n'autorise ce blocage que pour l'appli installée : dans un onglet, c'est le téléphone qui décide.
- **Conséquences :** `public/manifest.webmanifest`, `DESIGN.md` (mise en page).
- **Source :** demande d'Hortense dans Claude Code, 2026-12-18.

---

### DEC-28 · 2026-12-18 · Les tokens de chaque appel à l'IA enregistrés, par personne

- **Décision :** chaque appel à l'IA (`/api/etagere`, `/api/couverture`) écrit une ligne dans la table `tokens_ia` : la personne, l'appel, le modèle, les tokens d'entrée et de sortie, la date. La ligne est écrite dès que l'IA a répondu, même si sa réponse est inutilisable : ces tokens sont facturés aussi. La table est fermée au navigateur, comme `fiches_isbn`. La requête de `supabase/mesures.sql` fait la somme par jour, par personne et par appel ; le coût en dollars se calcule avec le tarif du moment, qui n'est pas écrit dans la base.
- **Pourquoi :** Hortense voulait savoir combien avait coûté son dernier import en masse, et rien ne le gardait : on ne connaissait que l'estimation des tests (environ 0,03 $ par étagère, DEC-27).
- **Conséquences :** `src/lib/session-serveur.ts` (`verifierPersonne`, `noterTokens`), `functions/api/etagere.ts`, `functions/api/couverture.ts`, `supabase/schema.sql`, `supabase/mesures.sql`, `AGENTS.md`.
- **Source :** demande d'Hortense dans Claude Code, 2026-12-18.

---

### DEC-27 · 2026-12-18 · L'ajout par la photo d'une étagère : Sonnet, la photo tournée, la BnF qui confirme, une liste à valider (la photo tournée : remplacée par DEC-40)

- **Décision :** « Ajouter un livre » propose deux segments, « Un livre » et « Une étagère ». Pour une étagère : le lieu, demandé une fois pour toute la photo (facultatif), puis « Prendre la photo ». Le téléphone tourne la photo d'un quart de tour et l'envoie à Claude Sonnet 5.5 (`/api/etagere`), qui rend chaque livre avec le cadre de sa tranche ; chaque livre lisible est ensuite cherché par titre et auteur dans le catalogue de la BnF (`/api/verifier`, 8 livres par appel). L'écran de validation garde la photo en haut, qui cadre le livre touché dans la liste ; dessous, « À vérifier » d'abord, décochés (introuvable au catalogue, autre auteur au catalogue, série sans tome lisible, doublon), puis « Prêts à ajouter », cochés, dans l'ordre de l'étagère, puis les illisibles, sans case. « Ajouter N livres » les enregistre d'un coup ; les illisibles sont ensuite montrés à leur place sur la photo, avec « Scanner ce livre », qui ouvre l'ajout d'un livre avec le lieu déjà rempli. Les livres gardent le titre, l'auteur et l'éditeur lus sur la tranche, avec la source `ia` : le catalogue confirme, il ne remplace pas (une notice peut être une autre édition). Ni ISBN ni année : ils restent vides.
- **Pourquoi :** c'est la combinaison qui se trompe le moins sur les 5 étagères notées (DEC-26) ; la vérification signale ce que l'IA aurait mal lu sans rien faire entrer de faux (RM-04). Sonnet coûte environ 0,03 $ par étagère, dix fois Haiku, mais Haiku ajoute des livres qui n'existent pas. La photo n'est rangée nulle part : elle part à Anthropic, reste dans la mémoire du téléphone le temps de la validation, puis disparaît (RM-05). Maquettes : `maquettes/etagere.html`, variante retenue par Hortense (la photo de B, la liste de A, à vérifier d'abord).
- **Conséquences :** `src/Etagere.svelte`, `src/Ajout.svelte` (les segments, le lieu prérempli), `src/lib/etagere.ts` (consigne, nettoyage, vérification au catalogue, partagés avec les scripts de test), `src/lib/etageres.ts`, `functions/api/etagere.ts`, `functions/api/verifier.ts` ; `PRODUCT.md` (US-12, RM-05), `PARCOURS.md` (⑦), `DESIGN.md`, `EXPLORATION.md`, `AGENTS.md`.
- **Source :** maquettes validées par Hortense dans Claude Code, 2026-12-18.

---

### DEC-26 · 2026-12-18 · Photo d'étagère par l'API : les livres couchés comptent, les cadres sont à peu près justes

- **Décision :** la consigne de référence (DEC-03) gagne une règle : les livres couchés à plat sur l'étagère, en pile ou posés sur les autres, sont des livres de l'étagère principale. Le test par l'API (`scripts/test-etagere.mjs`) demande en plus le cadre de chaque tranche en pixels, et une réponse en JSON.
- **Pourquoi :** sur 5 étagères d'Hortense, Haiku 5.5 et Sonnet 5.5 rendent des titres et des auteurs globalement justes, et des cadres à peu près bien placés, de quoi numéroter les livres sur la photo ; sur une étagère serrée, les cadres se chevauchent. Mais aucun des deux ne comptait les 7 livres couchés de la dernière photo ; avec la règle, les deux les trouvent, titres justes. Haiku coûte environ 0,003 $ par photo en 11 à 25 s, Sonnet environ 0,03 $ en 5 à 16 s. Sonnet complète parfois de mémoire (un éditeur absent de la tranche) : à surveiller. Sur l'étagère de 35 BD, Haiku en compte 40 et Sonnet 37 : le surplus est à surveiller, la validation le rattrape. Google Lens, essayé à côté, fait à peu près pareil, mais il laisse tomber les livres illisibles et regroupe les BD par série sans dire quels tomes ; il n'a pas d'API. La photo tournée d'un quart de tour (tranches à l'horizontale, `TOURNER=90`) ne change presque rien : le même compte sur 3 photos, un peu moins de livres en trop sur les étagères serrées (BD : Haiku 37 et Sonnet 36 au lieu de 40 et 37), mais la consigne avait changé entre-temps ; pas de quoi l'adopter sans un test plus large. La lecture en direct sur le téléphone reste une piste : en mode traduction, Google Lens lit à la volée les titres des tranches de BD si le téléphone bouge peu ; elle demanderait une appli native (ML Kit). Notés contre la liste juste des 5 étagères (145 livres, `scripts/note-etageres.mjs`), Sonnet avec la règle des livres couchés et la photo tournée ne se trompe qu'une fois (un tome de L'Origine des espèces oublié : les deux tranches portent « I »), Haiku 10 fois (dont 6 livres en trop) ; un livre signalé illisible n'est pas une erreur : sa tranche est vraiment illisible (sans texte, par exemple), c'est à l'utilisateur de le scanner. La liste juste a été préremplie avec la réponse de Sonnet : sa note est un plafond. La vérification dans le catalogue de la BnF (`scripts/test-catalogues.mjs`) confirme 95 % des livres lus par Sonnet et attrape les erreurs de Haiku (un auteur faux, un titre faux, un « Tintin n°18 ») ; elle signale à tort des BD absentes de la BnF ou dont la tranche ne donne que la série et le tome. Elle a aussi corrigé trois erreurs de la liste juste, où le modèle avait raison (Ellory, Houellebecq, « Langages de rue »), confirmées par Hortense. La notation n'est pas complète : les KPI ne sont pas calculés.
- **Conséquences :** `EXPLORATION.md` (ce qu'on sait, la consigne, les outils de test), `scripts/test-etagere.mjs`. RM-07 ne change pas : les livres couchés de l'étagère principale en font partie.
- **Source :** test et retour d'Hortense dans Claude Code, 2026-12-18.

---

### DEC-25 · 2026-12-18 · Les temps d'ajout enregistrés avec le livre ; la comparaison des sources attendra

- **Décision :** chaque livre ajouté garde deux temps, mesurés sur le téléphone : `duree_capture_ms`, de l'ouverture de la caméra jusqu'au code-barres lu, à l'ISBN tapé ou à la photo de la couverture prise ; `duree_fiche_ms`, de là jusqu'à la fiche affichée (la recherche par ISBN, réseau compris, ou la lecture de la couverture par l'IA). Un livre saisi entièrement à la main n'a pas de temps. `supabase/mesures.sql` donne, par mois et par façon d'ajouter, la médiane et le 90e centile. La mesure des sources (H3) n'est pas construite maintenant : quand la bibliothèque sera représentative, `scripts/test-isbn.mjs` comparera les trois sources sur ses ISBN. On ne garde pas la source d'origine d'un champ corrigé.
- **Pourquoi :** Hortense veut suivre la vitesse ressentie, pas seulement celle du serveur : l'en-tête `Server-Timing` (DEC-16) ne compte ni le scan ni le réseau du téléphone, et rien n'en reste. Pour juger les sources, l'usage ne suffit pas : la cascade n'interroge Inventaire et Open Library que là où la BnF échoue ; le script les interroge toutes sur chaque livre. Et avec une dizaine de livres, aucun taux ne veut rien dire.
- **Conséquences :** `supabase/schema.sql` (deux colonnes, à ajouter dans Supabase), `supabase/mesures.sql`, `src/Ajout.svelte`, `PRODUCT.md` (KPI), `BACKLOG.md` (la mesure des sources passe dans Later), `AGENTS.md`. Limite : un scan abandonné n'est pas mesuré.
- **Source :** échange avec Hortense dans Claude Code, 2026-12-18.

---

### DEC-24 · 2026-12-18 · Le mot de passe oublié : un lien par e-mail, puis un nouveau mot de passe

- **Décision :** l'écran de connexion propose « Mot de passe oublié ? » sous le mot de passe. On y donne son e-mail et on touche « Recevoir le lien » ; la réponse est la même qu'un compte existe ou non (« Si un compte existe pour …, un e-mail vient de partir. »). Le lien ramène dans l'appli, sur « Nouveau mot de passe » (8 caractères au moins) ; « Enregistrer le mot de passe » ouvre la bibliothèque. Un lien expiré ou déjà utilisé ouvre « Mot de passe oublié » avec « Ce lien n'est plus valable. Demandez-en un nouveau. ». Le client Supabase garde le flux par défaut (jeton dans l'adresse, et non PKCE), pour que le lien marche dans un autre navigateur que celui qui l'a demandé.
- **Pourquoi :** sans lui, un mot de passe perdu, c'est une bibliothèque perdue. Ne pas dire si une adresse a un compte évite de les deviner. Sur iPhone, le lien s'ouvre dans Safari et non dans l'appli installée : on y choisit le mot de passe, puis on se reconnecte dans l'appli. Pas de maquette : tout reprend l'écran de connexion, accord d'Hortense.
- **Conséquences :** `src/Connexion.svelte` (quatre modes), `src/App.svelte`, `src/lib/base.ts` (lecture du retour du lien), `src/lib/erreurs.ts`. Dans Supabase : l'adresse du site parmi les adresses de retour (Authentication > URL Configuration). L'e-mail reste le modèle anglais de Supabase : son texte ne se modifie qu'avec un SMTP à soi (voir Later dans `BACKLOG.md`). `PRODUCT.md` (US-01), `PARCOURS.md` (①), `BACKLOG.md`.
- **Source :** échange avec Hortense dans Claude Code, 2026-12-18.

---

### DEC-23 · 2026-12-18 · Chercher, trier, filtrer : deux pictos, une feuille, des pastilles

- **Décision :** au repos, la liste n'a que deux pictogrammes, la loupe et le filtre, sur la ligne de « Ma bibliothèque » ; ils n'existent sur aucun autre écran. La loupe ouvre un champ « Titre ou auteur » sous l'aplat : la liste se filtre à chaque lettre, sans majuscules ni accents ; « Rechercher » referme le champ, « Annuler » l'efface. Le filtre ouvre une feuille « Trier et filtrer » : le tri d'abord (titre, auteur, date d'ajout), puis le prêt (tous, non prêté, prêté à, prêté par), la personne et le lieu, parmi ceux déjà notés ; le bouton annonce le nombre de livres (« Voir 2 livres »). Une fois refermés, la recherche et les filtres restent sous l'aplat en pastilles noires, qu'on retire d'un geste, avec « Tout effacer » ; un point sur la loupe ou le filtre le rappelle, et le compte devient « 2 livres sur 4 ». Le tri par auteur se fait sur le nom de famille, pris comme le dernier mot. Seul le tri est retenu sur le téléphone ; la recherche et les filtres repartent de zéro.
- **Pourquoi :** Hortense veut une liste dégagée quand on ne cherche rien, et ne voir que ce qu'on cherche quand on cherche. Le tri ne retire aucun livre : il vit dans la feuille, sans pastille. Le dernier mot se trompe sur « Le Clézio » ou sur plusieurs auteurs : accepté. Maquettes : `maquettes/chercher-trier.html` (première version, écartée), `maquettes/chercher-trier-2.html` (retenue, avec les pictos à côté du titre).
- **Conséquences :** `src/lib/liste.ts` (`filtrer`, `trier`, `nomDeFamille`), `src/Bibliotheque.svelte`, `src/app.css` (les segments et les listes déroulantes deviennent communs), `DESIGN.md`, `PRODUCT.md` (US-10), `PARCOURS.md` (②), `BACKLOG.md`.
- **Source :** échange avec Hortense dans Claude Code, 2026-12-18.

---

### DEC-22 · 2026-12-18 · Le lieu et le prêt : trois colonnes, les valeurs déjà saisies proposées, deux pastilles

- **Décision :** la table `livres` gagne `lieu` (texte libre), `pret_sens` (`a` pour « prêté à », `par` pour « prêté par », ou vide) et `pret_nom` ; la base refuse un prêt sans nom et un nom sans prêt. Le lieu et le nom de la personne proposent les valeurs déjà saisies, par la liste de suggestions du navigateur (`<datalist>`) : on peut toujours taper une valeur nouvelle. Le prêt se choisit par trois segments, « Non prêté », « Prêté à », « Prêté par » ; le champ « À qui ? » ou « Par qui ? » n'apparaît qu'avec un prêt. Les deux prêts ont chacun leur pastille : « Prêté à » sur `--color-accent-soft` avec une personne, « Prêté par » sur `--color-aplat` avec une étiquette. Dans la liste, le lieu suit l'auteur, précédé d'une épingle ; sur la fiche, « Lieu » et « Prêt » rejoignent les détails, avant l'ISBN.
- **Pourquoi :** on retape souvent les mêmes lieux et les mêmes proches. La liste du navigateur ne demande aucun code en plus ; son apparence est celle du système, au-dessus du clavier sur iPhone. Les segments font le choix en un geste et sur une ligne. Hortense veut distinguer les deux prêts d'un coup d'œil : les flèches ont été écartées (on ne sait jamais laquelle entre ou sort), la personne et l'étiquette retenues parmi cinq paires (`maquettes/pret-pictos-2.html`). Le texte « à » ou « par » porte toujours l'information.
- **Conséquences :** `supabase/schema.sql` (trois colonnes, à ajouter dans Supabase), `src/LieuPret.svelte`, `src/Pret.svelte`, `src/lib/ajout.ts` (`lieuEtPret`, `dejaSaisis`), `Ajout.svelte`, `FicheLivre.svelte`, `Bibliotheque.svelte`, `DESIGN.md`, `PRODUCT.md` (US-11, US-05, RM-11, questions ouvertes), `PARCOURS.md` (⑥, lexique). Maquettes : `maquettes/lieu-pret.html`, `pret-liste.html`, `pret-pictos.html`, `pret-pictos-2.html`.
- **Source :** échange avec Hortense dans Claude Code, 2026-12-18.

---

### DEC-21 · 2026-12-17 · L'attente et les erreurs : des fantômes, la roue dans le bouton, le rouge pour ce qui échoue

- **Décision :** une liste qui se charge montre des lignes fantômes à la forme des vraies. Une action en cours (enregistrer, ajouter, supprimer, lire une couverture, se connecter) s'affiche dans son bouton : une roue et le mot (« Enregistrement… »), annoncés aux lecteurs d'écran. Une erreur d'écran est un encadré (`src/Alerte.svelte`) : un pictogramme, ce qui s'est passé en gras, le conseil, et « Réessayer » quand on peut réessayer. Une erreur de champ (un ISBN mal tapé) s'affiche sous le champ en cause, avec son bord. Les erreurs sont en rouge (`--color-danger`, fond `--color-danger-soft`) : le rouge signale ce qui efface et ce qui a échoué, ce qui élargit la règle de DEC-18.
- **Pourquoi :** les chargements et les erreurs n'étaient que des lignes de texte gris, loin du geste, et « rechargez la page » obligeait à quitter l'écran. Hortense a choisi, sur maquette (`maquettes/attente-erreurs.html`), la version rouge plutôt que la neutre : c'est un code que tout le monde connaît ; le pictogramme et le texte portent aussi l'information.
- **Conséquences :** `src/app.css` (`.roue`, `.fantome`, `.note`, l'erreur de champ, `--color-danger-soft`), `src/Alerte.svelte`, tous les écrans, `DESIGN.md`.
- **Source :** échange avec Hortense dans Claude Code, 2026-12-17.

---

### DEC-20 · 2026-12-17 · Une icône provisoire, la vraie avec le nom définitif

- **Décision :** l'appli prend une icône provisoire : un signet noir sur l'aplat (`public/icone.svg`), déclinée en PNG de 192, 512 (aussi « maskable ») et 180 px pour l'iPhone par `scripts/icones.mjs`. Le manifeste les déclare, avec l'aplat comme couleur de la barre du téléphone. La vraie icône sera dessinée avec le nom définitif.
- **Pourquoi :** sans icône, le téléphone ne propose pas d'installer l'appli. Hortense n'a retenu aucune des pistes dessinées (`maquettes/icones/` : le livre à cheval, l'étagère et ses variantes, la tranche, le signet, le livre ouvert, le tampon, le nom). Le nom « Mes livres » est provisoire, et une icône est le visage d'un nom : on les cherchera ensemble.
- **Conséquences :** `public/` (icônes, manifeste), `index.html`, `scripts/icones.mjs`, `BACKLOG.md` (la carte du nom devient « Le nom et l'icône »).
- **Source :** échange avec Hortense dans Claude Code, 2026-12-17.

---

### DEC-19 · 2026-12-17 · L'aplat sur tous les écrans, le compte derrière un pictogramme

- **Décision :** chaque écran commence par l'aplat de la fiche (DEC-18) : une barre (la navigation à gauche, les pictogrammes à droite), puis le nom de l'écran. L'en-tête de la liste (« Ma bibliothèque », l'e-mail, « Me déconnecter ») ne s'affiche plus que sur la liste, et non plus au-dessus de la fiche ou de l'ajout. Sur la liste, l'aplat porte « Ma bibliothèque » et le nombre de livres ; l'adresse de connexion et « Me déconnecter » passent dans une feuille, ouverte par un pictogramme du compte. L'ajout d'un livre (le viseur à cheval sur l'aplat), le livre trouvé à confirmer (la tête de la fiche en édition) et la connexion (le nom et la promesse sur l'aplat) suivront, écran par écran, d'après `maquettes/harmonisation.html`.
- **Pourquoi :** Hortense aimait la fiche redessinée, mais voyait le reste de l'appli décroché de l'aplat, et l'en-tête de la liste casser le rendu de la fiche. Une seule tête pour tous les écrans rend l'appli cohérente et dit toujours où l'on est. L'adresse de connexion ne sert qu'à se déconnecter : elle n'a pas à occuper la tête.
- **Conséquences :** `src/app.css` (la tête, la barre, le pictogramme d'action et la feuille deviennent communs), `src/Bibliotheque.svelte`, `src/FicheLivre.svelte`, `DESIGN.md` (tête d'écran, feuille du compte), `PARCOURS.md` (②), `BACKLOG.md` (la carte du design passe en Now). Le filet noir au-dessus de la liste disparaît : l'aplat la délimite.
- **Source :** échange avec Hortense dans Claude Code, 2026-12-17.

---

### DEC-18 · 2026-12-17 · La fiche d'un livre redessinée : un aplat, la couverture qui déborde, des pictogrammes

- **Décision :** la tête de la fiche repose sur un aplat bleuté très clair (`--color-aplat`, couleur fixe), et la couverture (128 × 192 px, avec une ombre) est posée à cheval sur son bord, le titre et l'auteur à côté. « Modifier » et « Supprimer » deviennent un crayon et une corbeille nus (sans contour, 44 px, nommés pour les lecteurs d'écran), dans la barre du haut, en face de « Ma bibliothèque ». La corbeille est rouge (`--color-danger`) et ouvre une feuille qui monte du bas, au-dessus d'un voile : la question, « Supprimer définitivement » en rouge, « Annuler » en lien, qui reçoit le focus. Le mode édition reprend la même tête (« Modifier le livre », une croix pour annuler) ; « Reprendre la photo » et « Retirer la couverture » sont à côté de la couverture, « Enregistrer » en bas. Les champs de saisie passent sur fond blanc, avec un bord gris moyen (`--color-field-border`, 3,3:1).
- **Pourquoi :** sur le téléphone, Hortense trouvait les actions peu visibles, la confirmation de suppression noyée dans la page et l'ensemble « trop plat ». Elle a choisi, sur maquettes (`maquettes/fiche-livre.html`, `fiche-aplat.html`, `fiche-edition.html`) : les pictogrammes seuls, sans contour, décollés du titre et de la couverture ; la direction « couverture qui déborde » ; une couleur d'aplat fixe plutôt que tirée de la couverture (le navigateur ne peut pas lire la couleur des images de la BnF ou d'Open Library), bleutée et adoucie (« C1 pour l'instant »). Un champ à fond gris se lit comme désactivé, et le bord `--color-rule` n'avait qu'un contraste de 1,37:1, sous les 3:1 des WCAG.
- **Conséquences :** `src/app.css` (jetons `--color-aplat`, `--color-danger`, `--color-field-border`, `--shadow-cover`), `src/FicheLivre.svelte`, `DESIGN.md` (couleurs, profondeur, composants), `PARCOURS.md` (⑥). L'ombre de la couverture est une exception à la profondeur plate. Le rouge est réservé à ce qui efface.
- **Source :** échange avec Hortense dans Claude Code, 2026-12-17.

---

### DEC-17 · 2026-12-17 · La fiche d'un livre : récapitulatif, modifier, supprimer

- **Décision :** toute la ligne d'un livre ouvre sa fiche. Elle montre la couverture, le titre, l'auteur, l'éditeur, l'« Année de l'édition », puis en retrait l'ISBN et la date d'ajout ; un autre exemplaire du même livre (RM-01) est signalé, avec un lien vers sa fiche. Deux actions : « Modifier » ouvre l'édition de la couverture, du titre, de l'auteur, de l'éditeur et de l'année ; la couverture se reprend en photo (détourée, DEC-14) ou se retire. « Supprimer ce livre » demande une confirmation : « Annuler » ne change rien et reçoit le focus ; « Supprimer définitivement » efface le livre et sa couverture détourée. Le lieu et le prêt prendront place sur la fiche avec leur carte (US-11, US-05). Un champ modifié prend la source `manuel` ; s'il venait d'une source, il compte parmi les champs corrigés (RM-08).
- **Pourquoi :** demande d'Hortense, qui a retenu en plus l'ISBN et la date d'ajout (ils distinguent deux éditions), le lien vers l'autre exemplaire et la place du lieu et du prêt. La source de chaque champ n'est pas affichée : utile à la mesure, c'est du fouillis à l'écran. On garde « Année de l'édition » (RM-10) plutôt qu'« année de publication ». La photo et le retrait suffisent pour la couverture : pas de nouvelle recherche dans le catalogue.
- **Conséquences :** `src/FicheLivre.svelte`, `src/Bibliotheque.svelte`, `src/lib/ajout.ts` (`memeLivre`, `mesurerModification`), `src/lib/couvertures.ts`, `PARCOURS.md` (⑥), `PRODUCT.md` (US-08, US-09), `DESIGN.md` (la fiche d'un livre), `AGENTS.md`. La fiche est composée avec les jetons et composants de DEC-15, à valider sur le téléphone.
- **Source :** échange avec Hortense dans Claude Code, 2026-12-17.

---

### DEC-16 · 2026-12-17 · Une fiche rendue dès que la cascade est jouée

- **Décision :** les trois sources partent toujours en même temps, mais la fiche est rendue dès que les sources déjà revenues, prises dans l'ordre de la cascade (BnF, Inventaire, Open Library), remplissent les cinq champs ; on n'attend pas les suivantes. Une telle fiche entre dans le cache si les sources attendues ont toutes répondu. Les 6 secondes de DEC-09 valent pour toute la source, et plus pour chacun de ses appels : Inventaire en fait trois à la suite, la BnF deux. La couverture BnF est demandée en même temps que la notice. La fonction `GET /api/isbn` renvoie un en-tête `Server-Timing` : la session, le cache, les sources et chaque source. Elle écrit le cache après avoir répondu (`waitUntil`).
- **Pourquoi :** Hortense trouve la reconnaissance lente. Les sources suivantes ne changeraient aucun champ, puisque la première qui donne un champ l'emporte (RM-09). Avec un délai par appel, une source lente pouvait coûter 12 à 18 secondes. Sur trois vrais ISBN, la fiche est venue en 0,13 à 1,9 s ; le plus long attendait Inventaire pour une couverture que la BnF n'avait pas.
- **Conséquences :** `src/lib/fiche.ts` (`chercherFiche`, `bnf`, `inventaire`), `functions/api/isbn/[isbn].ts`. Le résultat de la cascade ne change pas.
- **Source :** demande d'Hortense dans Claude Code, 2026-12-17.

---

### DEC-15 · 2026-12-17 · Le design : la direction « Outil net »

- **Décision :** l'appli prend la direction B de la planche `maquettes/bibliotheque-directions.html` (thème Ink de `/hallmark`) : fond blanc, noir sans teinte, une seule police (Epilogue), coins doux, filets fins entre les livres. Un bleu-vert sert seulement au focus et à la pastille du prêt ; l'action principale est un bouton noir. La bibliothèque est une liste (petite couverture, titre, auteur, année), pas une grille. Le détail est dans `DESIGN.md`.
- **Pourquoi :** sur la planche, trois directions dessinaient le même écran avec les vrais livres de test : A « Bibliothèque calme » (Caslon, écru, indigo), B « Outil net », C « Catalogue culturel » (titres condensés, vert). Hortense a choisi l'ambiance d'outil : rapide et sûr, ce qui sert l'efficacité et la réassurance. Elle a choisi la liste parce qu'elle se parcourt mieux et ne dépend pas des couvertures, qui manquent parfois.
- **Conséquences :** `DESIGN.md` (couleurs, typographie, formes, composants), `BACKLOG.md`. Le style provisoire de `src/*.svelte` sera remplacé.
- **Source :** choix d'Hortense dans Claude Code sur la planche des trois directions, 2026-12-17.

---

### DEC-14 · 2026-12-17 · La couverture d'un livre sans ISBN est la photo détourée

- **Décision :** dans la même lecture que le titre (DEC-12), Claude Haiku donne les quatre coins de la couverture, nommés selon le sens de lecture. Le téléphone redresse la couverture (transformation projective), rogne 1,5 % sur chaque bord, étire légèrement le contraste et la réduit à 600 px de haut, en JPEG. Cette image passe avant celle du catalogue (DEC-13), qui ne sert plus que si les coins sont inutilisables. Elle n'est envoyée qu'à la confirmation (RM-04), dans un espace Supabase Storage public en lecture (`couvertures`), sous un nom impossible à deviner (`<propriétaire>/<uuid>.jpg`) ; chacun n'ajoute et ne supprime que ses images. La source de la couverture est `photo`. La photo d'origine n'est gardée nulle part.
- **Pourquoi :** la photo est forcément la bonne édition, ce que le catalogue ne garantit pas. Le test sur les 10 couvertures d'Hortense (`scripts/test-detourage.mjs`) donne 10 couvertures droites, à l'endroit et sans bord parasite, pour 0,0059 $ en tout et 2 à 4 s par lecture. Hortense a choisi l'espace public plutôt qu'un espace privé, qui demanderait des adresses temporaires à chaque affichage : une couverture détourée ne montre rien de chez soi.
- **Conséquences :** `supabase/schema.sql` (espace `couvertures` et ses règles), `src/lib/detourage.ts`, `src/lib/photo.ts`, `src/lib/couverture.ts`, `functions/api/couverture.ts`, `src/Ajout.svelte`, `PRODUCT.md` (US-06, RM-08, RM-12), `PARCOURS.md`, `BACKLOG.md`, `AGENTS.md`. Remplace, dans DEC-12, « la photo est gardée nulle part » pour la couverture détourée. La suppression d'un livre devra effacer sa photo.
- **Source :** choix d'Hortense dans Claude Code après le test du détourage, 2026-12-17.

---

### DEC-13 · 2026-12-17 · L'image d'un livre lu sur sa couverture vient des catalogues

- **Décision :** après la lecture de la couverture (DEC-12), on cherche le livre à la BnF avec le titre (sans ce qui suit « : »), le nom du premier auteur et l'éditeur lus, l'éditeur étant cherché dans toute la notice (« folio » est une collection). On prend le premier des cinq premiers résultats qui a une image : celle de la BnF, sinon celle d'Open Library pour le même ISBN. Son URL est la couverture de la fiche, avec sa source (`bnf` ou `openlibrary`). Sans résultat en 8 secondes, la fiche s'ouvre sans image. La photo prise reste effacée.
- **Pourquoi :** Hortense a choisi les catalogues plutôt que de garder sa photo ou de faire une recherche d'image inversée (payante, américaine, sans droit clair sur les images). Chercher aussi l'éditeur rapproche de la bonne édition. Sur ses 10 couvertures, 8 images trouvées : 3 à la BnF, 5 à Open Library par l'ISBN de la notice BnF ; la BnF n'a souvent pas d'image pour les éditions anciennes. Séparer le sous-titre dans la lecture a été essayé puis écarté : l'IA a pris un nom d'auteur pour le titre, et « roman » ou « Texte intégral » pour des sous-titres.
- **Conséquences :** `src/lib/fiche.ts` (`couvertureParTexte`), `functions/api/couverture.ts`, `PRODUCT.md` (US-06, hors périmètre), `BACKLOG.md`. L'image peut être celle d'une autre édition : on la voit avant de confirmer, et la corriger viendra avec la fiche d'un livre.
- **Source :** choix d'Hortense dans Claude Code, test sur ses 10 couvertures, 2026-12-17.

---

### DEC-12 · 2026-12-17 · Un livre sans ISBN : la couverture lue par Claude Haiku

- **Décision :** pour un livre sans ISBN, l'appli propose d'abord de lire sa couverture : on la cadre dans la vue caméra, et l'image du moment part à la lecture quand on touche « Lire la couverture » (une photo par fichier en secours). Claude Haiku (`claude-haiku-5-5`) y lit le titre, l'auteur et l'éditeur, par une fonction serveur (`/api/couverture`) ; la clé reste un secret Cloudflare. On garde seulement ce qui est lu : un champ illisible reste vide, et l'année n'est pas cherchée. Ces champs ont la source `ia` (RM-08). La photo est réduite sur le téléphone, envoyée à l'IA, puis gardée nulle part (remplacé par DEC-14 : la couverture détourée est gardée). La saisie sans photo reste possible.
- **Pourquoi :** sans ISBN, il fallait tout taper, ce qui contredit la promesse. Claude Haiku a déjà été testé sur les étagères d'Hortense (86 % des livres identifiés) et coûte moins d'un millième de dollar par couverture. Mistral, européen, a été envisagé puis écarté par Hortense. L'OCR (Tesseract.js, gratuit et sur l'appareil) a été comparé sur 10 couvertures d'Hortense (`scripts/test-couvertures.mjs`) : il n'a trouvé aucun titre, car il lit l'illustration comme du texte et ne sait pas distinguer le titre de l'auteur ; Claude Haiku a lu les 10, en 1 à 1,6 s, pour 0,0054 $ en tout. Une lecture continue, sans bouton, coûterait plusieurs appels par livre sur des images floues. Ce qui est lu est gardé tel quel : la collection quand l'éditeur n'est pas sur la couverture (« folio »), et le sous-titre quand il y est. Chercher l'année et l'éditeur dans les catalogues par le titre risquerait de donner une autre édition : c'est remis à plus tard.
- **Conséquences :** `PRODUCT.md` (US-06, RM-08, hors périmètre), `PARCOURS.md` (⑤), `BACKLOG.md`, `AGENTS.md` (carte du code, secrets). Nouveau secret Cloudflare `ANTHROPIC_API_KEY`, et la même ligne dans `.dev.vars` en local.
- **Source :** demande et choix d'Hortense dans Claude Code, 2026-12-17.

---

### DEC-11 · 2026-12-17 · Trois blocs : ajouter un livre, gérer sa liste, ajouter en masse

- **Décision :** le produit tient en trois blocs. (1) Ajouter un livre, un par un : scan du code-barres, ISBN tapé, ou saisie à la main. (2) Gérer sa liste : la voir, chercher et trier, modifier et supprimer un livre, noter son lieu (texte libre) et son prêt (« prêté à » ou « prêté par » une personne, ou rien). (3) Ajouter en masse par la photo d'une étagère, encore à dégrossir. La V1 réunit les blocs 1 et 2 ; le bloc 3 est la V2. Le contenu exploratoire (tests de l'IA, hypothèses, consigne de la photo, outils de test) quitte `PRODUCT.md` et `AGENTS.md` pour `EXPLORATION.md`.
- **Pourquoi :** le début du projet était exploratoire ; le produit est maintenant clair. Le lieu et le prêt répondent aux douleurs de départ (savoir où est un livre, et chez qui), pour deux champs simples. Le prêt reste sans dates ni relances (RM-03).
- **Conséquences :** `PRODUCT.md` (solution, US-05 et US-07 à US-11, RM-03, RM-11, RM-12, hors périmètre), `PARCOURS.md` (② et l'étape ⑥, la fiche d'un livre), `BACKLOG.md`, `EXPLORATION.md` (nouveau), `AGENTS.md`, `README.md`. Remplace, dans DEC-05, le passage du prêt en « Later », et dans DEC-01, l'emplacement hors de la V1. Le modèle de données (colonnes du lieu et du prêt) reste à valider.
- **Source :** demande d'Hortense de rationaliser la doc, Claude Code, 2026-12-17.

---

### DEC-10 · 2026-12-17 · La lecture du code-barres : barcode-detector

- **Décision :** la caméra lit le code-barres avec `barcode-detector`, qui reproduit le lecteur standard du navigateur (`BarcodeDetector`) grâce à ZXing-C++ compilé en WebAssembly (`zxing-wasm`). Le module de lecture (environ 1 Mo) est servi par notre site, pas par le serveur tiers prévu par défaut (jsDelivr). L'ISBN tapé à la main reste possible.
- **Pourquoi :** Safari sur iPhone n'a pas de lecteur de code-barres. Parmi les bibliothèques gratuites (ZXing en JavaScript, html5-qrcode, Quagga2, barcode-detector), c'est la plus précise et la plus récente, et elle suit le standard du web : le jour où Safari aura son lecteur, on pourra la retirer sans réécrire l'écran. L'image de la caméra reste sur le téléphone. Les lecteurs payants (Scandit, Dynamsoft, STRICH) sont écartés, faute de budget.
- **Conséquences :** `AGENTS.md` (stack, carte du code), l'écran d'ajout.
- **Source :** comparaison des bibliothèques et choix d'Hortense dans Claude Code, 2026-12-17.

---

### DEC-09 · 2026-12-17 · On n'attend pas la BnF plus de 6 secondes

- **Décision :** chaque source a 6 secondes pour répondre. Si la BnF ne répond pas à temps, la fiche vient d'Inventaire et d'Open Library, sans mention particulière à l'écran ; elle n'entre pas dans le cache, et la BnF sera de nouveau interrogée au prochain scan de ce livre. L'année de l'édition est optionnelle : elle sert surtout au message de doublon (RM-01), et elle reste affichée dans la liste pour l'instant.
- **Pourquoi :** le 2026-12-17, la BnF a mis 7 à 15 secondes à répondre, quel que soit le format, alors qu'elle répondait en 0,1 à 2,5 secondes la veille. Attendre 15 secondes par livre scanné est trop long. Sans la BnF, la fiche reste juste pour le titre et l'auteur ; seuls l'éditeur ou l'année peuvent différer (Le Parfum : 1995 au lieu de 1986), et l'utilisateur les corrige à la confirmation. Les options écartées : attendre jusqu'à 15 secondes, ou afficher « La BnF n'a pas répondu ».
- **Conséquences :** `PRODUCT.md` (RM-10), `AGENTS.md` (sources ISBN). Aucun changement de code : `src/lib/fiche.ts` appliquait déjà cette règle.
- **Source :** test de la fonction `lookup-isbn` et choix d'Hortense dans Claude Code, 2026-12-17.

---

### DEC-08 · 2026-12-16 · Quelle notice garder quand la BnF en renvoie plusieurs

- **Décision :** parmi les notices que la BnF renvoie pour un ISBN, on garde celle dont l'année d'édition est la plus ancienne. À année égale, on garde la première ; une notice sans année passe après les autres. L'année reste modifiable à l'écran de confirmation (RM-10).
- **Pourquoi :** les éditeurs gardent souvent le même ISBN d'un tirage à l'autre, et la BnF crée une notice par nouveau dépôt. Plusieurs notices pour un ISBN sont donc, le plus souvent, des tirages du même livre ; la plus ancienne donne l'année de l'édition, comme le veut RM-10. Pour Le Parfum (978-2-213-02710-4), la BnF renvoie l'édition Fayard de 1986, que Hortense a vérifiée, et un tirage de 2000.
  - **Une première règle a été écartée :** garder la notice dont l'ISBN correspond exactement. Elle aurait choisi le tirage de 2000. Son ISBN-10 (2-213-02710-2) est le bon, alors que la notice de 1986 porte un ISBN-10 mal recopié (2-213-02710-4, avec la clé de l'EAN). Les clés de contrôle ne sont donc pas fiables dans le catalogue.
- **Conséquences :** `AGENTS.md` (sources ISBN), la fonction `lookup-isbn` (`src/lib/fiche.ts`).
- **Source :** examen des deux notices et validation d'Hortense dans Claude Code, 2026-12-16.

---

### DEC-07 · 2026-12-16 · Les seuils de H3 et les cibles des KPI de la V1

- **Décision :**
  - **Le seuil de H3 :** au moins 90 % des livres scannés ont une fiche trouvée, et au moins 95 % des fiches trouvées ont un titre et un auteur justes.
  - **Les cibles des KPI de la V1 :** au moins 90 % de fiches trouvées ; un titre ou un auteur corrigé dans au plus 5 % des fiches. L'éditeur, l'année et la couverture sont suivis sans cible.
  - **H3 :** confirmée sur 10 livres, et à confirmer pendant l'usage (RM-08).
- **Pourquoi :** Hortense a vérifié les 10 fiches du test de DEC-06, et tout est juste à trois relevés près.
  - **L'éditeur du hors-série manque :** c'est le seul champ vide sur 50.
  - **Deux années diffèrent de l'exemplaire :** Le Monde d'hier (édition 2016, exemplaire 2025) et Le Parfum (édition 1986, exemplaire 1993). Elles sont justes au sens de RM-10, qui affiche l'année de l'édition.
  - **Le résultat :** 10 fiches trouvées sur 10, et 10 titres et auteurs justes sur 10, soit 100 % pour les deux seuils. Les seuils restent prudents, car l'échantillon est petit.
- **Conséquences :** `PRODUCT.md` (H3, KPI, questions ouvertes), `BACKLOG.md` (la vérification quitte « Now », le socle y entre).
- **Source :** vérification et validation d'Hortense dans Claude Code, 2026-12-16.

---

### DEC-06 · 2026-12-16 · Les sources ISBN : la BnF, puis Inventaire, puis Open Library

- **Décision :**
  - **L'ordre des sources :** la BnF, puis Inventaire.io, puis Open Library, puis la saisie à la main. Chaque champ, couverture comprise, vient de la première source qui le donne.
  - **La BnF en format complet :** on lit la notice UNIMARC (`recordSchema=unimarcXchange`), qui donne le rôle de chaque personne. On garde l'auteur (070) et l'illustrateur ou le dessinateur (440), pas le traducteur (730).
  - **L'année :** l'écran affiche « Année de l'édition », modifiable comme les autres champs.
  - **Inventaire en lecture seule :** jamais le paramètre `autocreate`, qui écrit dans leur base.
  - **La mesure (RM-08) :** comme une fiche peut mêler plusieurs sources, le livre garde la source de chaque champ, et non une seule source pour toute la fiche.
- **Pourquoi :** c'est le résultat du test de `scripts/test-isbn.mjs` sur 10 ISBN de la bibliothèque d'Hortense, lus sur ses photos.
  - **Les fiches trouvées :** la BnF en trouve 7 sur 10, c'est-à-dire tous les livres édités en France. Ses trous sont un livre québécois, un livre anglais et un hors-série de magazine de 2018. Inventaire et Open Library en trouvent chacun 8 sur 10. Les trois ensemble en trouvent 10 sur 10.
  - **Les couvertures :** la BnF en a 2 sur 7, Open Library 7 sur 8, Inventaire 8 sur 8. Les trois ensemble en ont 10 sur 10.
  - **Les auteurs :** en Dublin Core, la BnF oublie le dessinateur des BD ; l'UNIMARC le donne. Open Library mêle des traducteurs aux auteurs. Inventaire ne les mêle pas, mais oublie parfois le dessinateur.
  - **L'année :** la BnF donne l'année de l'édition de l'ISBN, et Hortense l'a vérifiée sur deux livres (Le Monde d'hier, Folio 2016 ; Le Parfum, 1986). Open Library et Inventaire donnent parfois une réimpression ou une autre édition. Aucune source ne connaît l'année d'impression de l'exemplaire (dépôt légal 2025 et 1993 pour ces deux livres).
  - **Inventaire avant Open Library :** il est français, sous licence CC0, plus rapide (environ 0,16 s contre 0,48 s), avec des auteurs plus propres et plus de couvertures. Il demande trois appels par livre (édition, œuvre, auteur), ce qui reste rapide. Open Library reste utile : c'est la seule source qui a trouvé le livre québécois.
  - **Google Books reste écarté :** sans clé, son API a refusé la requête de test (quota dépassé).
- **Conséquences :**
  - **La doc :** `PRODUCT.md` (H3, KPI, solution, RM-08, RM-09, questions ouvertes), `PARCOURS.md` (écran ④), `AGENTS.md` (sources ISBN, carte du code), `BACKLOG.md`, `README.md`.
  - **L'entrée remplacée :** DEC-05 pour l'ordre des sources et l'écart d'Inventaire.
  - **Ce qui reste ouvert :**
    - la règle de choix quand la BnF renvoie plusieurs notices pour un ISBN (2 pour Le Parfum) ;
    - la vérification complète des fiches par Hortense ;
    - les seuils de H3.
- **Source :** test du 2026-12-16 et vérifications d'Hortense ; validation d'Hortense dans Claude Code, 2026-12-16.

---

### DEC-05 · 2026-12-16 · La V1 ajoute les livres par le code-barres ; la photo d'étagère passe à plus tard

L'ordre des sources et l'écart d'Inventaire.io sont remplacés par DEC-06. Le brief n'est plus dans l'historique git : remplacé par DEC-41.

- **Décision :**
  - **Le périmètre de la V1 :** on ajoute un livre en scannant son code-barres ISBN. L'appli retrouve sa fiche, l'utilisateur la confirme, et le livre entre dans sa bibliothèque. Si l'ISBN est introuvable, on saisit le livre à la main, ISBN compris. La V1 a quatre écrans : la connexion, la bibliothèque (l'accueil), le scan avec la confirmation, et la saisie à la main.
  - **La vision à terme :** on photographiera une étagère entière. L'IA comptera et identifiera les livres (H1, DEC-03). Les livres qu'elle n'identifie pas seront marqués sur la photo, pour qu'on scanne leur code-barres. Elle n'entre pas dans la V1. La recherche d'une fiche à partir d'un ISBN est donc une fonction isolée, sans lien avec l'écran de scan, que cette étape reprendra telle quelle.
  - **La stack :** Svelte 5, Vite et TypeScript, en PWA, comme dans DEC-01. Pour lire le code-barres, on utilise une bibliothèque comme ZXing, parce que Safari sur iPhone ne connaît pas `BarcodeDetector`.
  - **L'hébergement et le code serveur :** Cloudflare Pages et ses Functions, publiés par GitHub Actions. En V1, il n'y a qu'une fonction serveur, `lookup-isbn`. Plus tard viendra celle qui envoie la photo à l'IA. Les Supabase Edge Functions de DEC-01 sont abandonnées.
  - **Les données :** Supabase. La connexion se fait par e-mail et mot de passe. La table `livres` est protégée par la RLS. Une table de cache, partagée entre tous les utilisateurs, garde chaque ISBN trouvé, pour ne jamais interroger une source deux fois pour le même livre. Le stockage des photos attend la vision à terme.
  - **Les sources :** d'abord la BnF, puis Open Library, puis la saisie à la main. Inventaire.io et Google Books sont écartés.
  - **La mesure des sources :** chaque livre enregistré garde trois informations : sa source (`bnf`, `openlibrary` ou `manuel`), les champs que la source n'a pas donnés et que l'utilisateur a remplis (les manques), et les champs qu'elle a donnés et qu'il a modifiés (les erreurs). On les compare à l'écran de confirmation.
  - **Les doublons :** l'appli prévient, sans jamais bloquer. Deux livres sont des doublons s'ils ont le même titre et le même auteur, sans tenir compte des accents ni des majuscules. Quand l'année d'édition diffère, on le dit.
  - **Le prêt :** il quitte la V1 et passe en « Later » (remplacé par DEC-11 : il revient en V1, comme simple statut).
- **Pourquoi :**
  - **Le code-barres d'abord :** l'ISBN donne une fiche exacte, sans IA payante, et la V1 est plus courte. La photo d'étagère reste le but du produit. Sa brique la plus utile, la recherche par ISBN, se construit dès maintenant.
  - **Svelte plutôt que React :** le brief de l'appli desktop proposait React, sans connaître DEC-01. Svelte est la stack de pousse-dehors, que Hortense maîtrise déjà. Elle demande moins de code, et Hortense pourra faire évoluer l'appli elle-même.
  - **Cloudflare plutôt que Vercel, Netlify ou les Edge Functions :** le site et le code serveur vivent dans le même dépôt et partent dans le même déploiement, sans deuxième outil. La clé de l'IA y restera côté serveur, à la vision à terme. C'est gratuit à cette échelle.
  - **Le mot de passe plutôt qu'un lien magique ou un code :** c'est le choix d'Hortense. Le lien magique s'ouvre aussi dans le navigateur et non dans la PWA installée, ce qui casse la session sur iPhone.
  - **La BnF puis Open Library :** Hortense privilégie les sources européennes et libres.
    - Les métadonnées de la BnF sont sous Licence ouverte depuis 2014 ; on cite la source. On les obtient sans compte ni quota documenté.
    - Open Library couvre mieux les livres étrangers et donne des couvertures.
    - Inventaire.io reprend en grande partie la BnF et demande plusieurs appels par livre. Google Books est une source américaine et propriétaire.
  - **La mesure :** Hortense veut connaître les erreurs et les manques de chaque source pendant l'usage réel. Ils se voient au moment où l'utilisateur corrige la fiche.
- **Conséquences :**
  - **La doc :** `PRODUCT.md` (plateforme, solution, hypothèses H2 et H3, KPI, user stories, RM-01, RM-03, RM-08, RM-09, hors périmètre), `PARCOURS.md` (tout le parcours), `BACKLOG.md`, `AGENTS.md`, `README.md`.
  - **Le brief :** le contenu de `mes-livres-brief.md` est repris dans ces fichiers, puis le brief est supprimé ; il reste dans l'historique git.
  - **Les entrées remplacées :** DEC-01 pour le périmètre de la V1 et les Edge Functions ; DEC-02 et DEC-03 pour la « solution de production à choisir ».
- **Source :** échange d'Hortense avec Claude dans l'appli desktop, résumé dans le brief de V1 ; puis réponses d'Hortense dans Claude Code, 2026-12-16.

---

### DEC-04 · 2026-12-16 · Le KPI d'identification ne compte plus l'éditeur

- **Décision :** le KPI d'identification devient « plus de 80 % des livres lisibles sur la photo ont un titre et un auteur justes ». L'éditeur n'en fait plus partie : c'est un bonus, que la recherche dans Open Library pourra compléter (H2).
- **Pourquoi :** l'éditeur figure rarement sur une tranche, et RM-02 en fait déjà une information secondaire. Hortense le juge moins prioritaire. Avec cette définition, le test de DEC-03 atteint l'objectif : tous les livres lisibles ont été identifiés justement.
- **Conséquences :** `PRODUCT.md` (KPI, statut de H1). Remplace la définition du KPI d'identification de DEC-01.
- **Source :** échange avec Hortense, 2026-12-16, après le test de DEC-03.

---

### DEC-03 · 2026-12-16 · Résultat du test : l'IA multimodale est retenue

La « prochaine étape » (choisir la solution de production) est tranchée par DEC-05 : la photo d'étagère passe à la vision à terme.

- **Décision :** l'approche par IA multimodale est confirmée (H1). La consigne testée devient la consigne de référence, recopiée dans « Solution retenue » de `PRODUCT.md`. La prochaine étape est de choisir la solution de production.
- **Pourquoi :** le test a été fait dans l'appli Claude du téléphone, sur 4 étagères d'Hortense.
  - **Comptage :** juste sur les 4 étagères. L'objectif de 100 % est atteint.
  - **Livres « illisibles » :** ce sont bien des livres sans information sur la tranche, ou dont la tranche est cachée par un objet. RM-07 fonctionne comme prévu.
  - **Titre et auteur :** justes quand ils sont lisibles. Quand ils manquent, c'est qu'ils sont absents de la tranche ou masqués. Aucune erreur n'a été relevée.
  - **Éditeur :** pas toujours identifié. Hortense le juge moins prioritaire, ce qui est cohérent avec RM-02. Le taux d'identification complète (titre, auteur et éditeur) n'a pas été chiffré.
  - **Hortense est satisfaite de ce premier test.**
- **Conséquences :** `PRODUCT.md` (statut de H1, solution, consigne de référence), `BACKLOG.md` (la carte du test quitte « Now »).
- **Source :** test d'Hortense dans l'appli Claude, 2026-12-16.

---

### DEC-02 · 2026-12-16 · Abandon de l'OCR, test d'une IA multimodale dans l'appli Claude

« La suite » (la solution de production) est remplacée par DEC-05.

- **Décision :**
  - **Abandon de l'OCR :** on ne teste ni Google Cloud Vision, ni Tesseract.js. On passe directement au plan B, un modèle d'IA multimodal.
  - **Le test :** il se fait dans l'appli Claude du téléphone, avec une consigne fixe (voir la carte « Now » de `BACKLOG.md`), sur les photos prises directement avec le téléphone.
  - **La règle de comptage :** on ne compte que les livres de l'étagère principale, entièrement visible (RM-07).
  - **La suite :** la solution de production (une PWA avec une IA multimodale gratuite, ou une page qui tourne dans l'appli Claude) se décidera après le test.
- **Pourquoi :**
  - **Vision n'est pas gratuit au sens voulu :** les 1 000 premières images de chaque mois sont gratuites, mais il faut activer la facturation avec une carte bancaire. Hortense veut une solution sans frais.
  - **Tesseract.js est inadapté :** il est gratuit et garde la photo sur l'appareil. Mais les 4 photos de test montrent des tranches dans tous les sens, des tranches très fines, des objets mêlés aux livres et des étagères coupées. Tesseract lit du texte : il ne sait ni séparer deux tranches, ni ignorer les objets, ni compter. Le KPI de comptage à 100 % est hors de sa portée.
  - **L'appli Claude est le test le plus simple :** il est gratuit dans l'abonnement d'Hortense, il ne demande ni clé ni code, et les photos gardent leur pleine qualité (les photos passées par WhatsApp sont compressées).
- **Conséquences :** `PRODUCT.md` (H1, H2, RM-07, solution), `BACKLOG.md`, `AGENTS.md`, `README.md`. Le script `scripts/test-ocr.mjs` et `.env.example` sont supprimés. Remplace la partie OCR de DEC-01.
- **Source :** échange avec Hortense, 2026-12-16, après l'examen de ses 4 photos de test.

---

### DEC-01 · 2026-12-16 · Lancement du projet

La partie OCR (Google Cloud Vision) est remplacée par DEC-02. Le périmètre de la V1 et les Supabase Edge Functions sont remplacés par DEC-05.

- **Décision :**
  - **La solution :** une PWA pour téléphone qui constitue la bibliothèque d'une personne à partir de photos de ses étagères. Une fonction serveur lit les tranches par OCR (Google Cloud Vision), puis Open Library complète le titre, l'auteur et l'éditeur. L'utilisateur corrige la liste et la valide.
  - **La stack :** Svelte 5, Vite et TypeScript ; Supabase pour la base, la connexion par e-mail, la RLS et les Edge Functions ; hébergement sur Cloudflare Pages, publié par GitHub Actions.
  - **Le périmètre de la V1 :** photo, liste, correction et validation, plus la détection des doublons (même titre et même auteur) et le prêt (« prêté à » ou « prêté par », comme un état du livre). Le nom « Mes livres » est provisoire.
- **Pourquoi :**
  - **Les livres plutôt que tous les objets :** l'idée de départ était un inventaire d'objets génériques par scan de code-barres ou de QR code. Elle a été resserrée sur le besoin vécu par Hortense : l'état des lieux d'une bibliothèque familiale pour repérer les doublons. Les objets génériques passent en « Later ».
  - **La photo d'étagère plutôt que le livre à l'unité :** c'est ce qui supprime la saisie. Le scan ISBN et la photo de couverture viendront plus tard.
  - **L'OCR plutôt que l'IA multimodale :** il y aura peu d'utilisateurs au début, et l'OCR se teste simplement. L'IA multimodale reste le plan B si les KPI ne sont pas atteints.
  - **L'OCR dans le cloud plutôt que sur le téléphone (Tesseract.js) :** Tesseract.js est gratuit et garde la photo sur l'appareil, mais il lit mal le texte vertical ou de biais des tranches. C'est la qualité de l'OCR qu'on veut tester.
  - **Open Library plutôt que Google Books :** la base est ouverte et ne demande pas de clé.
  - **Svelte plutôt que React :** c'est la stack de pousse-dehors, déjà maîtrisée. React aurait été plus parlant dans un portfolio, mais plus verbeux.
  - **En ligne plutôt que seulement sur le téléphone :** on retrouve sa collection sur plusieurs appareils, au prix d'une connexion. Hortense a déjà un compte Supabase.
  - **L'emplacement et l'état hors de la V1 :** on garde la V1 au plus court (l'emplacement : remplacé par DEC-11, il revient en V1 comme « lieu »).
- **Conséquences :** `PRODUCT.md`, `DESIGN.md`, `PARCOURS.md`, `BACKLOG.md`, `AGENTS.md`.
- **Source :** entretien de lancement, 2026-12-16.

---

## Archivées
