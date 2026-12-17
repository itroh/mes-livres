# Backlog : Mes livres

Le seul backlog du projet, en kanban : Now (en cours), Next (la suite, priorisée), Later (plus tard ou à trancher). Une tâche terminée quitte la liste ; ce qui reste vrai après elle va dans le fichier concerné ou dans [`DECISION.md`](DECISION.md).

Dernière revue : 2026-12-17

## Now

- **Le design, appliqué (DEC-15, DEC-19) :** l'aplat sur tous les écrans, d'après `maquettes/harmonisation.html` : la liste et son en-tête, l'ajout d'un livre, le livre trouvé à confirmer (faits) et la connexion (faite, à valider sur le téléphone) ; l'icône, provisoire (DEC-20, à vérifier : l'appli s'installe sur le téléphone) ; reste à dessiner l'attente et l'erreur. Fait quand : chaque écran suit `DESIGN.md` et l'appli s'installe sur le téléphone.

## Next

1. **Le lieu et le prêt (US-11, US-05) :** deux champs facultatifs, à l'ajout et sur la fiche (RM-11, RM-03). Change le modèle de données : colonnes à faire valider par Hortense. Fait quand : la liste montre où un livre est rangé et à qui il est prêté.
2. **Chercher et trier (US-10) :** par titre ou auteur, sans tenir compte des majuscules ni des accents ; tri par titre, auteur ou date d'ajout. Fait quand : on retrouve un livre dans la liste en quelques lettres.
3. **Le mot de passe oublié (US-01) :** un lien de réinitialisation par e-mail, qui ramène dans l'appli pour choisir un nouveau mot de passe. Fait quand : on retrouve l'accès à son compte sans aide.
4. **La mesure des sources (H3) :** une requête Supabase qui calcule les KPI de la V1. Fait quand : les taux s'affichent pour chaque source et chaque champ.

## Later

- **V2, l'ajout en masse :** photographier une étagère, et une IA reconnaît les livres. À dégrossir : voir [`EXPLORATION.md`](EXPLORATION.md).
- Un service d'envoi d'e-mails dédié (Resend, offre gratuite) avant d'ouvrir l'appli à d'autres personnes : l'envoi par défaut de Supabase est limité à quelques messages par heure.
- La connexion avec Google.
- Compléter un livre lu sur sa couverture (année, éditeur manquant) par une recherche dans les catalogues, en prenant garde à ne pas proposer une autre édition (DEC-12). La recherche existe déjà pour l'image (DEC-13, `couvertureParTexte`).
- Noter l'état d'un livre : neuf, bon ou abîmé.
- Inventaire d'objets génériques, l'idée de départ (DEC-01).
- **Le nom et l'icône définitifs :** le nom remplace « Mes livres », et l'icône se dessine avec lui (DEC-20). Pistes déjà écartées : `maquettes/icones/`. Pour l'icône, partir des icônes d'applis qu'Hortense aime.
