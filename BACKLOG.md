# Backlog : Mes livres

Le seul backlog du projet, en kanban : Now (en cours), Next (la suite, priorisée), Later (plus tard ou à trancher). Une tâche terminée quitte la liste ; ce qui reste vrai après elle va dans le fichier concerné ou dans [`DECISION.md`](DECISION.md).

Dernière revue : 2026-12-16

## Now

- **Tester l'OCR sur le jeu de test (H1, H2, DEC-01) :** un petit script, sans interface, envoie les 5 photos d'étagères à Google Cloud Vision, puis cherche le texte lu dans Open Library. Fait quand : le taux de comptage et le taux d'identification complète sont mesurés sur les 5 photos et notés dans une entrée DEC, avec la décision de garder l'OCR ou de passer au plan B.
- **Le socle (US-01) :** Svelte, Vite, TypeScript, PWA, Supabase avec connexion par e-mail et RLS, publication sur Cloudflare Pages. Fait quand : on se connecte depuis le téléphone sur l'URL Cloudflare Pages, et `npm run check` passe.

## Next

1. **Photo → liste → correction → validation (US-02, US-03) :** fait quand une étagère photographiée devient une collection enregistrée, et que la photo est supprimée (RM-05).
2. **Les doublons (US-04) :** fait quand deux livres de même titre et de même auteur sont signalés dans la bibliothèque (RM-01).
3. **Le prêt (US-05) :** fait quand on peut marquer un livre « prêté à » ou « prêté par » une personne, puis retirer le prêt (RM-03).

## Later

- Ajouter un livre à l'unité en scannant son code-barres ISBN.
- Ajouter un livre à l'unité en photographiant sa couverture.
- Noter l'emplacement d'un livre (pièce, étagère).
- Noter l'état d'un livre : neuf, bon ou abîmé.
- Plan B : passer à un modèle d'IA multimodal si l'OCR n'atteint pas les KPI.
- Inventaire d'objets génériques, l'idée de départ (DEC-01).
- Choisir le nom définitif.
