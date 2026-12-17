<script lang="ts">
  import { base, type Livre } from "./lib/base.ts";
  import Ajout from "./Ajout.svelte";
  import FicheLivre from "./FicheLivre.svelte";

  let { email }: { email: string } = $props();

  // La RLS ne renvoie que les livres de la personne connectée (RM-06).
  const charger = () =>
    base
      .from("livres")
      .select("id, isbn, titre, auteur, editeur, annee, couverture, ajoute_le, sources, champs_corriges")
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

  function fermerFiche(change: boolean) {
    ouvert = null;
    if (change) chargement = charger();
  }

  function fermerAjout(ajoute: boolean) {
    ajout = false;
    if (ajoute) chargement = charger();
  }
</script>

<header class="entete">
  <h1>Ma bibliothèque</h1>
  <p class="compte">
    {email}
    <button type="button" class="btn-lien" onclick={() => base.auth.signOut()}>Me déconnecter</button>
  </p>
</header>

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
  {#await chargement}
    <p class="etat" role="status">Chargement de votre bibliothèque…</p>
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
      <p class="nombre">{livres.length} {livres.length > 1 ? "livres" : "livre"}</p>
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
    <p class="etat" role="alert">Votre bibliothèque n'a pas pu être chargée. Vérifiez votre connexion, puis rechargez la page.</p>
  {/await}
{/if}

<style>
  .entete { padding: 24px 0 8px; }
  h1 {
    margin: 0;
    color: var(--color-ink);
    font: 700 2rem/1.05 var(--font);
    letter-spacing: -0.04em;
    overflow-wrap: break-word;
  }
  .compte {
    display: flex; flex-wrap: wrap; align-items: center; column-gap: 12px;
    margin: 4px 0 0; color: var(--color-muted); font-size: 0.875rem;
    overflow-wrap: anywhere;
  }
  .compte .btn-lien { font-size: 0.875rem; }
  .nombre, .etat { margin: 8px 0 16px; color: var(--color-muted); font-size: 0.9375rem; font-variant-numeric: tabular-nums; }

  .livres { margin: 0; padding: 0; list-style: none; border-top: 1px solid var(--color-ink); }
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
  .annee { padding-top: 2px; font-size: 0.9375rem; font-variant-numeric: tabular-nums; }
  .annee.inconnu { max-width: 7ch; text-align: right; font-size: 0.8125rem; line-height: 1.3; }
  .inconnu { color: var(--color-muted); }

  /* Le bouton d'ajout reste à portée de pouce, en bas de l'écran. */
  .action {
    position: sticky; bottom: 0;
    margin: 0 -20px; padding: 12px 20px 20px;
    background: var(--color-paper); border-top: 1px solid var(--color-rule);
  }

  .vide { margin-top: 16px; padding-top: 20px; border-top: 1px solid var(--color-ink); }
  .vide p { margin: 0 0 8px; }
  .vide-titre { color: var(--color-ink); font-size: 1.125rem; font-weight: 600; }
  .vide .btn-principal { margin-top: 20px; }

  .lecteur {
    position: absolute; width: 1px; height: 1px; overflow: hidden;
    clip: rect(0 0 0 0); white-space: nowrap;
  }
</style>
