# Backlog : Mes livres

Le seul backlog du projet, en kanban : Now (en cours), Next (la suite, priorisée), Later (plus tard ou à trancher). Une tâche terminée quitte la liste ; ce qui reste vrai après elle va dans le fichier concerné ou dans [`DECISION.md`](DECISION.md).

Dernière revue : 2026-12-29

## Now

Rien en cours.

## Next

- **Un service d'envoi d'e-mails dédié (DEC-46) :** Brevo, offre gratuite, avant d'ouvrir l'appli à d'autres personnes : l'envoi par défaut de Supabase est limité à quelques messages par heure, et ses e-mails restent en anglais : leur texte ne se modifie qu'avec un SMTP à soi (DEC-24). À trancher d'abord : l'adresse d'envoi (un domaine à soi ou une adresse vérifiée).
- **Gérer son compte :** changer son mot de passe ; supprimer son compte, avec ses livres et ses couvertures (Storage), après confirmation. La suppression demande une fonction serveur (clé de service Supabase). À maquetter. À faire avant d'ouvrir l'inscription : chacun doit pouvoir supprimer son compte (RGPD).
- **Ouvrir l'inscription, avec modération :** l'inscription est fermée depuis DEC-30. La rouvrir, mais chaque nouveau compte attend qu'Hortense le valide ; jusque-là, il n'a accès ni à la liste ni à l'IA. À trancher : comment Hortense est prévenue et valide (e-mail, page d'admin, Supabase à la main), ce que voit la personne en attente, et si le refus supprime le compte. Les fonctions serveur devront refuser un compte non validé (`src/lib/session-serveur.ts`), et la RLS aussi. Passe par une décision (modèle de données et parcours), et demande d'abord le service d'e-mails dédié (ci-dessus).
- **Mettre en place PostHog (DEC-32) :** créer le compte (hébergement européen), mettre la clé dans `.env` et les variables GitHub, brancher les événements de DEC-32, puis créer dans PostHog l'activation, l'entonnoir d'ajout ISBN, l'entonnoir de l'étagère et la rétention. Mettre à jour `AGENTS.md` (stack, données personnelles). Ajouter l'adresse de PostHog à `connect-src` dans `public/_headers` (DEC-35), sinon le navigateur bloque ses envois.
- **L'origine d'un livre :** à trancher : garder en base l'origine d'un livre (une colonne `origine` : ISBN, couverture, à la main, étagère), voire le verdict du catalogue, pour retrouver plus tard les livres d'étagère.
- **Exporter sa bibliothèque en CSV :** un fichier à télécharger avec ses livres (titre, auteur, éditeur, année, ISBN, lieu, prêt). À trancher : où placer le bouton, et quelles colonnes garder.

## Later

- **Vignette de la couverture détourée (DEC-36) :** la liste charge la photo détourée en entier (600 px de haut) ; une vignette de 216 px, faite au détourage, l'allégerait. Supabase ne réduit les images qu'en offre payante.
- **La liste lisible hors ligne (DEC-30) :** un service worker qui garde l'enveloppe de l'appli (`index.html`, `/assets/`, le module du scanner) et la dernière liste lue, pour ouvrir l'appli sans réseau. À concevoir : ce qu'on montre hors ligne, ce qu'on désactive (ajout, modification), et à quoi sert l'appli sans réseau (vérifier un doublon en librairie ? retrouver un livre ?). Repoussée par Hortense le 2026-12-18.
- **Écran noir à la sortie de l'appli installée avec Firefox (DEC-31) :** un retour depuis la liste laisse un écran noir. C'est un bogue de Firefox ([1967825](https://bugzilla.mozilla.org/show_bug.cgi?id=1967825)), pas de l'appli ; Hortense le tolère (2026-12-18). À revoir si Firefox le corrige, ou si l'appli est installée depuis Chrome.
- **Comparer les sources (H3, DEC-25) :** quand la bibliothèque compte une centaine de livres, lancer `scripts/test-isbn.mjs` sur ses ISBN et remplir la colonne « juste ? ». Lire aussi les temps d'ajout avec `supabase/mesures.sql`.
- **V2, la suite :** corriger un livre « à vérifier » dans la liste avant l'ajout (aujourd'hui, on le coche tel quel puis on le corrige sur sa fiche) ; toucher un cadre sur la photo pour retrouver sa ligne ; demander confirmation avant d'abandonner une liste lue (la croix reprend la photo)  ; chercher dans Inventaire les BD absentes de la BnF.
- La connexion avec Google.
- Noter l'état d'un livre : neuf, bon ou abîmé.
- Inventaire d'objets génériques, l'idée de départ (DEC-01).
- **Le nom et l'icône définitifs :** le nom remplace « Mes livres », et l'icône se dessine avec lui (DEC-20). Pistes déjà écartées : `maquettes/icones/`. Pour l'icône, partir des icônes d'applis qu'Hortense aime.
