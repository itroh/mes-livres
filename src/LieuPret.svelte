<script lang="ts">
  import { COCHE } from "./lib/icones.ts";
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
  <input id="lieu" bind:value={saisie.lieu} list="lieux" autocomplete="off" maxlength="200" aria-describedby="aide-lieu" />
  <span id="aide-lieu" class="aide">Une pièce, une étagère.</span>
</p>
<datalist id="lieux">{#each lieux as l (l)}<option value={l}></option>{/each}</datalist>

<fieldset class="champ">
  <legend>Prêt</legend>
  <div class="segments">
    {#each CHOIX as [valeur, libelle] (valeur)}
      <label>
        <input type="radio" name="pret" value={valeur} bind:group={saisie.sens} />
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d={COCHE} /></svg>
        {libelle}
      </label>
    {/each}
  </div>
</fieldset>

{#if saisie.sens}
  <p class="champ">
    <label for="pret-nom">{saisie.sens === "a" ? "À qui ?" : "Par qui ?"}</label>
    <input id="pret-nom" bind:value={saisie.nom} list="noms" autocomplete="off" required maxlength="200" />
  </p>
  <datalist id="noms">{#each noms as n (n)}<option value={n}></option>{/each}</datalist>
{/if}
