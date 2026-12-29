<script lang="ts">
  import { CROIX, LOUPE, SANS_COUVERTURE } from "./lib/icones.ts";
  // La fiche d'un livre (PARCOURS ⑥) : le récapitulatif, puis modifier (US-08) ou supprimer après confirmation (US-09, RM-12).
  import { base, type Livre } from "./lib/base.ts";
  import { lieuEtPret, memeLivre, mesurerModification, type SaisieLieuPret } from "./lib/ajout.ts";
  import { effacerCouverture, envoyerCouverture, lireCouverture } from "./lib/couvertures.ts";
  import Couverture from "./Couverture.svelte";
  import Completer from "./Completer.svelte";
  import { manques } from "./lib/completer.ts";
  import Alerte from "./Alerte.svelte";
  import LieuPret from "./LieuPret.svelte";
  import Pret from "./Pret.svelte";

  let { livre, livres, fermer, ouvrir }: {
    livre: Livre;
    livres: Livre[];
    fermer: (change: boolean) => void;
    ouvrir: (autre: Livre, change: boolean) => void;
  } = $props();

  // Copie voulue : la bibliothèque recrée la fiche pour chaque livre ({#key}), et courant suit les modifications enregistrées.
  // svelte-ignore state_referenced_locally
  let courant = $state(livre);
  let change = $state(false);
  let mode = $state<"voir" | "modifier" | "completer">("voir");
  // DEC-39 : ce qui manque à la fiche, que « Compléter la fiche » cherche au catalogue.
  const manque = $derived(manques(courant));
  // La confirmation de suppression (RM-12) : une feuille modale, qui garde le focus et se ferme par Échap.
  let feuille = $state<HTMLDialogElement>();
  let erreur = $state("");
  let attente = $state("");
  let sansImage = $state(false);

  // La modification : les champs, et la couverture reprise en photo (DEC-14) ou retirée.
  let champs = $state({ titre: "", auteur: "", editeur: "", annee: "" });
  let lieuPret = $state<SaisieLieuPret>({ lieu: "", sens: "", nom: "" });
  let photo = $state<Blob | null>(null);
  let retirer = $state(false);
  let reprendre = $state(false);
  const apercu = $derived(photo ? URL.createObjectURL(photo) : "");
  // L'effet lit apercu : chaque aperçu remplacé est libéré, pas seulement le dernier.
  $effect(() => {
    const url = apercu;
    return () => url && URL.revokeObjectURL(url);
  });
  const imageModifiee = $derived(apercu || (retirer ? "" : courant.couverture ?? ""));

  // RM-01 : les autres exemplaires du même livre.
  const autre = $derived(livres.find((l) => l.id !== courant.id && memeLivre(l, courant)));
  const ajouteLe = $derived(new Date(courant.ajoute_le).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }));

  let titre = $state<HTMLElement>();
  $effect(() => titre?.focus());
  // Le titre de l'onglet : le titre du livre (DEC-37).
  $effect(() => {
    document.title = `${mode === "modifier" ? "Modifier le livre" : courant.titre} · Mes livres`;
  });

  function modifier() {
    champs = { titre: courant.titre, auteur: courant.auteur ?? "", editeur: courant.editeur ?? "", annee: courant.annee ? String(courant.annee) : "" };
    lieuPret = { lieu: courant.lieu ?? "", sens: courant.pret_sens ?? "", nom: courant.pret_nom ?? "" };
    photo = null;
    retirer = false;
    reprendre = false;
    erreur = "";
    mode = "modifier";
  }

  async function lire(image: string, largeur: number, hauteur: number) {
    erreur = "";
    attente = "Préparation de la photo…";
    const lecture = await lireCouverture(image, largeur, hauteur);
    attente = "";
    if (typeof lecture === "string") erreur = lecture;
    else if (!lecture.photo) erreur = "Les bords de la couverture n'ont pas été trouvés. Reprenez la photo de face, la couverture en entier.";
    else {
      photo = lecture.photo;
      retirer = false;
      reprendre = false;
    }
  }

  async function enregistrer(e: SubmitEvent) {
    e.preventDefault();
    erreur = "";
    attente = "Enregistrement…";
    const nouvelle = photo ? await envoyerCouverture(photo) : null;
    if (photo && !nouvelle) {
      attente = "";
      erreur = "La nouvelle couverture n'a pas pu être envoyée. Vérifiez votre connexion, puis réessayez.";
      return;
    }
    const { sources, champs_corriges } = mesurerModification(courant, champs);
    let couverture = courant.couverture;
    if (nouvelle) {
      couverture = nouvelle;
      sources.couverture = "photo";
    } else if (retirer) {
      couverture = null;
      delete sources.couverture;
    }
    const { data, error } = await base
      .from("livres")
      .update({
        titre: champs.titre.trim(),
        auteur: champs.auteur.trim() || null,
        editeur: champs.editeur.trim() || null,
        annee: Number(champs.annee) || null,
        couverture,
        sources,
        champs_corriges,
        ...lieuEtPret(lieuPret),
      })
      .eq("id", courant.id)
      .select()
      .single<Livre>();
    attente = "";
    if (error || !data) {
      await effacerCouverture(nouvelle); // pas de photo orpheline
      erreur = "Les modifications n'ont pas pu être enregistrées. Vérifiez votre connexion, puis réessayez.";
      return;
    }
    // L'ancienne couverture détourée n'a plus de livre : on l'efface. Une image de catalogue n'est pas à nous.
    if (couverture !== courant.couverture) await effacerCouverture(courant.couverture);
    courant = data;
    sansImage = false;
    change = true;
    mode = "voir";
  }

  // Les tracés des pictogrammes (24 × 24).
  const RETOUR = "M15 5l-7 7 7 7";
  const CRAYON = "M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4";
  const CORBEILLE = "M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3";
  const PHOTO = "M4 8h3l2-3h6l2 3h3v11H4zM15.5 13a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0";

  async function supprimer() {
    erreur = "";
    attente = "Suppression…";
    const { error } = await base.from("livres").delete().eq("id", courant.id);
    attente = "";
    if (error) {
      erreur = "Le livre n'a pas pu être supprimé. Vérifiez votre connexion, puis réessayez.";
      return;
    }
    // RM-12 : la couverture détourée part avec le livre.
    await effacerCouverture(courant.couverture);
    fermer(true);
  }
</script>

<!-- Les lecteurs d'écran entendent l'attente, que les boutons montrent. -->
<span class="lecteur" role="status">{attente}</span>

{#snippet sansCouverture()}
  <span class="couv-tete couv-absente">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d={SANS_COUVERTURE} />
    </svg>
    <span class="lecteur">Pas de couverture</span>
  </span>
{/snippet}

{#snippet picto(chemin: string)}
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d={chemin} /></svg>
{/snippet}

{#if mode === "completer"}
  <Completer
    livre={courant}
    fermer={(complete) => {
      if (complete) ((courant = complete), (change = true), (sansImage = false));
      mode = "voir";
    }}
  />
{:else if mode === "modifier"}
  <form class="modifier" onsubmit={enregistrer}>
    <div class="tete tete-cheval">
      <div class="barre">
        <h1 class="titre-ecran" bind:this={titre} tabindex="-1">Modifier le livre</h1>
        <button type="button" class="picto" aria-label="Annuler les modifications" onclick={() => ((mode = "voir"), (erreur = ""))} disabled={!!attente}>
          {@render picto(CROIX)}
        </button>
      </div>
      {#if reprendre}
        <div class="camera">
          <Couverture lire={lire} occupe={!!attente} photo />
          <button type="button" class="btn-lien" onclick={() => (reprendre = false)} disabled={!!attente}>Ne pas reprendre la photo</button>
        </div>
      {:else}
        <div class="identite">
          {#if imageModifiee}
            <img class="couv-tete" src={imageModifiee} alt="Couverture du livre" />
          {:else}
            {@render sansCouverture()}
          {/if}
          <div class="actions-couverture">
            <button type="button" class="btn-lien avec-picto" onclick={() => (reprendre = true)} disabled={!!attente}>
              {@render picto(PHOTO)}{imageModifiee ? "Reprendre la photo" : "Prendre une photo"}
            </button>
            {#if imageModifiee}
              <button type="button" class="btn-lien avec-picto discret" onclick={() => ((retirer = true), (photo = null))} disabled={!!attente}>
                {@render picto(SANS_COUVERTURE)}Retirer la couverture
              </button>
            {/if}
          </div>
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
      {#if erreur}<Alerte message={erreur} />{/if}
    </div>

    <div class="pied">
      <!-- DEC-21 : l'attente s'affiche dans le bouton ; la lecture d'une couverture a la sienne, dans le viseur. -->
      <button type="submit" class="btn-principal" disabled={!!attente}>
        {#if attente && !reprendre}<span class="roue" aria-hidden="true"></span>{attente}{:else}Enregistrer{/if}
      </button>
    </div>
  </form>
{:else}
  <article class="fiche">
    <div class="tete tete-cheval">
      <div class="barre">
        <button type="button" class="btn-lien retour" onclick={() => fermer(change)}>
          {@render picto(RETOUR)}Ma bibliothèque
        </button>
        <span class="pictos">
          <button type="button" class="picto" aria-label="Modifier le livre" onclick={modifier}>{@render picto(CRAYON)}</button>
          <button type="button" class="picto danger" aria-label="Supprimer le livre" onclick={() => ((erreur = ""), feuille?.showModal())}>
            {@render picto(CORBEILLE)}
          </button>
        </span>
      </div>
      <div class="identite">
        {#if courant.couverture && !sansImage}
          <img class="couv-tete" src={courant.couverture} alt="" onerror={() => (sansImage = true)} />
        {:else}
          {@render sansCouverture()}
        {/if}
        <div class="texte">
          <h1 bind:this={titre} tabindex="-1">{courant.titre}</h1>
          <p class="auteur">{#if courant.auteur}{courant.auteur}{:else}<span class="inconnu">Auteur inconnu</span>{/if}</p>
        </div>
      </div>
    </div>

    <!-- DEC-39 : ce qui manque, dans une note en haut de la fiche, avec de quoi le chercher au catalogue. -->
    {#if manque}
      <div class="note completer">
        <p class="quoi">{manque}</p>
        <p>Le catalogue peut aider à les retrouver.</p>
        <button type="button" class="btn-secondaire" onclick={() => (mode = "completer")}>{@render picto(LOUPE)}Compléter la fiche</button>
      </div>
    {/if}

    <dl class="details">
      <div><dt>Éditeur</dt><dd>{#if courant.editeur}{courant.editeur}{:else}<span class="inconnu">Inconnu</span>{/if}</dd></div>
      <div><dt>Année de l'édition</dt><dd class="chiffres">{#if courant.annee}{courant.annee}{:else}<span class="inconnu">Inconnue</span>{/if}</dd></div>
      <div><dt>Lieu</dt><dd>{#if courant.lieu}{courant.lieu}{:else}<span class="inconnu">Non renseigné</span>{/if}</dd></div>
      <div><dt>Prêt</dt><dd>{#if courant.pret_sens && courant.pret_nom}<Pret sens={courant.pret_sens} nom={courant.pret_nom} />{:else}<span class="inconnu">Non prêté</span>{/if}</dd></div>
      <div class="retrait"><dt>ISBN</dt><dd class="chiffres">{#if courant.isbn}{courant.isbn}{:else}<span class="inconnu">Sans ISBN</span>{/if}</dd></div>
      <div class="retrait"><dt>Ajouté le</dt><dd>{ajouteLe}</dd></div>
    </dl>

    {#if autre}
      <p class="doublon">
        {#if autre.annee && courant.annee && autre.annee !== courant.annee}
          Vous avez aussi ce livre dans l'édition de {autre.annee}.
        {:else}
          Vous avez un autre exemplaire de ce livre.
        {/if}
        <button type="button" class="btn-lien" onclick={() => ouvrir(autre, change)}>Voir cet exemplaire</button>
      </p>
    {/if}
  </article>

  <dialog class="feuille" bind:this={feuille} aria-labelledby="confirmer-titre" aria-describedby="confirmer-texte">
    <p id="confirmer-titre" class="question">Supprimer « {courant.titre} » de votre bibliothèque ?</p>
    <p id="confirmer-texte">
      {courant.couverture ? "Le livre et sa couverture seront effacés. Ils ne pourront pas être récupérés." : "Le livre sera effacé. Il ne pourra pas être récupéré."}
    </p>
    {#if erreur}<Alerte message={erreur} />{/if}
    <button type="button" class="btn-danger" onclick={supprimer} disabled={!!attente}>
      {#if attente}<span class="roue" aria-hidden="true"></span>{attente}{:else}{@render picto(CORBEILLE)}Supprimer définitivement{/if}
    </button>
    <!-- svelte-ignore a11y_autofocus : le choix sûr reçoit le focus, pour qu'une touche Entrée n'efface rien -->
    <button type="button" class="btn-lien" onclick={() => feuille?.close()} disabled={!!attente} autofocus>Annuler</button>
  </dialog>
{/if}

<style>
  /* La tête (aplat, barre, pictogrammes) et la feuille de confirmation sont dans app.css (DEC-18). */
  .retour { display: inline-flex; align-items: center; gap: 4px; }
  .retour :global(svg) { width: 20px; height: 20px; flex: none; }
  .pictos { display: flex; gap: 4px; }
  .picto.danger { color: var(--color-danger); }
  .titre-ecran:focus, h1:focus { outline: none; }

  .texte { min-width: 0; padding-bottom: 2px; }
  /* Le titre du livre ; le nom de l'écran garde le style commun (.titre-ecran). */
  .texte h1 {
    margin: 0; color: var(--color-ink);
    font: 700 1.4375rem/1.1 var(--font); letter-spacing: -0.03em; overflow-wrap: break-word;
  }
  .auteur { margin: 6px 0 0; font-size: 1.0625rem; overflow-wrap: break-word; }

  .details { margin: 24px 0 0; }
  .details div {
    display: grid; grid-template-columns: minmax(0, 9rem) minmax(0, 1fr); gap: 12px;
    padding: 12px 0; border-bottom: 1px solid var(--color-rule);
  }
  .details div:first-child { border-top: 1px solid var(--color-rule); }
  .details dt { color: var(--color-muted); font-size: 0.9375rem; }
  .details dd { margin: 0; overflow-wrap: anywhere; }
  .details .retrait dt, .details .retrait dd { font-size: 0.875rem; }
  .details .retrait dd { color: var(--color-muted); }
  .chiffres { font-variant-numeric: tabular-nums; }
  .inconnu { color: var(--color-muted); }

  .completer { display: grid; gap: 4px; margin-top: 20px; }
  .completer p { margin: 0; }
  .completer .quoi { font-weight: 600; }
  .completer .btn-secondaire { justify-self: start; width: auto; min-height: 44px; margin-top: 8px; }
  /* La loupe est dessinée un peu bas dans son carré : on la remonte pour qu'elle soit centrée sur le texte. */
  .completer .btn-secondaire :global(svg) { width: 20px; height: 20px; flex: none; margin-top: -2px; }
  .doublon { margin: 16px 0 0; font-size: 0.9375rem; }
  .doublon .btn-lien { margin-left: 4px; font-size: 0.9375rem; }

  .btn-danger {
    display: flex; align-items: center; justify-content: center; gap: 8px; margin-top: 8px;
    min-height: 52px; padding: 0 20px; border: 0; border-radius: var(--radius-control); cursor: pointer;
    background: var(--color-danger); color: var(--color-paper); font: 600 1rem/1.2 var(--font);
  }
  /* Plus sombre au survol, comme le bouton principal change de noir : le contraste ne baisse pas. */
  .btn-danger:hover:not(:disabled) { background: color-mix(in oklch, var(--color-danger) 80%, var(--color-ink)); }
  .btn-danger:disabled { opacity: 0.5; cursor: not-allowed; }
  .btn-danger:disabled:has(.roue) { opacity: 0.85; cursor: progress; }
  .btn-danger :global(svg) { width: 20px; height: 20px; }

  /* Le mode édition. */
  .actions-couverture { display: grid; justify-items: start; }
  .camera { display: grid; gap: 8px; justify-items: center; padding: 8px 0 16px; }

</style>
