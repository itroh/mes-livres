# Backlog : Mes livres

Le seul backlog du projet, en kanban : Now (en cours), Next (la suite, priorisée), Later (plus tard ou à trancher). Une tâche terminée quitte la liste ; ce qui reste vrai après elle va dans le fichier concerné ou dans [`DECISION.md`](DECISION.md).

Dernière revue : 2026-12-17

## Now

- **La saisie à la main (US-06).** Fait quand : un ISBN introuvable mène à un livre enregistré avec la source `manuel`.

## Next

1. **La fiche d'un livre (US-08, US-09) :** modifier un livre enregistré, ou le supprimer après confirmation (RM-12), avec sa couverture détourée dans Supabase Storage (DEC-14). Fait quand : une correction ou une suppression se voit dans la liste.
2. **Le lieu et le prêt (US-11, US-05) :** deux champs facultatifs, à l'ajout et sur la fiche (RM-11, RM-03). Change le modèle de données : colonnes à faire valider par Hortense. Fait quand : la liste montre où un livre est rangé et à qui il est prêté.
3. **Chercher et trier (US-10) :** par titre ou auteur, sans tenir compte des majuscules ni des accents ; tri par titre, auteur ou date d'ajout. Fait quand : on retrouve un livre dans la liste en quelques lettres.
4. **Le mot de passe oublié (US-01) :** un lien de réinitialisation par e-mail, qui ramène dans l'appli pour choisir un nouveau mot de passe. Fait quand : on retrouve l'accès à son compte sans aide.
5. **Le design, appliqué (DEC-15) :** reprendre la direction « Outil net » de `DESIGN.md` dans `src/`, en commençant par la bibliothèque ; dessiner les écrans qui manquent (fiche à confirmer, fiche d'un livre, connexion, attente, erreur) ; créer l'icône de l'appli. L'icône manque au manifeste : sans elle, le téléphone ne propose pas d'installer la PWA. Fait quand : chaque écran suit `DESIGN.md` et l'appli s'installe sur l'écran d'accueil.
6. **La mesure des sources (H3) :** une requête Supabase qui calcule les KPI de la V1. Fait quand : les taux s'affichent pour chaque source et chaque champ.

## Later

- **V2, l'ajout en masse :** photographier une étagère, et une IA reconnaît les livres. À dégrossir : voir [`EXPLORATION.md`](EXPLORATION.md).
- Un service d'envoi d'e-mails dédié (Resend, offre gratuite) avant d'ouvrir l'appli à d'autres personnes : l'envoi par défaut de Supabase est limité à quelques messages par heure.
- La connexion avec Google.
- Compléter un livre lu sur sa couverture (année, éditeur manquant) par une recherche dans les catalogues, en prenant garde à ne pas proposer une autre édition (DEC-12). La recherche existe déjà pour l'image (DEC-13, `couvertureParTexte`).
- Noter l'état d'un livre : neuf, bon ou abîmé.
- Inventaire d'objets génériques, l'idée de départ (DEC-01).
- Choisir le nom définitif.
