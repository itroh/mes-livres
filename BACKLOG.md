# Backlog : Mes livres

Le seul backlog du projet, en kanban : Now (en cours), Next (la suite, priorisée), Later (plus tard ou à trancher). Une tâche terminée quitte la liste ; ce qui reste vrai après elle va dans le fichier concerné ou dans [`DECISION.md`](DECISION.md).

Dernière revue : 2026-12-16

## Now

- **Choisir la solution de production (DEC-02, DEC-03) :** une PWA avec une IA multimodale gratuite, ou une page qui tourne dans l'appli Claude. Fait quand : le choix est noté dans une entrée DEC, avec ses compromis (coût, utilisateurs, portfolio), et la carte du socle est précisée.

## Next

1. **Le socle (US-01) :** attend le choix de la solution de production (DEC-02). Si c'est la PWA : Svelte, Vite, TypeScript, Supabase avec connexion par e-mail et RLS, publication sur Cloudflare Pages. Fait quand : on se connecte depuis le téléphone sur l'URL publiée, et `npm run check` passe.
2. **Photo → liste → correction → validation (US-02, US-03) :** fait quand une étagère photographiée devient une collection enregistrée, et que la photo est supprimée (RM-05).
3. **Les doublons (US-04) :** fait quand deux livres de même titre et de même auteur sont signalés dans la bibliothèque (RM-01).
4. **Le prêt (US-05) :** fait quand on peut marquer un livre « prêté à » ou « prêté par » une personne, puis retirer le prêt (RM-03).

## Later

- Ajouter un livre à l'unité en scannant son code-barres ISBN.
- Ajouter un livre à l'unité en photographiant sa couverture.
- Noter l'emplacement d'un livre (pièce, étagère).
- Noter l'état d'un livre : neuf, bon ou abîmé.
- Inventaire d'objets génériques, l'idée de départ (DEC-01).
- Choisir le nom définitif.
