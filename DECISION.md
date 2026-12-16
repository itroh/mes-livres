# Journal des décisions

Les plus récentes d'abord. Chaque entrée porte un numéro DEC-xx, une date et un titre, puis quatre lignes : ce qui est décidé, la raison, les fichiers et écrans touchés, et d'où vient la décision.

Une entrée publiée ne change plus. Pour revenir sur un choix, on écrit une nouvelle entrée qui le dit, et l'ancienne reçoit la mention « remplacée par DEC-xx ». Quand plus rien d'une entrée ne tient, elle descend dans « Archivées », en bas du fichier.

---

### DEC-04 · 2026-12-16 · Le KPI d'identification ne compte plus l'éditeur

- **Décision :** le KPI d'identification devient « plus de 80 % des livres lisibles sur la photo ont un titre et un auteur justes ». L'éditeur n'en fait plus partie : c'est un bonus, que la recherche dans Open Library pourra compléter (H2).
- **Pourquoi :** l'éditeur figure rarement sur une tranche, et RM-02 en fait déjà une information secondaire. Hortense le juge moins prioritaire. Avec cette définition, le test de DEC-03 atteint l'objectif : tous les livres lisibles ont été identifiés justement.
- **Conséquences :** `PRODUCT.md` (KPI, statut de H1). Remplace la définition du KPI d'identification de DEC-01.
- **Source :** échange avec Hortense, 2026-12-16, après le test de DEC-03.

---

### DEC-03 · 2026-12-16 · Résultat du test : l'IA multimodale est retenue

- **Décision :** l'approche par IA multimodale est confirmée (H1). La consigne testée devient la consigne de référence, recopiée dans « Solution retenue » de `PRODUCT.md`. La prochaine étape est de choisir la solution de production.
- **Pourquoi :** le test a été fait dans l'appli Claude du téléphone, sur 4 étagères d'Hortense.
  - **Comptage :** juste sur les 4 étagères. L'objectif de 100 % est atteint.
  - **Livres « illisibles » :** ce sont bien des livres sans information sur la tranche, ou dont la tranche est cachée par un objet. RM-07 fonctionne comme prévu.
  - **Titre et auteur :** justes quand ils sont lisibles. Quand ils manquent, c'est qu'ils sont absents de la tranche ou masqués. Aucune erreur n'a été relevée.
  - **Éditeur :** pas toujours identifié. Hortense le juge moins prioritaire, ce qui est cohérent avec RM-02. Le taux d'identification complète (titre, auteur et éditeur) n'a pas été chiffré.
  - **Hortense est satisfaite de ce premier test.**
- **Conséquences :** `PRODUCT.md` (statut de H1, solution, consigne de référence), `BACKLOG.md` (la carte du test quitte « Now »).
- **Source :** test d'Hortense dans l'appli Claude, 2026-12-16.

---

### DEC-02 · 2026-12-16 · Abandon de l'OCR, test d'une IA multimodale dans l'appli Claude

- **Décision :**
  - **Abandon de l'OCR :** on ne teste ni Google Cloud Vision, ni Tesseract.js. On passe directement au plan B, un modèle d'IA multimodal.
  - **Le test :** il se fait dans l'appli Claude du téléphone, avec une consigne fixe (voir la carte « Now » de `BACKLOG.md`), sur les photos prises directement avec le téléphone.
  - **La règle de comptage :** on ne compte que les livres de l'étagère principale, entièrement visible (RM-07).
  - **La suite :** la solution de production (une PWA avec une IA multimodale gratuite, ou une page qui tourne dans l'appli Claude) se décidera après le test.
- **Pourquoi :**
  - **Vision n'est pas gratuit au sens voulu :** les 1 000 premières images de chaque mois sont gratuites, mais il faut activer la facturation avec une carte bancaire. Hortense veut une solution sans frais.
  - **Tesseract.js est inadapté :** il est gratuit et garde la photo sur l'appareil. Mais les 4 photos de test montrent des tranches dans tous les sens, des tranches très fines, des objets mêlés aux livres et des étagères coupées. Tesseract lit du texte : il ne sait ni séparer deux tranches, ni ignorer les objets, ni compter. Le KPI de comptage à 100 % est hors de sa portée.
  - **L'appli Claude est le test le plus simple :** il est gratuit dans l'abonnement d'Hortense, il ne demande ni clé ni code, et les photos gardent leur pleine qualité (les photos passées par WhatsApp sont compressées).
- **Conséquences :** `PRODUCT.md` (H1, H2, RM-07, solution), `BACKLOG.md`, `AGENTS.md`, `README.md`. Le script `scripts/test-ocr.mjs` et `.env.example` sont supprimés. Remplace la partie OCR de DEC-01.
- **Source :** échange avec Hortense, 2026-12-16, après l'examen de ses 4 photos de test.

---

### DEC-01 · 2026-12-16 · Lancement du projet

La partie OCR (Google Cloud Vision) est remplacée par DEC-02.

- **Décision :**
  - **La solution :** une PWA pour téléphone qui constitue la bibliothèque d'une personne à partir de photos de ses étagères. Une fonction serveur lit les tranches par OCR (Google Cloud Vision), puis Open Library complète le titre, l'auteur et l'éditeur. L'utilisateur corrige la liste et la valide.
  - **La stack :** Svelte 5, Vite et TypeScript ; Supabase pour la base, la connexion par e-mail, la RLS et les Edge Functions ; hébergement sur Cloudflare Pages, publié par GitHub Actions.
  - **Le périmètre de la V1 :** photo, liste, correction et validation, plus la détection des doublons (même titre et même auteur) et le prêt (« prêté à » ou « prêté par », comme un état du livre). Le nom « Mes livres » est provisoire.
- **Pourquoi :**
  - **Les livres plutôt que tous les objets :** l'idée de départ était un inventaire d'objets génériques par scan de code-barres ou de QR code. Elle a été resserrée sur le besoin vécu par Hortense : l'état des lieux d'une bibliothèque familiale pour repérer les doublons. Les objets génériques passent en « Later ».
  - **La photo d'étagère plutôt que le livre à l'unité :** c'est ce qui supprime la saisie. Le scan ISBN et la photo de couverture viendront plus tard.
  - **L'OCR plutôt que l'IA multimodale :** il y aura peu d'utilisateurs au début, et l'OCR se teste simplement. L'IA multimodale reste le plan B si les KPI ne sont pas atteints.
  - **L'OCR dans le cloud plutôt que sur le téléphone (Tesseract.js) :** Tesseract.js est gratuit et garde la photo sur l'appareil, mais il lit mal le texte vertical ou de biais des tranches. C'est la qualité de l'OCR qu'on veut tester.
  - **Open Library plutôt que Google Books :** la base est ouverte et ne demande pas de clé.
  - **Svelte plutôt que React :** c'est la stack de pousse-dehors, déjà maîtrisée. React aurait été plus parlant dans un portfolio, mais plus verbeux.
  - **En ligne plutôt que seulement sur le téléphone :** on retrouve sa collection sur plusieurs appareils, au prix d'une connexion. Hortense a déjà un compte Supabase.
  - **L'emplacement et l'état hors de la V1 :** on garde la V1 au plus court.
- **Conséquences :** `PRODUCT.md`, `DESIGN.md`, `PARCOURS.md`, `BACKLOG.md`, `AGENTS.md`.
- **Source :** entretien de lancement, 2026-12-16.

---

## Archivées
