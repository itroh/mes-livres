# Backlog : Mes livres

Le seul backlog du projet, en kanban : Now (en cours), Next (la suite, priorisée), Later (plus tard ou à trancher). Une tâche terminée quitte la liste ; ce qui reste vrai après elle va dans le fichier concerné ou dans [`DECISION.md`](DECISION.md).

Dernière revue : 2026-12-18

## Now

- **V2, la recette de l'ajout par étagère (DEC-27) :** l'essayer sur le téléphone avec quelques étagères, une fois publié ; surveiller le temps de lecture et les livres « à vérifier » à tort.

## Next

- (vide : à remplir avec Hortense)

## Later

- **Comparer les sources (H3, DEC-25) :** quand la bibliothèque compte une centaine de livres, lancer `scripts/test-isbn.mjs` sur ses ISBN et remplir la colonne « juste ? ». Lire aussi les temps d'ajout avec `supabase/mesures.sql`.
- **V2, la suite :** corriger un livre « à vérifier » dans la liste avant l'ajout (aujourd'hui, on le coche tel quel puis on le corrige sur sa fiche) ; toucher un cadre sur la photo pour retrouver sa ligne ; demander confirmation avant d'abandonner une liste lue (la croix reprend la photo) ; garder l'ISBN et l'année du catalogue quand l'éditeur lu correspond ; chercher dans Inventaire les BD absentes de la BnF.
- Un service d'envoi d'e-mails dédié (Resend, offre gratuite) avant d'ouvrir l'appli à d'autres personnes : l'envoi par défaut de Supabase est limité à quelques messages par heure, et ses e-mails restent en anglais : leur texte ne se modifie qu'avec un SMTP à soi (DEC-24).
- La connexion avec Google.
- Compléter un livre lu sur sa couverture (année, éditeur manquant) par une recherche dans les catalogues, en prenant garde à ne pas proposer une autre édition (DEC-12). La recherche existe déjà pour l'image (DEC-13, `couvertureParTexte`).
- Noter l'état d'un livre : neuf, bon ou abîmé.
- Inventaire d'objets génériques, l'idée de départ (DEC-01).
- **Le nom et l'icône définitifs :** le nom remplace « Mes livres », et l'icône se dessine avec lui (DEC-20). Pistes déjà écartées : `maquettes/icones/`. Pour l'icône, partir des icônes d'applis qu'Hortense aime.
