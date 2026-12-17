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
  let mode = $state<"voir" | "modifier">("voir");
  // La confirmation de suppression (RM-12) : une feuille modale, qui garde le focus et se ferme par Échap.
  let feuille = $state<HTMLDialogElement>();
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

  // Les tracés des pictogrammes (24 × 24).
  const RETOUR = "M15 5l-7 7 7 7";
  const CRAYON = "M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4";
  const CORBEILLE = "M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3";
  const CROIX = "M6 6l12 12M18 6L6 18";
  const PHOTO = "M4 8h3l2-3h6l2 3h3v11H4zM15.5 13a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0";
  const SANS_COUVERTURE = "M6 3h11a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6zM6 3v18M4 4l16 16";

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

{#snippet picto(chemin: string)}
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d={chemin} /></svg>
{/snippet}

{#if mode === "modifier"}
  <form class="modifier" onsubmit={enregistrer}>
    <div class="tete">
      <div class="barre">
        <h2 class="titre-ecran" bind:this={titre} tabindex="-1">Modifier le livre</h2>
        <button type="button" class="picto" aria-label="Annuler les modifications" onclick={() => ((mode = "voir"), (erreur = ""))} disabled={!!attente}>
          {@render picto(CROIX)}
        </button>
      </div>
      {#if reprendre}
        <div class="camera">
          <Couverture lire={lire} occupe={!!attente} />
          <button type="button" class="btn-lien" onclick={() => (reprendre = false)} disabled={!!attente}>Ne pas reprendre la photo</button>
        </div>
      {:else}
        <div class="identite">
          {#if imageModifiee}
            <img class="couverture" src={imageModifiee} alt="Couverture du livre" />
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
      <p class="champ"><label for="titre">Titre</label><input id="titre" bind:value={champs.titre} required /></p>
      <p class="champ"><label for="auteur">Auteur</label><input id="auteur" bind:value={champs.auteur} /></p>
      <p class="champ"><label for="editeur">Éditeur</label><input id="editeur" bind:value={champs.editeur} /></p>
      <p class="champ">
        <label for="annee">Année de l'édition</label>
        <input id="annee" class="courte" bind:value={champs.annee} inputmode="numeric" pattern={"[0-9]{4}"} maxlength="4" aria-describedby="aide-annee" />
        <span id="aide-annee" class="aide">Quatre chiffres, par exemple 1988.</span>
      </p>
      {#if attente}<p class="etat" role="status">{attente}</p>{/if}
      {#if erreur}<p class="etat" role="alert">{erreur}</p>{/if}
    </div>

    <div class="pied">
      <button type="submit" class="btn-principal" disabled={!!attente}>Enregistrer</button>
    </div>
  </form>
{:else}
  <article class="fiche">
    <div class="tete">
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
          <img class="couverture" src={courant.couverture} alt="" onerror={() => (sansImage = true)} />
        {:else}
          {@render sansCouverture()}
        {/if}
        <div class="texte">
          <h2 bind:this={titre} tabindex="-1">{courant.titre}</h2>
          <p class="auteur">{#if courant.auteur}{courant.auteur}{:else}<span class="inconnu">Auteur inconnu</span>{/if}</p>
        </div>
      </div>
    </div>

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

  <dialog class="feuille" bind:this={feuille} aria-labelledby="confirmer-titre" aria-describedby="confirmer-texte">
    <p id="confirmer-titre" class="question">Supprimer « {courant.titre} » de votre bibliothèque ?</p>
    <p id="confirmer-texte">Le livre et sa couverture seront effacés. Ils ne pourront pas être récupérés.</p>
    {#if attente}<p class="etat" role="status">{attente}</p>{/if}
    {#if erreur}<p class="etat" role="alert">{erreur}</p>{/if}
    <button type="button" class="btn-danger" onclick={supprimer} disabled={!!attente}>
      {@render picto(CORBEILLE)}Supprimer définitivement
    </button>
    <!-- svelte-ignore a11y_autofocus : le choix sûr reçoit le focus, pour qu'une touche Entrée n'efface rien -->
    <button type="button" class="btn-lien" onclick={() => feuille?.close()} disabled={!!attente} autofocus>Annuler</button>
  </dialog>
{/if}

<style>
  /* La tête de fiche (DEC-18) : la barre et le haut de la couverture sur l'aplat, la couverture à cheval sur son bord. */
  .tete {
    margin: 0 -20px; padding: 0 20px;
    background: linear-gradient(var(--color-aplat) 0 var(--bande), transparent 0);
    --bande: 176px;
  }
  .barre { display: flex; align-items: center; justify-content: space-between; gap: 8px; min-height: 56px; margin-right: -12px; }
  .retour { display: inline-flex; align-items: center; gap: 4px; }
  .retour :global(svg), .avec-picto :global(svg) { width: 20px; height: 20px; flex: none; }
  .pictos { display: flex; gap: 4px; }
  .picto {
    width: 44px; height: 44px; display: grid; place-items: center;
    border: 0; border-radius: 50%; background: none; color: var(--color-ink); cursor: pointer;
    transition: background-color var(--dur-micro) var(--ease-out);
  }
  .picto:hover { background: color-mix(in oklch, var(--color-ink) 7%, transparent); }
  .picto:active { background: color-mix(in oklch, var(--color-ink) 12%, transparent); }
  .picto :global(svg) { width: 24px; height: 24px; }
  .picto.danger { color: var(--color-danger); }
  .titre-ecran { margin: 0; color: var(--color-ink); font: 700 1.0625rem/1.2 var(--font); }
  .titre-ecran:focus, h2:focus { outline: none; }

  .identite { display: flex; gap: 18px; align-items: flex-end; padding-top: 16px; }
  .texte { min-width: 0; padding-bottom: 2px; }
  h2 {
    margin: 0; color: var(--color-ink);
    font: 700 1.4375rem/1.1 var(--font); letter-spacing: -0.03em; overflow-wrap: break-word;
  }
  .auteur { margin: 6px 0 0; font-size: 1.0625rem; overflow-wrap: break-word; }

  .couverture {
    display: block; flex: none; width: 128px; height: 192px; object-fit: cover;
    border-radius: var(--radius-cover); background: var(--color-paper-3); box-shadow: var(--shadow-cover);
  }
  .sans-couverture {
    display: grid; place-items: center; color: var(--color-muted); box-shadow: none;
    background: var(--color-paper); outline: 1px dashed var(--color-muted);
  }
  .sans-couverture svg { width: 32px; height: 32px; }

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

  .doublon { margin: 16px 0 0; font-size: 0.9375rem; }
  .doublon .btn-lien { margin-left: 4px; font-size: 0.9375rem; }

  /* La feuille de confirmation : elle monte du bas, au-dessus d'un voile. */
  .feuille {
    inset: auto 0 0; margin: 0 auto; width: 100%; max-width: 40rem; max-height: 90dvh;
    padding: 24px 20px 28px; border: 0; border-radius: 20px 20px 0 0;
    background: var(--color-paper); color: var(--color-ink-2); box-shadow: var(--shadow-float);
  }
  .feuille[open] { display: grid; gap: 12px; animation: monter 200ms var(--ease-out); }
  .feuille::backdrop { background: color-mix(in oklch, var(--color-ink) 45%, transparent); }
  .feuille p { margin: 0; }
  .question { color: var(--color-ink); font: 700 1.1875rem/1.25 var(--font); }
  .feuille .btn-lien { justify-self: center; }
  .btn-danger {
    display: flex; align-items: center; justify-content: center; gap: 8px; margin-top: 8px;
    min-height: 52px; padding: 0 20px; border: 0; border-radius: var(--radius-control); cursor: pointer;
    background: var(--color-danger); color: var(--color-paper); font: 600 1rem/1.2 var(--font);
  }
  .btn-danger:disabled { opacity: 0.5; cursor: not-allowed; }
  .btn-danger :global(svg) { width: 20px; height: 20px; }
  @keyframes monter { from { transform: translateY(24px); opacity: 0; } }
  @media (prefers-reduced-motion: reduce) { .feuille[open] { animation: none; } }

  /* Le mode édition. */
  .actions-couverture { display: grid; justify-items: start; }
  .avec-picto { display: inline-flex; align-items: center; gap: 6px; text-align: left; }
  .discret { color: var(--color-muted); }
  .camera { display: grid; gap: 8px; justify-items: center; padding: 8px 0 16px; }

  .champs { display: grid; gap: 16px; padding-top: 24px; }
  .champ { display: grid; gap: 4px; margin: 0; }
  .champ label { color: var(--color-ink); font: 600 0.9375rem/1.2 var(--font); }
  .champ input {
    min-height: 48px; padding: 0 12px;
    border: 1px solid var(--color-field-border); border-radius: var(--radius-control);
    background: var(--color-paper); color: var(--color-ink); font: inherit;
  }
  .champ input:focus-visible { outline-offset: 0; border-color: var(--color-accent); }
  .champ input.courte { width: 8rem; }
  .aide { color: var(--color-muted); font-size: 0.875rem; }

  .pied {
    position: sticky; bottom: 0; margin: 24px -20px 0; padding: 12px 20px 24px;
    background: var(--color-paper); border-top: 1px solid var(--color-rule);
  }

  .etat { margin: 0; color: var(--color-muted); font-size: 0.9375rem; }

  .lecteur {
    position: absolute; width: 1px; height: 1px; overflow: hidden;
    clip: rect(0 0 0 0); white-space: nowrap;
  }
</style>
