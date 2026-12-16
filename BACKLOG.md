# Backlog : Mes livres

Le seul backlog du projet, en kanban : Now (en cours), Next (la suite, priorisée), Later (plus tard ou à trancher). Une tâche terminée quitte la liste ; ce qui reste vrai après elle va dans le fichier concerné ou dans [`DECISION.md`](DECISION.md).

Dernière revue : 2026-12-16

## Now

- **Tester l'IA multimodale dans l'appli Claude (H1, DEC-02) :** photographier 3 ou 4 étagères dans l'appli Claude du téléphone, avec la consigne ci-dessous, puis comparer chaque réponse avec la vraie étagère. Fait quand : le taux de comptage et le taux d'identification complète sont mesurés et notés dans une entrée DEC, avec le choix de la solution de production.

  La consigne :
  ```
  Tu inventories des livres à partir d'une photo d'étagère.
  Règles :
  - Ne compte que les livres de l'étagère principale, celle qui est entièrement visible. Ignore les étagères coupées en haut ou en bas de la photo.
  - Ignore tout ce qui n'est pas un livre (objets, magazines, cadres, papiers).
  - Un livre dont tu ne lis pas le titre est quand même compté, avec le titre « illisible ». N'invente rien.
  Réponds uniquement par :
  1. Le nombre de livres comptés.
  2. Un tableau, de gauche à droite : n°, titre, auteur, éditeur (vide si tu ne le lis pas).
  ```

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
