# Parcours : Mes livres

Ce fichier décrit les étapes, les écrans et les mots de l'interface. Une étape qui change de but, de ce qu'elle demande ou de ce qu'elle rend passe par une entrée de [`DECISION.md`](DECISION.md).

## La promesse d'écran

**Votre bibliothèque, sans rien saisir.**

## Les règles du jeu

- **Le scan d'abord.** On ne demande jamais de taper ce qu'un code-barres peut donner. La saisie à la main n'est qu'un secours.
- **Rien sans validation.** La fiche trouvée reste une proposition tant que l'utilisateur ne l'a pas confirmée.
- **L'inconnu se montre.** Un champ que la source ne donne pas reste vide, jamais deviné. Un ISBN introuvable est annoncé comme tel.
- **Prévenir, jamais bloquer.** Un doublon est signalé, et on peut toujours ajouter le livre.
- **Une saisie courte.** Le lieu et le prêt sont facultatifs : on les note à l'ajout ou plus tard.
- **Pas de fouillis.** Le titre et l'auteur d'abord. L'éditeur et l'édition restent en retrait.
- **Le retour ramène à la liste.** Le retour du téléphone ferme la fiche ou l'ajout, comme leur croix ; depuis la liste, il quitte l'appli (DEC-31).

## Vue d'ensemble

```
① Se connecter  →  ② Voir sa bibliothèque  →  ③ Scanner un livre  →  ④ Confirmer la fiche  →  ②
                         │                              ↓ ISBN introuvable
                         │                      ⑤ Saisir le livre à la main  →  ②
                         ├─ « Une étagère »  →  ⑦ Photographier une étagère  →  ②
                         ↓ un livre de la liste
                 ⑥ La fiche d'un livre (modifier, supprimer)  →  ②
```

La bibliothèque est l'écran d'accueil. On y revient après chaque ajout, modification ou suppression. La navigation détaillée (onglets, retours) est à définir.

## ① Se connecter

- **But :** retrouver sa collection.
- **On demande :** l'adresse e-mail et le mot de passe. L'inscription est fermée : seuls les comptes existants se connectent (DEC-30). « Mot de passe oublié ? » demande l'e-mail et envoie un lien (« Recevoir le lien ») ; ce lien ramène sur « Nouveau mot de passe », puis dans la bibliothèque. Un lien expiré : « Ce lien n'est plus valable. Demandez-en un nouveau. » (DEC-24).
- **On renvoie :** la bibliothèque.
- **Mots bannis :** à définir.
- **Sortie :** vers ②, une fois connecté.
- **User stories :** US-01.

## ② Voir sa bibliothèque

- **But :** savoir ce qu'on possède.
- **On demande :** au besoin, par la loupe, un titre ou un auteur à chercher ; par le filtre, l'ordre de tri (titre, auteur, date d'ajout), puis le prêt, la personne et le lieu (DEC-23), et « Afficher » : tous, en double ou sans ISBN (DEC-45) ; en double, les exemplaires d'un même livre se suivent, sous « N titres en double ». Une fois refermés, ils restent sous l'aplat en pastilles, qu'on retire d'un geste ; le compte devient « 2 livres sur 4 ». Rien ne correspond : « Aucun livre ne correspond à « … ». » (ou « … à ces filtres. »), avec « Effacer la recherche » ou « Tout effacer ».
- **On renvoie :** la liste des livres, avec pour chacun sa couverture, son titre, son auteur et son année d'édition, et son lieu et son prêt quand ils sont renseignés. Vide à l'ouverture de l'appli, la liste laisse place à l'ajout, ouvert seul sur l'étagère (⑦, DEC-47) ; fermé, la liste vide dit « Photographiez une étagère, ou ajoutez un livre. », avec « Ajouter des livres ».
- **Mots bannis :** à définir.
- **Sortie :** vers ③ (ajouter un livre) ou vers ⑥ (un livre de la liste). Le pictogramme du compte ouvre une feuille avec l'adresse de connexion et « Me déconnecter » (DEC-19).
- **User stories :** US-07, US-10.

## ③ Scanner un livre

- **But :** trouver la fiche d'un livre sans la taper.
- **On demande :** le code-barres du livre devant la caméra, ou l'ISBN tapé à la main si la lecture échoue.
- **On renvoie :** une attente pendant la recherche (RM-09), puis la fiche trouvée.
- **Mots bannis :** à définir.
- **Sortie :** vers ④ si une fiche est trouvée. Si l'ISBN est introuvable, on le dit et on propose ⑤, avec l'ISBN déjà rempli. Un livre sans ISBN passe directement en ⑤ (« Mon livre n'a pas d'ISBN »).
- **User stories :** US-02.

## ④ Confirmer la fiche

- **But :** avoir une fiche juste avant de l'enregistrer.
- **On demande :** les corrections éventuelles, le lieu et le prêt si on veut les noter, puis la confirmation.
- **On renvoie :** le titre, l'auteur, la couverture, l'éditeur et l'« Année de l'édition » (RM-10). Les champs vides le restent, et tous sont modifiables. Si le livre est déjà dans la bibliothèque (RM-01), un avertissement le dit en haut, sous la couverture (DEC-33), et le bouton devient « Ajouter quand même » :
  - même année d'édition : « Déjà dans votre bibliothèque » puis « Vous pouvez l'ajouter quand même. » ;
  - autre année : « Édition 2012 déjà présente » puis « Vous pouvez ajouter celle de 2019. ». Le titre tient sur une ligne (DEC-34).
- **Mots bannis :** à définir.
- **Sortie :** vers ② après la confirmation, ou par « Annuler », sous le bouton d'ajout (DEC-33), comme par la croix. L'enregistrement garde la source, les champs corrigés et les champs manquants (RM-08).
- **User stories :** US-03, US-04.

## ⑤ Saisir le livre à la main

- **But :** ajouter un livre que les sources ne connaissent pas, ou qui n'a pas d'ISBN.
- **On demande :** sans ISBN, d'abord la couverture, cadrée dans la vue caméra (« Prendre la photo », ou une photo si la caméra ne démarre pas) ; le titre, l'auteur et l'éditeur lus remplissent la fiche (DEC-12). Sinon, ou en secours (« Saisir le livre sans photo »), le titre, l'auteur, l'éditeur et l'année. Puis, si on veut, le lieu et le prêt.
- **On renvoie :** la fiche à vérifier, avec ce qui a été lu et la couverture détourée (DEC-14), ou rien ; si le titre n'a pas pu être lu, on le dit. Puis la même vérification des doublons qu'en ④.
- **Mots bannis :** à définir.
- **Sortie :** vers ② après la confirmation.
- **User stories :** US-06, US-04.

## ⑥ La fiche d'un livre

- **But :** corriger un livre, noter où il est et à qui il est prêté, ou le retirer.
- **On renvoie :** la couverture, le titre, l'auteur, l'éditeur, l'« Année de l'édition », puis en retrait l'ISBN et la date d'ajout ; un autre exemplaire du même livre (RM-01), avec « Voir cet exemplaire » (DEC-17). Avant l'ISBN, le « Lieu » (« Non renseigné » s'il est vide) et le « Prêt » (sa pastille, ou « Non prêté ») (DEC-22).
- **On demande :** le crayon, « Modifier le livre » (DEC-18) : la couverture (« Reprendre la photo », cadrée puis « Prendre la photo », détourée comme à l'ajout, ou « Retirer la couverture »), le titre, l'auteur, l'éditeur, l'année, le lieu (RM-11), le prêt (RM-03), puis « Enregistrer ». Le prêt : « Non prêté », « Prêté à » ou « Prêté par », puis « À qui ? » ou « Par qui ? » ; les lieux et les noms déjà saisis sont proposés (DEC-22). Les mêmes champs suivent la fiche trouvée, à l'ajout. S'il manque quelque chose, une note en haut de la fiche le dit (« Il manque l'année de l'édition et l'ISBN. Le catalogue peut aider à les retrouver. ») avec « Compléter la fiche » (DEC-39) : les éditions du catalogue trouvées avec le titre, l'auteur et l'éditeur, on touche la sienne ; sinon « Scanner ou saisir l'ISBN », la caméra et « Ou saisissez l'ISBN » sur le même écran ; puis une feuille « La fiche gagne » (les champs vides remplis, ce qui est là gardé, l'écart dit) et « Compléter la fiche ». Ou la corbeille : une feuille demande « Supprimer « titre » de votre bibliothèque ? », avec « Supprimer définitivement » ou « Annuler », qui ne change rien (RM-12).
- **Mots bannis :** à définir.
- **Sortie :** l'enregistrement revient à la fiche, à jour ; la suppression et « Ma bibliothèque » reviennent à ②.
- **User stories :** US-08, US-09, US-11, US-05.

## ⑦ Photographier une étagère

- **But :** ajouter tous les livres d'une étagère d'un coup (DEC-27).
- **On demande :** sur « Ajouter un livre », le segment « Une étagère », choisi d'emblée quand la bibliothèque est vide, avec « Votre bibliothèque est vide. Commencez par une étagère : les livres seront reconnus sur la photo. » (DEC-47) ; le « Lieu de ces livres » (« Pour tous les livres de la photo. Facultatif. »), puis « Prendre la photo » (« Une étagère à la fois, entière dans le cadre, prise de face. »). Pendant la lecture : « Lecture de l'étagère… », puis « Vérification des livres au catalogue… », avec « Cela prend une vingtaine de secondes. Rien n'est ajouté sans votre accord. » et « Annuler ».
- **On renvoie :** « N livres sur la photo », le lieu (« Modifier »), la photo qui cadre le livre touché ; « À vérifier » (décochés, avec la raison : « Introuvable au catalogue : vérifiez le titre. », « Au catalogue, ce titre est de … : vérifiez l'auteur. », « Seule la série est lisible : vérifiez de quel tome il s'agit. », « Déjà dans votre bibliothèque. »), « Reconnus » (cochés, chacun avec sa couverture, qui arrive après la liste, ou le cadre en pointillé s'il n'en a pas, DEC-38), « Illisibles » (« Vous les scannerez après l'ajout. »), et « Ajouter N livres ». Après l'ajout, « N livres ajoutés », « Il reste N livres à scanner. », chaque illisible à sa place sur la photo avec « Scanner ce livre », et « Plus tard ».
- **Mots bannis :** à définir.
- **Sortie :** « Scanner ce livre » ouvre ③ avec le lieu déjà rempli, puis revient à la liste des livres à scanner ; « Plus tard », « Terminer » ou la croix reviennent à ②. La croix de la liste demande « Reprendre la photo ? » (« La liste des livres lus sur cette photo sera effacée. »), puis reprend la photo (DEC-30).
- **User stories :** US-12.

## Les écrans

| Écran | Adresse ou nom technique | Étapes servies | Fichier |
|---|---|---|---|
| Connexion | à définir | ① | `src/Connexion.svelte` |
| Bibliothèque (accueil) | à définir | ② | `src/Bibliotheque.svelte` |
| Scan et confirmation | à définir | ③, ④ (et ⑤ quand l'ISBN est introuvable) | `src/Ajout.svelte`, `src/Scanner.svelte` (caméra) |
| Saisie à la main | à définir | ⑤ | `src/Ajout.svelte` (la même fiche), `src/Couverture.svelte` (caméra de la couverture) |
| Fiche d'un livre | à définir | ⑥ | `src/FicheLivre.svelte` |
| Compléter la fiche | à définir | ⑥ (DEC-39) | `src/Completer.svelte` (dans `src/FicheLivre.svelte`) |
| Photo d'une étagère | à définir | ⑦ | `src/Etagere.svelte` (dans `src/Ajout.svelte`) |

## Ce qui n'est pas dans le parcours, volontairement

- L'état du livre, les dates et relances de prêt : voir « Hors périmètre » dans [`PRODUCT.md`](PRODUCT.md).
- Les notes et critiques : voir DEC-01.

## À tester avec de vrais utilisateurs

- Le scan du code-barres dans une pièce mal éclairée, sur un livre ancien ou abîmé : combien d'ISBN faut-il taper à la main ?
- La part des fiches qu'on corrige avant de confirmer (RM-08).

## Lexique

| On dit | On ne dit jamais |
|---|---|
| livre | ouvrage |
| bibliothèque, collection | à définir |
| scanner (le code-barres) | à définir |
| lieu (« Une pièce, une étagère. ») | à définir |
| photographier (l'étagère) | à définir |
| à vérifier (un livre reconnu dont on doute) | à définir |
| illisible (un livre dont la tranche ne se lit pas) | à définir |
| prêté à, prêté par, non prêté | en retard |
