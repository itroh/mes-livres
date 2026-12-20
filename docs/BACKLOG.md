# Backlog : Mes livres

Le seul backlog du projet, en kanban : Now (en cours), Next (la suite, priorisée), Later (plus tard ou à trancher). Une tâche terminée quitte la liste ; ce qui reste vrai après elle va dans le fichier concerné ou dans [`DECISION.md`](DECISION.md).

Dernière revue : 2026-12-18

## Now

- **Fin de la revue (2026-12-18), à faire :**
  - Design : un survol pour `.btn-danger`.

## Next

- **Mettre en place PostHog (DEC-32) :** créer le compte (hébergement européen), mettre la clé dans `.env` et les variables GitHub, brancher les événements de DEC-32, puis créer dans PostHog l'activation, l'entonnoir d'ajout ISBN, l'entonnoir de l'étagère et la rétention. Mettre à jour `AGENTS.md` (stack, données personnelles). Ajouter l'adresse de PostHog à `connect-src` dans `public/_headers` (DEC-35), sinon le navigateur bloque ses envois.
- **Scanner l'ISBN d'une fiche qui n'en a pas (DEC-27) :** un livre ajouté par la photo d'une étagère, sa couverture ou à la main n'a pas d'ISBN, souvent ni année ni couverture, parfois pas d'éditeur. Sur sa fiche, « Compléter la fiche » par le scan du code-barres (ou l'ISBN tapé), qui garde le lieu et le prêt ; autre piste : proposer la notice du catalogue quand l'éditeur lu correspond. À trancher : écraser les champs déjà là ou montrer l'écart. À maquetter.
- **Une couverture pour les livres d'étagère (DEC-38) :** le serveur la trouve déjà (`/api/couvertures`, 88 % des livres confirmés, `docs/EXPLORATION.md`), et `couvrirLivres` (`src/lib/etageres.ts`) la demande en fond ; reste à l'appeler depuis `src/Etagere.svelte` une fois la liste affichée, la vignette dans la liste à valider, et l'enregistrement de la couverture avec sa source (RM-08). À trancher : garder en base l'origine d'un livre (une colonne `origine` : ISBN, couverture, à la main, étagère), voire le verdict du catalogue, pour retrouver plus tard les livres d'étagère.
- **Gérer son compte :** changer son mot de passe ; supprimer son compte, avec ses livres et ses couvertures (Storage), après confirmation. La suppression demande une fonction serveur (clé de service Supabase). À maquetter.
- **Exporter sa bibliothèque en CSV :** un fichier à télécharger avec ses livres (titre, auteur, éditeur, année, ISBN, lieu, prêt). À trancher : où placer le bouton, et quelles colonnes garder.

## Later

- **Vignette de la couverture détourée (DEC-36) :** la liste charge la photo détourée en entier (600 px de haut) ; une vignette de 216 px, faite au détourage, l'allégerait. Supabase ne réduit les images qu'en offre payante.
- **La liste lisible hors ligne (DEC-30) :** un service worker qui garde l'enveloppe de l'appli (`index.html`, `/assets/`, le module du scanner) et la dernière liste lue, pour ouvrir l'appli sans réseau. À concevoir : ce qu'on montre hors ligne, ce qu'on désactive (ajout, modification), et à quoi sert l'appli sans réseau (vérifier un doublon en librairie ? retrouver un livre ?). Repoussée par Hortense le 2026-12-18.
- **Écran noir à la sortie de l'appli installée avec Firefox (DEC-31) :** un retour depuis la liste laisse un écran noir. C'est un bogue de Firefox ([1967825](https://bugzilla.mozilla.org/show_bug.cgi?id=1967825)), pas de l'appli ; Hortense le tolère (2026-12-18). À revoir si Firefox le corrige, ou si l'appli est installée depuis Chrome.
- **Comparer les sources (H3, DEC-25) :** quand la bibliothèque compte une centaine de livres, lancer `scripts/test-isbn.mjs` sur ses ISBN et remplir la colonne « juste ? ». Lire aussi les temps d'ajout avec `supabase/mesures.sql`.
- **V2, la suite :** corriger un livre « à vérifier » dans la liste avant l'ajout (aujourd'hui, on le coche tel quel puis on le corrige sur sa fiche) ; toucher un cadre sur la photo pour retrouver sa ligne ; demander confirmation avant d'abandonner une liste lue (la croix reprend la photo)  ; chercher dans Inventaire les BD absentes de la BnF.
- Un service d'envoi d'e-mails dédié (Resend, offre gratuite) avant d'ouvrir l'appli à d'autres personnes : l'envoi par défaut de Supabase est limité à quelques messages par heure, et ses e-mails restent en anglais : leur texte ne se modifie qu'avec un SMTP à soi (DEC-24).
- La connexion avec Google.
- Compléter un livre lu sur sa couverture (année, éditeur manquant) par une recherche dans les catalogues, en prenant garde à ne pas proposer une autre édition (DEC-12). La recherche existe déjà pour l'image (DEC-13, `couvertureParTexte`).
- Noter l'état d'un livre : neuf, bon ou abîmé.
- Inventaire d'objets génériques, l'idée de départ (DEC-01).
- **Le nom et l'icône définitifs :** le nom remplace « Mes livres », et l'icône se dessine avec lui (DEC-20). Pistes déjà écartées : `maquettes/icones/`. Pour l'icône, partir des icônes d'applis qu'Hortense aime.
