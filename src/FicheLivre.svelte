<script lang="ts">
  // La fiche d'un livre (PARCOURS ⑥) : le récapitulatif, puis modifier (US-08) ou supprimer après confirmation (US-09, RM-12).
  import { base, type Livre } from "./lib/base.ts";
  import { memeLivre, mesurerModification } from "./lib/ajout.ts";
  import { effacerCouverture, envoyerCouverture, lireCouverture } from "./lib/couvertures.ts";
  import Couverture from "./Couverture.svelte";

  let { livre, livres, fermer, ouvrir }: {
    livre: Livre;
    livres: Livre[];
    fermer: (change: boolean) => void;
    ouvrir: (autre: Livre) => void;
  } = $props();

  // Copie voulue : la bibliothèque recrée la fiche pour chaque livre ({#key}), et courant suit les modifications enregistrées.
  // svelte-ignore state_referenced_locally
  let courant = $state(livre);
  let change = $state(false);
  let mode = $state<"voir" | "modifier" | "supprimer">("voir");
  let erreur = $state("");
  let attente = $state("");
  let sansImage = $state(false);

  // La modification : les champs, et la couverture reprise en photo (DEC-14) ou retirée.
  let champs = $state({ titre: "", auteur: "", editeur: "", annee: "" });
  let photo = $state<Blob | null>(null);
  let retirer = $state(false);
  let reprendre = $state(false);
  const apercu = $derived(photo ? URL.createObjectURL(photo) : "");
  $effect(() => () => apercu && URL.revokeObjectURL(apercu));
  const imageModifiee = $derived(apercu || (retirer ? "" : courant.couverture ?? ""));

  // RM-01 : les autres exemplaires du même livre.
  const autre = $derived(livres.find((l) => l.id !== courant.id && memeLivre(l, courant)));
  const ajouteLe = $derived(new Date(courant.ajoute_le).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }));

  let titre = $state<HTMLElement>();
  $effect(() => titre?.focus());

  function modifier() {
    champs = { titre: courant.titre, auteur: courant.auteur ?? "", editeur: courant.editeur ?? "", annee: courant.annee ? String(courant.annee) : "" };
    photo = null;
    retirer = false;
    reprendre = false;
    erreur = "";
    mode = "modifier";
  }

  async function lire(image: string, largeur: number, hauteur: number) {
    erreur = "";
    attente = "Lecture de la couverture…";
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

{#snippet sansCouverture()}
  <span class="couverture sans-couverture">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M6 3h11a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6zM6 3v18M4 4l16 16" />
    </svg>
    <span class="lecteur">Pas de couverture</span>
  </span>
{/snippet}

<p class="retour">
  <button type="button" class="btn-lien" onclick={() => fermer(change)} disabled={!!attente}>
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
    Ma bibliothèque
  </button>
</p>

{#if mode === "modifier"}
  <form class="modifier" onsubmit={enregistrer}>
    <h2 bind:this={titre} tabindex="-1">Modifier le livre</h2>

    <div class="bloc-couverture">
      {#if imageModifiee}
        <img class="couverture" src={imageModifiee} alt="Couverture du livre" />
      {:else}
        {@render sansCouverture()}
      {/if}
      <div class="actions-couverture">
        <button type="button" class="btn-lien" onclick={() => (reprendre = !reprendre)} disabled={!!attente}>
          {reprendre ? "Ne pas reprendre la photo" : "Reprendre la photo"}
        </button>
        {#if imageModifiee}
          <button type="button" class="btn-lien" onclick={() => ((retirer = true), (photo = null), (reprendre = false))} disabled={!!attente}>
            Retirer la couverture
          </button>
        {/if}
      </div>
    </div>
    {#if reprendre}<Couverture lire={lire} occupe={!!attente} />{/if}

    <p class="champ"><label for="titre">Titre</label><input id="titre" bind:value={champs.titre} required /></p>
    <p class="champ"><label for="auteur">Auteur</label><input id="auteur" bind:value={champs.auteur} /></p>
    <p class="champ"><label for="editeur">Éditeur</label><input id="editeur" bind:value={champs.editeur} /></p>
    <p class="champ">
      <label for="annee">Année de l'édition</label>
      <input id="annee" bind:value={champs.annee} inputmode="numeric" pattern={"[0-9]{4}"} maxlength="4" />
    </p>

    <div class="action">
      <button type="submit" class="btn-principal" disabled={!!attente}>Enregistrer</button>
      <button type="button" class="btn-lien" onclick={() => ((mode = "voir"), (erreur = ""))} disabled={!!attente}>Annuler</button>
    </div>
  </form>
{:else}
  <article class="fiche">
    {#if courant.couverture && !sansImage}
      <img class="couverture" src={courant.couverture} alt="" onerror={() => (sansImage = true)} />
    {:else}
      {@render sansCouverture()}
    {/if}
    <h2 bind:this={titre} tabindex="-1">{courant.titre}</h2>
    <p class="auteur">{#if courant.auteur}{courant.auteur}{:else}<span class="inconnu">Auteur inconnu</span>{/if}</p>

    <dl class="details">
      <div><dt>Éditeur</dt><dd>{#if courant.editeur}{courant.editeur}{:else}<span class="inconnu">Inconnu</span>{/if}</dd></div>
      <div><dt>Année de l'édition</dt><dd class="chiffres">{#if courant.annee}{courant.annee}{:else}<span class="inconnu">Inconnue</span>{/if}</dd></div>
      <div class="retrait"><dt>ISBN</dt><dd class="chiffres">{#if courant.isbn}{courant.isbn}{:else}<span class="inconnu">Sans ISBN</span>{/if}</dd></div>
      <div class="retrait"><dt>Ajouté le</dt><dd>{ajouteLe}</dd></div>
    </dl>
    <!-- Le lieu et le prêt (US-11, US-05) prendront place ici, avec la carte « Le lieu et le prêt ». -->

    {#if autre}
      <p class="doublon">
        {#if autre.annee && courant.annee && autre.annee !== courant.annee}
          Vous avez aussi ce livre dans l'édition de {autre.annee}.
        {:else}
          Vous avez un autre exemplaire de ce livre.
        {/if}
        <button type="button" class="btn-lien" onclick={() => ouvrir(autre)}>Voir cet exemplaire</button>
      </p>
    {/if}
  </article>

  {#if mode === "supprimer"}
    <div class="confirmation" role="alertdialog" aria-labelledby="confirmer-titre" aria-describedby="confirmer-texte">
      <p id="confirmer-titre" class="confirmer-titre">Supprimer « {courant.titre} » de votre bibliothèque ?</p>
      <p id="confirmer-texte">Le livre et sa couverture seront effacés. Ils ne pourront pas être récupérés.</p>
      <button type="button" class="btn-principal" onclick={supprimer} disabled={!!attente}>Supprimer définitivement</button>
      <!-- svelte-ignore a11y_autofocus : le choix sûr reçoit le focus, pour qu'une touche Entrée n'efface rien -->
      <button type="button" class="btn-lien" onclick={() => (mode = "voir")} disabled={!!attente} autofocus>Annuler</button>
    </div>
  {:else}
    <div class="action">
      <button type="button" class="btn-principal" onclick={modifier}>Modifier</button>
      <button type="button" class="btn-lien" onclick={() => ((mode = "supprimer"), (erreur = ""))}>Supprimer ce livre</button>
    </div>
  {/if}
{/if}

{#if attente}<p class="etat" role="status">{attente}</p>{/if}
{#if erreur}<p class="etat" role="alert">{erreur}</p>{/if}

<style>
  .retour { margin: 16px 0 8px; }
  .retour .btn-lien { display: inline-flex; align-items: center; gap: 4px; text-decoration: none; }
  .retour svg { width: 20px; height: 20px; }

  .fiche { padding-top: 20px; border-top: 1px solid var(--color-ink); }
  h2 {
    margin: 20px 0 0;
    color: var(--color-ink);
    font: 700 1.5rem/1.15 var(--font);
    letter-spacing: -0.02em;
    overflow-wrap: break-word;
  }
  h2:focus { outline: none; }
  .auteur { margin: 4px 0 0; font-size: 1.0625rem; overflow-wrap: break-word; }

  .couverture {
    display: block; width: 120px; height: 180px; object-fit: cover;
    border-radius: var(--radius-cover); background: var(--color-paper-3);
    outline: 1px solid var(--color-rule); outline-offset: -1px;
  }
  .sans-couverture {
    display: grid; place-items: center; color: var(--color-muted);
    background: var(--color-paper); outline: 1px dashed var(--color-muted);
  }
  .sans-couverture svg { width: 32px; height: 32px; }

  .details { margin: 20px 0 0; border-top: 1px solid var(--color-rule); }
  .details div {
    display: grid; grid-template-columns: minmax(0, 9rem) minmax(0, 1fr); gap: 12px;
    padding: 12px 0; border-bottom: 1px solid var(--color-rule);
  }
  .details dt { color: var(--color-muted); font-size: 0.9375rem; }
  .details dd { margin: 0; overflow-wrap: anywhere; }
  .details .retrait dt, .details .retrait dd { font-size: 0.875rem; }
  .details .retrait dd { color: var(--color-muted); }
  .chiffres { font-variant-numeric: tabular-nums; }
  .inconnu { color: var(--color-muted); }

  .doublon { margin: 16px 0 0; font-size: 0.9375rem; }
  .doublon .btn-lien { margin-left: 4px; font-size: 0.9375rem; }

  .action, .confirmation { display: grid; gap: 8px; justify-items: center; margin-top: 24px; }
  .confirmation { padding-top: 20px; border-top: 1px solid var(--color-ink); justify-items: stretch; }
  .confirmation p { margin: 0; }
  .confirmer-titre { color: var(--color-ink); font-weight: 600; }
  .confirmation .btn-lien { justify-self: center; }

  .modifier h2 { margin: 0 0 20px; padding-top: 20px; border-top: 1px solid var(--color-ink); }
  .bloc-couverture { display: flex; gap: 16px; align-items: flex-end; margin-bottom: 12px; }
  .actions-couverture { display: grid; justify-items: start; }

  .champ { display: grid; gap: 4px; margin: 0 0 16px; }
  .champ label { color: var(--color-ink); font-weight: 600; font-size: 0.9375rem; }
  .champ input {
    min-height: 48px; padding: 0 12px;
    border: 1px solid var(--color-rule); border-radius: var(--radius-control);
    background: var(--color-paper-2); color: var(--color-ink); font: inherit;
  }

  .etat { margin: 16px 0; color: var(--color-muted); font-size: 0.9375rem; }

  .lecteur {
    position: absolute; width: 1px; height: 1px; overflow: hidden;
    clip: rect(0 0 0 0); white-space: nowrap;
  }
</style>
