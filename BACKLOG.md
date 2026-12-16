# Backlog : Mes livres

Le seul backlog du projet, en kanban : Now (en cours), Next (la suite, priorisée), Later (plus tard ou à trancher). Une tâche terminée quitte la liste ; ce qui reste vrai après elle va dans le fichier concerné ou dans [`DECISION.md`](DECISION.md).

Dernière revue : 2026-12-16

## Now

- **Le socle (US-01) :** Svelte, Vite, TypeScript en PWA ; Supabase avec connexion par e-mail et mot de passe, table `livres` et RLS ; publication sur Cloudflare Pages par GitHub Actions. Fait quand : on se connecte depuis le téléphone sur l'URL publiée, et `npm run check` passe.

## Next

1. **La fonction `lookup-isbn` (RM-09) :** une Cloudflare Function, isolée de l'écran de scan. Elle normalise l'ISBN, interroge la BnF (UNIMARC), puis Inventaire, puis Open Library, compose la fiche champ par champ avec la source de chacun, et la met en cache. Elle reprend les lectures de `scripts/test-isbn.mjs`. Il faut d'abord trancher la règle de choix quand la BnF renvoie plusieurs notices. Fait quand : elle rend la bonne fiche, ou « introuvable », sur les ISBN du test.
2. **Scanner et confirmer (US-02, US-03, US-04) :** lecture du code-barres (ZXing), ISBN tapé en secours, fiche à corriger, doublons signalés, enregistrement de la source et des champs corrigés et manquants (RM-08). Fait quand : un livre scanné entre dans la bibliothèque.
3. **La bibliothèque (US-07) :** la liste, avec son état vide. Fait quand : les livres ajoutés s'affichent avec couverture, titre, auteur et année.
4. **La saisie à la main (US-06).** Fait quand : un ISBN introuvable mène à un livre enregistré avec la source `manuel`.
5. **Le mot de passe oublié (US-01) :** un lien de réinitialisation par e-mail, qui ramène dans l'appli pour choisir un nouveau mot de passe. Fait quand : on retrouve l'accès à son compte sans aide.
6. **Le design (DESIGN.md) :** couleurs, polices et icône de l'appli, avec `/hallmark`, à faire valider par Hortense. L'icône manque au manifeste : sans elle, le téléphone ne propose pas d'installer la PWA. Fait quand : DESIGN.md est rempli et l'appli s'installe sur l'écran d'accueil.
7. **La mesure des sources (H3) :** une requête Supabase qui calcule les KPI de la V1. Fait quand : les taux s'affichent pour chaque source et chaque champ.

## Later

- La photo d'étagère analysée par l'IA, la vision à terme (DEC-05) : compter et identifier les livres, marquer sur la photo ceux à scanner, puis ajouter ou corriger un cadre à la main.
- Le prêt (US-05, RM-03).
- Un service d'envoi d'e-mails dédié (Resend, offre gratuite) avant d'ouvrir l'appli à d'autres personnes : l'envoi par défaut de Supabase est limité à quelques messages par heure.
- La connexion avec Google.
- Ajouter un livre à l'unité en photographiant sa couverture.
- Le tri et la recherche dans la bibliothèque, l'édition avancée d'un livre.
- Noter l'emplacement d'un livre (pièce, étagère).
- Noter l'état d'un livre : neuf, bon ou abîmé.
- Inventaire d'objets génériques, l'idée de départ (DEC-01).
- Choisir le nom définitif.
