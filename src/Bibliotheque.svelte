<script lang="ts">
  import { base, type Livre } from "./lib/base.ts";
  import Ajout from "./Ajout.svelte";
  import FicheLivre from "./FicheLivre.svelte";
  import Alerte from "./Alerte.svelte";
  import Pret from "./Pret.svelte";

  let { email }: { email: string } = $props();

  // La RLS ne renvoie que les livres de la personne connectée (RM-06).
  const charger = () =>
    base
      .from("livres")
      .select("id, isbn, titre, auteur, editeur, annee, couverture, ajoute_le, sources, champs_corriges, lieu, pret_sens, pret_nom")
      .order("ajoute_le", { ascending: false })
      .then(({ data, error }) => {
        if (error) throw error;
        return data as Livre[];
      });

  let chargement = $state(charger());
  // Une couverture qui ne se charge pas (lien mort, source en panne) est traitée comme absente.
  let sansImage = $state(new Set<string>());
  let ajout = $state(false);
  // La fiche ouverte (PARCOURS ⑥), ou null pour la liste.
  let ouvert = $state<Livre | null>(null);
  // La feuille du compte : l'adresse de connexion et « Me déconnecter » (DEC-19).
  let compte = $state<HTMLDialogElement>();

  function fermerFiche(change: boolean) {
    ouvert = null;
    if (change) chargement = charger();
  }

  function fermerAjout(ajoute: boolean) {
    ajout = false;
    if (ajoute) chargement = charger();
  }
</script>

{#snippet iconeScan()}
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
    <path d="M3 7V4h3M18 4h3v3M21 17v3h-3M6 20H3v-3M7 8v8M10 8v8M13 8v8M16 8v8" />
  </svg>
{/snippet}

{#if ajout}
  <Ajout fermer={fermerAjout} />
{:else if ouvert}
  {#await chargement then livres}
    {#key ouvert.id}
      <FicheLivre livre={ouvert} {livres} fermer={fermerFiche} ouvrir={(autre) => (ouvert = autre)} />
    {/key}
  {/await}
{:else}
  <header class="tete">
    <div class="barre">
      <span></span>
      <button type="button" class="picto" aria-label="Mon compte" onclick={() => compte?.showModal()}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0M4 21c1-4 4-6 8-6s7 2 8 6" />
        </svg>
      </button>
    </div>
    <h1>Ma bibliothèque</h1>
    {#await chargement then livres}
      {#if livres.length > 0}<p class="nombre">{livres.length} {livres.length > 1 ? "livres" : "livre"}</p>{/if}
    {/await}
  </header>

  <dialog class="feuille" bind:this={compte} aria-labelledby="compte-titre">
    <p id="compte-titre" class="question">Mon compte</p>
    <p>Votre adresse de connexion : <strong class="adresse">{email}</strong></p>
    <button type="button" class="btn-principal" onclick={() => base.auth.signOut()}>Me déconnecter</button>
    <!-- svelte-ignore a11y_autofocus : le choix qui ne change rien reçoit le focus -->
    <button type="button" class="btn-lien" onclick={() => compte?.close()} autofocus>Fermer</button>
  </dialog>

  {#await chargement}
    <div role="status">
      <span class="lecteur">Chargement de votre bibliothèque…</span>
      {#each [1, 2, 3, 4] as n (n)}<div class="fantome" aria-hidden="true"></div>{/each}
    </div>
  {:then livres}
    {#if livres.length === 0}
      <section class="vide">
        <p class="vide-titre">Votre bibliothèque est vide.</p>
        <p>Scannez le code-barres d'un livre : son titre et son auteur s'affichent seuls.</p>
        <button type="button" class="btn-principal" onclick={() => (ajout = true)}>
          {@render iconeScan()}Scanner mon premier livre
        </button>
      </section>
    {:else}
      <ul class="livres">
        {#each livres as livre (livre.id)}
          <li>
            <button type="button" class="ligne" onclick={() => (ouvert = livre)}>
            {#if livre.couverture && !sansImage.has(livre.id)}
              <img
                class="couverture"
                src={livre.couverture}
                alt=""
                loading="lazy"
                onerror={() => (sansImage = new Set(sansImage).add(livre.id))}
              />
            {:else}
              <span class="couverture sans-couverture">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M6 3h11a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6zM6 3v18M4 4l16 16" />
                </svg>
                <span class="lecteur">Pas de couverture</span>
              </span>
            {/if}
            <div class="texte">
              <p class="titre">{livre.titre}</p>
              <p class="auteur">{#if livre.auteur}{livre.auteur}{:else}<span class="inconnu">Auteur inconnu</span>{/if}</p>
              {#if livre.lieu}
                <p class="lieu">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M12 21s-6-5.5-6-11a6 6 0 0 1 12 0c0 5.5-6 11-6 11zM14.2 10a2.2 2.2 0 1 1-4.4 0 2.2 2.2 0 0 1 4.4 0" />
                  </svg>
                  <span class="lecteur">Lieu :</span>{livre.lieu}
                </p>
              {/if}
              {#if livre.pret_sens && livre.pret_nom}<p class="pret"><Pret sens={livre.pret_sens} nom={livre.pret_nom} /></p>{/if}
            </div>
            {#if livre.annee}
              <span class="annee">{livre.annee}</span>
            {:else}
              <span class="annee inconnu">Année inconnue</span>
            {/if}
            </button>
          </li>
        {/each}
      </ul>
      <div class="action">
        <button type="button" class="btn-principal" onclick={() => (ajout = true)}>
          {@render iconeScan()}Ajouter un livre
        </button>
      </div>
    {/if}
  {:catch}
    <div class="erreur">
      <Alerte message="Votre bibliothèque n'a pas pu être chargée. Vérifiez votre connexion." reessayer={() => (chargement = charger())} />
    </div>
  {/await}
{/if}

<style>
  h1 {
    margin: 0;
    color: var(--color-ink);
    font: 700 2rem/1.05 var(--font);
    letter-spacing: -0.04em;
    overflow-wrap: break-word;
  }
  .nombre { margin: 6px 0 0; color: var(--color-muted); font-size: 0.9375rem; font-variant-numeric: tabular-nums; }
  .adresse { color: var(--color-ink); overflow-wrap: anywhere; }
  .erreur { padding-top: 20px; }

  .livres { margin: 0; padding: 0; list-style: none; }
  .livres li { border-bottom: 1px solid var(--color-rule); }
  /* Toute la ligne ouvre la fiche du livre (DESIGN.md, Ligne de livre). */
  .ligne {
    display: grid; grid-template-columns: 48px minmax(0, 1fr) auto; gap: 16px; align-items: start;
    width: 100%; min-height: 44px; padding: 16px 4px;
    border: 0; background: none; color: inherit; font: inherit; text-align: left; cursor: pointer;
    transition: background-color var(--dur-micro) var(--ease-out);
  }
  .ligne:hover { background: var(--color-paper-2); }
  .ligne:active { background: var(--color-paper-3); }
  .couverture {
    display: block; width: 48px; height: 72px; object-fit: cover;
    border-radius: var(--radius-cover); background: var(--color-paper-3);
    outline: 1px solid var(--color-rule); outline-offset: -1px;
  }
  .sans-couverture {
    display: grid; place-items: center; color: var(--color-muted);
    background: var(--color-paper); outline: 1px dashed var(--color-muted);
  }
  .sans-couverture svg { width: 22px; height: 22px; }
  .texte { min-width: 0; }
  .titre { margin: 0; color: var(--color-ink); font-weight: 600; line-height: 1.3; overflow-wrap: break-word; }
  .auteur { margin: 2px 0 0; font-size: 0.9375rem; overflow-wrap: break-word; }
  .lieu { display: flex; align-items: flex-start; gap: 4px; margin: 4px 0 0; color: var(--color-muted); font-size: 0.875rem; overflow-wrap: anywhere; }
  .lieu svg { width: 16px; height: 16px; flex: none; margin-top: 2px; }
  .pret { margin: 6px 0 0; }
  .annee { padding-top: 2px; font-size: 0.9375rem; font-variant-numeric: tabular-nums; }
  .annee.inconnu { max-width: 7ch; text-align: right; font-size: 0.8125rem; line-height: 1.3; }
  .inconnu { color: var(--color-muted); }

  /* Le bouton d'ajout reste à portée de pouce, en bas de l'écran. */
  .action {
    position: sticky; bottom: 0;
    margin: 0 -20px; padding: 12px 20px 20px;
    background: var(--color-paper); border-top: 1px solid var(--color-rule);
  }

  .vide { padding-top: 24px; }
  .vide p { margin: 0 0 8px; }
  .vide-titre { color: var(--color-ink); font-size: 1.125rem; font-weight: 600; }
  .vide .btn-principal { margin-top: 20px; }

  .lecteur {
    position: absolute; width: 1px; height: 1px; overflow: hidden;
    clip: rect(0 0 0 0); white-space: nowrap;
  }
</style>
