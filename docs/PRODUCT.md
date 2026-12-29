# Produit : Mes livres

Ce fichier dit pourquoi le produit existe, pour qui, et ce qu'il fait ou ne fait pas. Un changement de cible, de promesse, de périmètre ou de voix passe d'abord par une entrée de [`DECISION.md`](DECISION.md). Les premiers tests et la V2, encore à dégrossir, sont dans [`EXPLORATION.md`](EXPLORATION.md).

Contexte : « Mes livres » est un nom provisoire. Le projet sert d'exploration et de portfolio.

## Plateforme

Web (PWA installable), sur téléphone d'abord : on scanne ses livres là où ils sont. Pas de publication sur les stores.

## Le problème

### Le déclencheur

La volonté de faire l'état des lieux d'une bibliothèque familiale, pour repérer les doublons.

### Les douleurs

- Faire l'inventaire de ses livres demande de tout ressaisir à la main.
- Sans base de ses livres, on ne sait pas ce qu'on a en double, ni où un livre est rangé.
- Sans base de ses livres, on oublie de noter les prêts, et on ne sait plus quel livre est chez qui.

### Pourquoi maintenant

Il n'y a pas d'urgence. C'est un prototype d'exploration et de portfolio.

## Ce que les gens font aujourd'hui

- **Les gestionnaires de bibliothèque comme Babelio** : la saisie se fait livre par livre. Il n'existe pas d'inventaire d'une étagère entière à partir d'une photo (à vérifier, voir les questions ouvertes).
- **Les autres alternatives** (applis d'inventaire, tableur, ne rien faire) : à définir.

## Cibles et personas

Toute personne qui veut faire l'état des lieux des livres qu'elle a chez elle, et Hortense en premier.

**1. La personne qui veut y voir clair dans sa bibliothèque**
- **Situation :** elle a beaucoup de livres chez elle.
- **Besoin :** savoir ce qu'elle possède, repérer ses doublons et savoir où sont ses livres. Plus tard, elle voudra aussi l'état de chaque livre.
- **Frein :** la saisie livre par livre est trop longue.

**2. La personne qui prête et emprunte des livres**
- **Situation :** elle prête des livres à ses proches et en emprunte.
- **Besoin :** savoir quel livre est prêté à qui, et quel livre lui a été prêté par qui.
- **Frein :** sans base de ses livres, elle oublie de noter les prêts.

**Pas visés :**
- les bibliothèques publiques et les libraires : leurs besoins sont professionnels ;
- le réseau social de lecteurs (notes, critiques) : c'est déjà le terrain de Babelio.

## Solution retenue

Trois blocs (DEC-11). La V1 réunit les deux premiers.

1. **Ajouter un livre, un par un (V1) :** on scanne le code-barres du livre, ou on tape son ISBN. Une fonction serveur cherche sa fiche à la BnF, puis dans Inventaire, puis dans Open Library (DEC-06). On voit la fiche, on la corrige si besoin, et on la confirme : le livre entre dans la bibliothèque. Si aucune source ne connaît l'ISBN, ou si le livre n'en a pas, on photographie sa couverture et une IA en lit le titre, l'auteur et l'éditeur (DEC-12) ; sinon, on le saisit à la main. L'appli prévient si on a déjà ce livre, sans bloquer.
2. **Gérer sa liste (V1) :** on voit ses livres, on les cherche et on les trie, on modifie ou on supprime un livre. On note où il est rangé et s'il est prêté.
3. **Ajouter en masse (V2) :** on photographie une étagère ; une IA lit les tranches, le catalogue de la BnF confirme chaque livre, et on valide la liste d'un geste (DEC-27). Les tests sont dans [`EXPLORATION.md`](EXPLORATION.md).

**Positionnement :** on ne tape pas sa bibliothèque livre par livre. On la scanne, puis, en V2, on la photographie étagère par étagère.

## Objectifs

- **Pour l'utilisateur :** inventorier sa bibliothèque sans taper les livres un par un, et savoir à tout moment ce qu'il a, où c'est rangé et à qui il l'a prêté.

## KPI de la V1

| KPI | Cible | Échéance | Mesure (outil, événement) |
|---|---|---|---|
| Fiches trouvées : livres dont au moins un champ vient d'une source / livres ajoutés par scan | au moins 90 % | première version de l'app (date à définir) | source de chaque champ dans la table `livres` (RM-08) |
| Erreurs et manques : pour chaque source et chaque champ (titre, auteur, éditeur, année, couverture), la part des fiches corrigées et la part des fiches incomplètes | titre ou auteur corrigé dans au plus 5 % des fiches ; les autres champs sont suivis sans cible | première version de l'app (date à définir) | colonnes des champs corrigés et manquants de la table `livres` (RM-08) ; comparaison des sources par `scripts/test-isbn.mjs` (DEC-25) |
| Temps d'ajout : de l'ouverture de la caméra à l'ISBN ou à la photo (capture), puis à la fiche affichée | suivis sans cible | première version de l'app (date à définir) | colonnes `duree_capture_ms` et `duree_fiche_ms` de la table `livres`, lues par `supabase/mesures.sql` (DEC-25) |

**Métrique d'activation :** le premier livre scanné entre dans la bibliothèque. PostHog la mesure par l'événement `livre_ajoute` (propriété `premier`), avec les entonnoirs d'ajout et la rétention (DEC-32) ; d'ici sa mise en place, on la compte à la main.

## User stories

### Socle

**US-01 · Se connecter.** En tant que personne qui veut y voir clair dans sa bibliothèque, je veux me connecter, pour retrouver ma collection sur n'importe quel appareil.
- Critères d'acceptation : la connexion se fait par e-mail et mot de passe. Un compte correspond à une bibliothèque. Chaque utilisateur ne voit que ses propres livres (RM-06). Un mot de passe oublié se remplace par un lien reçu par e-mail (DEC-24).

### Bloc 1 : ajouter un livre

**US-02 · Scanner un livre.** En tant que personne qui veut y voir clair dans sa bibliothèque, je veux scanner le code-barres d'un livre, pour l'ajouter sans le taper.
- Critères d'acceptation : la caméra lit le code-barres ISBN. On peut aussi taper l'ISBN. L'appli cherche la fiche (RM-09) et affiche le titre, l'auteur, la couverture, l'éditeur et l'année de l'édition. Un champ que la source ne donne pas reste vide, il n'est jamais deviné.

**US-03 · Confirmer la fiche.** En tant que personne qui veut y voir clair dans sa bibliothèque, je veux corriger la fiche avant de la confirmer, pour que ma collection soit juste.
- Critères d'acceptation : on peut modifier chaque champ, et renseigner le lieu et le prêt. Rien n'est enregistré avant la confirmation (RM-04). L'enregistrement garde la source, les champs corrigés et les champs manquants (RM-08).

**US-04 · Être prévenu d'un doublon.** En tant que personne qui veut y voir clair dans sa bibliothèque, je veux être prévenu quand j'ajoute un livre que j'ai déjà, pour savoir ce que j'ai en double.
- Critères d'acceptation : à la confirmation, un doublon (RM-01) est signalé, avec l'année de l'édition qu'on possède déjà quand elle diffère. On peut toujours ajouter le livre.

**US-06 · Ajouter un livre sans ISBN connu.** En tant que personne qui veut y voir clair dans sa bibliothèque, je veux ajouter un livre dont l'ISBN est introuvable ou absent, pour qu'il entre quand même dans ma collection.
- Critères d'acceptation : sans ISBN, on photographie d'abord la couverture ; le titre, l'auteur et l'éditeur qu'on y lit remplissent la fiche, avec la source `ia` (DEC-12). Ce qui n'est pas lu reste vide. La couverture est détourée sur la photo et devient l'image du livre (DEC-14) ; si le détourage échoue, une image est cherchée dans les catalogues avec ce qui a été lu (DEC-13). On peut aussi tout saisir à la main : la source est alors `manuel` (RM-08). La photo d'origine n'est gardée nulle part.

### Bloc 3 : ajouter en masse (V2)

**US-12 · Ajouter une étagère d'un coup.** En tant que personne qui a beaucoup de livres, je veux photographier une étagère et valider la liste des livres reconnus, pour ne pas les scanner un par un.
- Critères d'acceptation : les livres de l'étagère principale sont comptés (RM-07), chacun numéroté et cadré sur la photo. Chaque livre lisible est cherché au catalogue ; ceux qu'on n'y trouve pas, ceux qui ont un autre auteur au catalogue et les doublons (RM-01) sont à vérifier et décochés. Rien n'entre sans la validation (RM-04). Un livre illisible est compté, puis scanné à part. Le lieu, s'il est donné, vaut pour tous les livres de la photo. La photo n'est gardée nulle part (RM-05).

### Bloc 2 : gérer sa liste

**US-07 · Voir sa bibliothèque.** En tant que personne qui veut y voir clair dans sa bibliothèque, je veux voir la liste de mes livres, pour savoir ce que je possède.
- Critères d'acceptation : chaque livre affiche sa couverture, son titre, son auteur et son année d'édition, et son lieu et son prêt quand ils sont renseignés. La première fois, la liste vide propose de scanner un premier livre, ou de photographier la couverture d'un livre sans code-barres.

**US-10 · Chercher et trier.** En tant que personne qui a beaucoup de livres, je veux chercher et trier ma liste, pour retrouver un livre vite.
- Critères d'acceptation : on cherche un livre par son titre ou son auteur ; la recherche ignore les majuscules et les accents. On trie la liste par titre, par nom d'auteur ou par date d'ajout. On filtre par prêt (non prêté, prêté à, prêté par), par personne et par lieu (DEC-23) ; on n'affiche que les livres en double (RM-01) ou que ceux sans ISBN (DEC-45).

**US-08 · Modifier un livre.** En tant que personne qui veut y voir clair dans sa bibliothèque, je veux modifier un livre déjà enregistré, pour corriger une erreur ou noter un changement.
- Critères d'acceptation : depuis la fiche du livre, on modifie le titre, l'auteur, l'éditeur, l'année, le lieu et le prêt ; la couverture se reprend en photo ou se retire (DEC-17). Un champ de la fiche modifié prend la source `manuel` (RM-08). À une fiche incomplète, « Compléter la fiche » propose les éditions du catalogue, ou le scan et l'ISBN saisi : les champs vides sont remplis, ceux qui sont là sont gardés (DEC-39).

**US-09 · Supprimer un livre.** En tant que personne qui veut y voir clair dans sa bibliothèque, je veux retirer un livre de ma collection, pour qu'elle reste juste quand je m'en sépare.
- Critères d'acceptation : depuis la fiche du livre, la suppression demande une confirmation ; « Annuler » ne change rien, et la confirmation efface le livre et sa couverture détourée (RM-12).

**US-11 · Noter où un livre est rangé.** En tant que personne qui veut y voir clair dans sa bibliothèque, je veux noter où chaque livre est rangé, pour le retrouver chez moi.
- Critères d'acceptation : le lieu est un texte libre et facultatif (RM-11), renseigné à l'ajout ou plus tard. Les lieux déjà saisis sont proposés pendant la saisie (DEC-22).

**US-05 · Noter un prêt.** En tant que personne qui prête et emprunte des livres, je veux noter qu'un livre est prêté à quelqu'un, ou prêté par quelqu'un, pour savoir où il est.
- Critères d'acceptation : à l'ajout ou depuis la fiche du livre, on choisit « prêté à » ou « prêté par » et on saisit le nom de la personne ; les noms déjà saisis sont proposés (DEC-22). Le prêt se retire en un geste. Le livre reste dans la collection (RM-03).

## Règles métier

- **RM-01 :** deux livres sont des doublons s'ils ont le même titre et le même auteur. La comparaison ignore les majuscules et les accents. Un doublon est signalé, jamais bloqué. Si les années d'édition diffèrent, le message le dit.
- **RM-02 :** l'éditeur et l'édition sont des informations secondaires. Ils n'entrent pas dans la détection des doublons.
- **RM-03 :** le prêt est un statut du livre : « prêté à <nom> », « prêté par <nom> », ou vide. Le nom est un texte libre, demandé seulement quand un prêt est choisi. Le livre reste dans la collection. Il n'y a pas de notion de retard, ni de date limite, ni de relance.
- **RM-04 :** rien n'entre dans la collection sans la validation de l'utilisateur.
- **RM-05 :** la photo d'une étagère n'est rangée nulle part : elle part à l'IA, reste sur le téléphone le temps de la validation, puis disparaît (DEC-27).
- **RM-07 :** règle du comptage sur la photo d'étagère, dans [`EXPLORATION.md`](EXPLORATION.md).
- **RM-06 :** chaque utilisateur ne voit et ne modifie que ses propres livres.
- **RM-08 :** chaque livre enregistré garde, pour chaque champ de la fiche, la source qui l'a donné (`bnf`, `inventaire`, `openlibrary`, `ia` pour ce qui est lu sur la photo de la couverture, `photo` pour la couverture détourée, ou `manuel`). Il garde aussi les champs qu'aucune source n'a donnés et que l'utilisateur a remplis, et les champs donnés qu'il a modifiés. Le lieu et le prêt ne sont pas mesurés : ils sont toujours saisis.
- **RM-09 :** la fiche d'un ISBN est cherchée à la BnF, puis dans Inventaire, puis dans Open Library. Chaque champ, couverture comprise, vient de la première source qui le donne. Si aucune source ne connaît l'ISBN, il est introuvable et on propose la saisie à la main. Un ISBN trouvé est gardé en cache, pour ne jamais interroger une source deux fois pour le même livre.
- **RM-10 :** l'année affichée est l'année de l'édition qui correspond à l'ISBN, pas celle de l'impression de l'exemplaire. Elle est optionnelle et modifiable comme les autres champs ; elle sert surtout au message de doublon (RM-01). Quand la BnF ne répond pas à temps, elle peut venir d'une autre source et différer (DEC-09).
- **RM-11 :** le lieu dit où le livre est rangé (une pièce, une étagère). C'est un texte libre et facultatif.
- **RM-12 :** la suppression d'un livre demande une confirmation. Un livre supprimé ne se récupère pas, et sa couverture détourée est effacée avec lui (DEC-14).

## Hors périmètre

Pour la V1 :
- l'ajout en masse par la photo d'une étagère : c'est la V2 ([`EXPLORATION.md`](EXPLORATION.md)) ;
- l'état du livre (neuf, bon, abîmé) : prévu pour plus tard ;
- l'inventaire d'objets autres que les livres : c'était l'idée de départ, mise de côté (DEC-01) ;
- les notes, critiques et fonctions sociales : c'est le terrain de Babelio ;
- les retards, dates et relances de prêt (RM-03).

## Personnalité de marque

- **Traits :** simplicité, efficacité, culture.
- **Émotion visée :** la réassurance. On sait que tout y est, on a gagné du temps, on est serein.
- **Voix :** le vouvoiement, des phrases courtes.
- **Mots privilégiés :** bibliothèque, collection, livre.
- **Mots bannis :** ouvrage (le détail est dans le lexique de [`PARCOURS.md`](PARCOURS.md)).

## Antiréférences

- **Le fouillis :** il contredit la réassurance, car on ne voit plus si tout y est.

## Principes produit

- **Pas de saisie inutile :** on ne fait jamais taper ce qu'un scan ou une photo peut donner.
- **Seulement ce qui sert :** une information n'est montrée que si elle sert. L'éditeur et l'édition restent secondaires.
- **L'utilisateur garde la main :** rien n'entre dans la collection sans sa validation, pour qu'il puisse avoir confiance.

## Questions ouvertes

- Le nom définitif du produit (« Mes livres » est provisoire) : tout le projet.
- Les alternatives autres que Babelio (applis d'inventaire, tableur), et la vérification que Babelio n'inventorie pas à partir d'une photo d'étagère : « Ce que les gens font aujourd'hui ».
- La date d'échéance des KPI : « KPI de la V1 ».
