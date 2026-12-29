<script lang="ts">
  import { COCHE, CROIX, EXCLAMATION, LOUPE, SANS_COUVERTURE } from "./lib/icones.ts";
  import { base, type Livre } from "./lib/base.ts";
  import { isbn13, type Champ, type Notice, type Source } from "./lib/fiche.ts";
  import { lieuEtPret, mesurer, messageDoublon, type SaisieLieuPret } from "./lib/ajout.ts";
  import Scanner from "./Scanner.svelte";
  import Couverture from "./Couverture.svelte";
  import Alerte from "./Alerte.svelte";
  import LieuPret from "./LieuPret.svelte";
  import Etagere from "./Etagere.svelte";
  import { effacerCouverture, envoyerCouverture, lireCouverture as lire } from "./lib/couvertures.ts";

  // lieu : donné quand on scanne un livre illisible d'une photo d'étagère (DEC-27) ; l'écran ne propose alors qu'un livre.
  // livres : ceux de la bibliothèque, pour les doublons (RM-01) et les lieux et noms déjà saisis.
  // sansCode : ouvert par « Mon livre n'a pas de code-barres » (liste vide) : on commence par la couverture.
  let { fermer, lieu, livres, sansCode = false }: {
    fermer: (ajoute: boolean) => void;
    lieu?: string;
    livres: Pick<Livre, "titre" | "auteur" | "annee" | "lieu" | "pret_nom">[];
    sansCode?: boolean;
  } = $props();
  // V2 (DEC-27) : « Une étagère » ouvre l'ajout par la photo d'une étagère.
  let etagere = $state(false);

  // lue : la fiche vient de la photo de la couverture (DEC-12).
  type Proposition = { isbn: string; trouve: boolean; fiche: Notice; sources: Partial<Record<Champ, Source>>; lue?: boolean };

  let saisieIsbn = $state("");
  // svelte-ignore state_referenced_locally : sansCode ne sert qu'à choisir le premier écran
  let sansIsbn = $state(sansCode);
  let proposition = $state<Proposition | null>(null);
  let champs = $state({ titre: "", auteur: "", editeur: "", annee: "" });
  // svelte-ignore state_referenced_locally : le lieu ne sert qu'à préremplir le champ
  let lieuPret = $state<SaisieLieuPret>({ lieu: lieu ?? "", sens: "", nom: "" });
  let erreur = $state("");
  // DEC-21 : un ISBN mal tapé s'affiche sous son champ, et non dans l'encadré d'erreur.
  let erreurIsbn = $state("");
  let attente = $state("");
  // Le nom de l'écran reçoit le focus à chaque étape, pour les lecteurs d'écran.
  let titre = $state<HTMLElement>();
  $effect(() => titre?.focus());
  // Le titre de l'onglet suit l'écran (DEC-37) ; l'étagère a le sien.
  $effect(() => {
    if (!etagere) document.title = "Ajouter un livre · Mes livres";
  });
  // DEC-14 : la couverture détourée, gardée en mémoire jusqu'à la confirmation (RM-04), et son aperçu.
  let photo = $state<Blob | null>(null);
  const apercu = $derived(photo ? URL.createObjectURL(photo) : "");
  // L'effet lit apercu : chaque aperçu remplacé est libéré, pas seulement le dernier.
  $effect(() => {
    const url = apercu;
    return () => url && URL.revokeObjectURL(url);
  });

  // DEC-25 : les temps d'ajout, mesurés ici et enregistrés avec le livre. La capture part de l'ouverture de la caméra
  // (le scan à l'ouverture de l'écran, la couverture quand on choisit « Mon livre n'a pas d'ISBN »).
  let debutCapture = performance.now();
  let duree_capture_ms: number | null = null;
  let duree_fiche_ms: number | null = null;
  const depuis = (t: number) => Math.round(performance.now() - t);

  const doublon = $derived(proposition && champs.titre ? messageDoublon(livres, champs.titre, champs.auteur, champs.annee) : null);

  function chercherSaisie(e: SubmitEvent) {
    e.preventDefault();
    const isbn = isbn13(saisieIsbn);
    if (isbn) chercher(isbn);
    else erreurIsbn = "Cet ISBN n'est pas valide. Vérifiez les 10 ou 13 chiffres sous le code-barres.";
  }

  // Appelée par la caméra (Scanner) ou par la saisie, avec un ISBN déjà vérifié.
  async function chercher(isbn: string) {
    erreur = erreurIsbn = "";
    saisieIsbn = isbn;
    duree_capture_ms = depuis(debutCapture);
    const debutFiche = performance.now();
    attente = "Recherche du livre…";
    const { data } = await base.auth.getSession();
    const rep = await fetch(`/api/isbn/${isbn}`, { headers: { Authorization: `Bearer ${data.session?.access_token ?? ""}` } }).catch(() => null);
    attente = "";
    if (!rep?.ok) {
      erreur = rep?.status === 401
        ? "Votre session a expiré. Reconnectez-vous, puis réessayez."
        : "La recherche n'a pas abouti. Vérifiez votre connexion, puis réessayez.";
      return;
    }
    proposition = await rep.json().catch(() => null);
    if (!proposition?.fiche) {
      proposition = null;
      erreur = "La recherche n'a pas abouti. Vérifiez votre connexion, puis réessayez.";
      return;
    }
    duree_fiche_ms = depuis(debutFiche);
    const f = proposition!.fiche;
    champs = { titre: f.titre ?? "", auteur: f.auteur ?? "", editeur: f.editeur ?? "", annee: f.annee ?? "" };
  }

  // DEC-12 : la couverture (JPEG en base64, déjà réduite par Couverture) est lue par l'IA côté serveur.
  // DEC-14 : avec ses coins, le téléphone la détoure ; la photo d'origine n'est gardée nulle part.
  async function lireCouverture(image: string, largeur: number, hauteur: number) {
    erreur = "";
    duree_capture_ms = depuis(debutCapture);
    const debutFiche = performance.now();
    attente = "Lecture de la couverture…";
    const lecture = await lire(image, largeur, hauteur);
    attente = "";
    if (typeof lecture === "string") {
      erreur = lecture;
      return;
    }
    duree_fiche_ms = depuis(debutFiche);
    const { photo: detouree, ...lu } = lecture;
    photo = detouree;
    proposition = { ...lu, isbn: "", lue: true };
    champs = { titre: lu.fiche.titre ?? "", auteur: lu.fiche.auteur ?? "", editeur: lu.fiche.editeur ?? "", annee: "" };
  }

  // US-06 : un livre sans code-barres (ancien, hors commerce) se saisit à la main, sans ISBN.
  function saisirSansIsbn() {
    erreur = "";
    proposition = { isbn: "", trouve: false, fiche: {}, sources: {} };
    duree_capture_ms = duree_fiche_ms = null; // tout est tapé : rien à mesurer
    champs = { titre: "", auteur: "", editeur: "", annee: "" };
  }

  async function ajouter(e: SubmitEvent) {
    e.preventDefault();
    if (!proposition) return;
    erreur = "";
    attente = "Ajout du livre…";
    const fiche = { ...proposition.fiche };
    const sources = { ...proposition.sources };
    // DEC-14 : la photo détourée part dans Supabase Storage seulement maintenant, et passe avant l'image du catalogue.
    // Sans photo envoyée, le livre garde l'image du catalogue s'il en a une.
    const envoyee = photo ? await envoyerCouverture(photo) : null;
    if (photo && !envoyee) {
      attente = "";
      erreur = "La couverture n'a pas pu être envoyée. Vérifiez votre connexion, puis réessayez.";
      return;
    }
    if (envoyee) {
      fiche.couverture = envoyee;
      sources.couverture = "photo";
    }
    const { error } = await base.from("livres").insert({
      isbn: proposition.isbn || null,
      titre: champs.titre.trim(),
      auteur: champs.auteur.trim() || null,
      editeur: champs.editeur.trim() || null,
      annee: Number(champs.annee) || null,
      couverture: fiche.couverture || null,
      ...mesurer(fiche, sources, champs),
      ...lieuEtPret(lieuPret),
      duree_capture_ms,
      duree_fiche_ms,
    });
    attente = "";
    if (error) {
      // Pas de photo orpheline : sans livre, l'image envoyée est retirée.
      await effacerCouverture(envoyee);
      erreur = "Le livre n'a pas pu être ajouté. Vérifiez votre connexion, puis réessayez.";
    } else fermer(true);
  }
</script>

{#snippet barre()}
  <div class="barre">
    <h1 class="titre-ecran" bind:this={titre} tabindex="-1">Ajouter un livre</h1>
    <button type="button" class="picto" aria-label="Annuler l'ajout" onclick={() => fermer(false)} disabled={!!attente}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d={CROIX} /></svg>
    </button>
  </div>
{/snippet}

{#snippet etats()}
  {#if erreur}<div class="alerte-ecran"><Alerte message={erreur} /></div>{/if}
{/snippet}

<!-- Les lecteurs d'écran entendent l'attente, que les boutons et le viseur montrent (DEC-21). -->
<span class="lecteur" role="status">{attente}</span>

{#if etagere}
  <Etagere {fermer} {livres} unLivre={() => (etagere = false)} />
{:else if !proposition && sansIsbn}
  <!-- La couverture lue par l'IA (DEC-12) : le viseur à cheval sur l'aplat (DEC-19). -->
  <div class="tete tete-cheval" style="--bande: 150px">
    {@render barre()}
    <p class="consigne">Le titre, l'auteur et l'éditeur seront lus sur la couverture. Vous les vérifierez avant l'ajout.</p>
    <Couverture lire={lireCouverture} occupe={!!attente} />
  </div>
  {@render etats()}
  <p class="suite"><button type="button" class="btn-lien" onclick={saisirSansIsbn} disabled={!!attente}>Saisir le livre sans photo</button></p>
{:else if !proposition}
  <!-- Le scan du code-barres (DEC-10), ou l'ISBN tapé. -->
  <div class="tete tete-cheval" style="--bande: 150px">
    {@render barre()}
    {#if lieu === undefined}
      <fieldset class="segments seg-mode">
        <legend class="lecteur">Ce que vous ajoutez</legend>
        <label><input type="radio" name="mode" checked /><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d={COCHE} /></svg>Un livre</label>
        <label><input type="radio" name="mode" onchange={() => (etagere = true)} disabled={!!attente} />Une étagère</label>
      </fieldset>
    {/if}
    <p class="consigne">Visez le code-barres, au dos du livre.</p>
    {#if attente}<div class="viseur viseur-attente"><p><span class="roue" aria-hidden="true"></span>{attente}</p></div>{:else}<Scanner lu={chercher} />{/if}
  </div>
  <form class="champs" onsubmit={chercherSaisie}>
    <p class="champ">
      <label for="isbn">Ou saisissez l'ISBN</label>
      <input
        id="isbn" bind:value={saisieIsbn} inputmode="numeric" autocomplete="off" required
        aria-invalid={erreurIsbn ? "true" : undefined}
        aria-describedby={erreurIsbn ? "erreur-isbn aide-isbn" : "aide-isbn"}
        oninput={() => (erreurIsbn = "")}
      />
      {#if erreurIsbn}
        <span id="erreur-isbn" class="erreur-champ" role="alert">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d={EXCLAMATION} /></svg>
          {erreurIsbn}
        </span>
      {/if}
      <span id="aide-isbn" class="aide">Les 10 ou 13 chiffres sous le code-barres.</span>
    </p>
    {#if erreur}<Alerte message={erreur} />{/if}
    <button type="submit" class="btn-secondaire" disabled={!!attente}><svg class="loupe" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d={LOUPE} /></svg>Chercher le livre</button>
  </form>
  <p class="suite"><button type="button" class="btn-lien" onclick={() => ((sansIsbn = true), (erreur = erreurIsbn = ""), (debutCapture = performance.now()))} disabled={!!attente}>Mon livre n'a pas d'ISBN</button></p>
{:else}
  <!-- Le livre trouvé, à confirmer (RM-04) : la tête de la fiche en édition. -->
  <form onsubmit={ajouter}>
    <div class="tete tete-cheval">
      {@render barre()}
      <div class="identite">
        {#if apercu || proposition.fiche.couverture}
          <img class="couv-tete" src={apercu || proposition.fiche.couverture} alt="Couverture du livre" />
        {:else}
          <span class="couv-tete couv-absente">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d={SANS_COUVERTURE} />
            </svg>
            <span class="lecteur">Pas de couverture</span>
          </span>
        {/if}
        <p class="consigne">
          {#if proposition.lue && proposition.trouve}
            Vérifiez ce qui a été lu sur la couverture, corrigez-le si besoin.
          {:else if proposition.lue}
            Le titre n'a pas pu être lu sur la photo. Saisissez le livre à la main.
          {:else if proposition.trouve}
            Vérifiez la fiche, corrigez-la si besoin.
          {:else if proposition.isbn}
            Aucune source ne connaît cet ISBN. Saisissez le livre à la main.
          {:else}
            Saisissez le livre à la main. Seul le titre est obligatoire.
          {/if}
        </p>
      </div>
      <!-- DEC-33 : le doublon se lit en arrivant, avant les champs. -->
      {#if doublon}
        <div class="attention" role="status">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M8 4h10a1 1 0 0 1 1 1v13M5 7h10a1 1 0 0 1 1 1v12H6a1 1 0 0 1-1-1z" />
          </svg>
          <p class="quoi">{doublon.quoi}</p>
          <p>{doublon.suite}</p>
        </div>
      {/if}
    </div>

    <div class="champs">
      <p class="champ"><label for="titre">Titre</label><input id="titre" bind:value={champs.titre} required maxlength="1000" /></p>
      <p class="champ"><label for="auteur">Auteur</label><input id="auteur" bind:value={champs.auteur} maxlength="1000" /></p>
      <p class="champ"><label for="editeur">Éditeur</label><input id="editeur" bind:value={champs.editeur} maxlength="1000" /></p>
      <p class="champ">
        <label for="annee">Année de l'édition</label>
        <input id="annee" class="courte" bind:value={champs.annee} inputmode="numeric" pattern={"[0-9]{4}"} maxlength="4" aria-describedby="aide-annee" />
        <span id="aide-annee" class="aide">Quatre chiffres, par exemple 1988.</span>
      </p>
      <LieuPret bind:saisie={lieuPret} {livres} />
      {#if proposition.isbn}<p class="isbn">ISBN {proposition.isbn}</p>{/if}
      {@render etats()}
    </div>

    <div class="pied">
      <button type="submit" class="btn-principal" disabled={!!attente}>
        {#if attente}<span class="roue" aria-hidden="true"></span>{attente}{:else}{doublon ? "Ajouter quand même" : "Ajouter à ma bibliothèque"}{/if}
      </button>
      <button type="button" class="btn-lien" onclick={() => fermer(false)} disabled={!!attente}>Annuler</button>
    </div>
  </form>
{/if}

<style>
  .loupe { width: 20px; height: 20px; flex: none; margin-top: -2px; }
  .titre-ecran:focus { outline: none; }
  .consigne { margin: 0 0 16px; color: var(--color-ink-2); }
  .identite .consigne { margin: 0; padding-bottom: 2px; font-size: 0.9375rem; }
  .tete .attention { margin-top: 16px; }
  /* « Annuler » sous le bouton d'ajout, comme dans les feuilles de confirmation (DEC-33). */
  .pied { display: grid; gap: 4px; }
  .pied .btn-lien { justify-self: center; }
  .viseur-attente { display: grid; place-items: center; }
  .viseur-attente p { display: flex; gap: 10px; align-items: center; margin: 0; color: var(--color-paper); }
  .suite { margin: 16px 0 0; text-align: center; }
  .alerte-ecran { margin-top: 16px; }
  .isbn { margin: 0; color: var(--color-muted); font-size: 0.875rem; font-variant-numeric: tabular-nums; }
</style>
