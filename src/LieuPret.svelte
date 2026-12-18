<script lang="ts">
  // Le lieu (RM-11) et le prêt (RM-03), à l'ajout et sur la fiche (DEC-22).
  // Les lieux et les noms déjà notés sont proposés par le navigateur (datalist) ; on peut toujours en taper un nouveau.
  import { dejaSaisis, type SaisieLieuPret } from "./lib/ajout.ts";

  let { saisie = $bindable(), livres }: {
    saisie: SaisieLieuPret;
    livres: { lieu: string | null; pret_nom: string | null }[];
  } = $props();

  const lieux = $derived(dejaSaisis(livres.map((l) => l.lieu)));
  const noms = $derived(dejaSaisis(livres.map((l) => l.pret_nom)));
  const CHOIX = [["", "Non prêté"], ["a", "Prêté à"], ["par", "Prêté par"]] as const;
</script>

<p class="champ">
  <label for="lieu">Lieu</label>
  <input id="lieu" bind:value={saisie.lieu} list="lieux" autocomplete="off" aria-describedby="aide-lieu" />
  <span id="aide-lieu" class="aide">Une pièce, une étagère.</span>
</p>
<datalist id="lieux">{#each lieux as l (l)}<option value={l}></option>{/each}</datalist>

<fieldset class="champ pret">
  <legend>Prêt</legend>
  <div class="segments">
    {#each CHOIX as [valeur, libelle] (valeur)}
      <label>
        <input type="radio" name="pret" value={valeur} bind:group={saisie.sens} />
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
        {libelle}
      </label>
    {/each}
  </div>
</fieldset>

{#if saisie.sens}
  <p class="champ">
    <label for="pret-nom">{saisie.sens === "a" ? "À qui ?" : "Par qui ?"}</label>
    <input id="pret-nom" bind:value={saisie.nom} list="noms" autocomplete="off" required />
  </p>
  <datalist id="noms">{#each noms as n (n)}<option value={n}></option>{/each}</datalist>
{/if}

<style>
  .pret { min-width: 0; padding: 0; border: 0; }
  legend { padding: 0; margin-bottom: 4px; color: var(--color-ink); font: 600 0.9375rem/1.2 var(--font); }
  /* Trois segments, un seul choix : de vrais boutons radio, cachés derrière leur libellé. */
  .segments {
    display: grid; grid-template-columns: repeat(3, 1fr);
    border: 1.5px solid var(--color-ink); border-radius: var(--radius-control); overflow: hidden;
  }
  .segments label {
    display: flex; align-items: center; justify-content: center; gap: 4px; min-height: 48px; padding: 0 4px;
    color: var(--color-ink); font: 600 0.9375rem/1.2 var(--font); text-align: center; cursor: pointer;
  }
  .segments label + label { border-left: 1.5px solid var(--color-ink); }
  .segments input { position: absolute; opacity: 0; pointer-events: none; }
  .segments svg { display: none; width: 16px; height: 16px; flex: none; }
  /* Le choix fait : en noir, avec une coche, pour ne pas reposer sur la seule couleur. */
  .segments label:has(:checked) { background: var(--color-ink); color: var(--color-paper); }
  .segments label:has(:checked) svg { display: block; }
  .segments label:has(:focus-visible) { outline: 2px solid var(--color-accent); outline-offset: -4px; }
</style>
