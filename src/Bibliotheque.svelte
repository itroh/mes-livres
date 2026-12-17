<script lang="ts">
  import { base, type Livre } from "./lib/base.ts";
  import Ajout from "./Ajout.svelte";

  let { email }: { email: string } = $props();

  // La RLS ne renvoie que les livres de la personne connectée (RM-06).
  const charger = () =>
    base
      .from("livres")
      .select("id, titre, auteur, annee, couverture")
      .order("ajoute_le", { ascending: false })
      .then(({ data, error }) => {
        if (error) throw error;
        return data as Livre[];
      });

  let chargement = $state(charger());
  let ajout = $state(false);

  function fermerAjout(ajoute: boolean) {
    ajout = false;
    if (ajoute) chargement = charger();
  }
</script>

<header>
  <h1>Ma bibliothèque</h1>
  <p>Compte : {email}. <button type="button" onclick={() => base.auth.signOut()}>Me déconnecter</button></p>
</header>

{#if ajout}
  <Ajout fermer={fermerAjout} />
{:else}
  <p><button type="button" onclick={() => (ajout = true)}>Ajouter un livre</button></p>

  {#await chargement}
    <p role="status">Chargement de votre bibliothèque…</p>
  {:then livres}
    {#if livres.length === 0}
      <p>Votre bibliothèque est vide. Ajoutez un premier livre avec son ISBN pour commencer.</p>
    {:else}
      <ul>
        {#each livres as livre (livre.id)}
          <li>
            {#if livre.couverture}<img src={livre.couverture} alt="" width="48" />{/if}
            <strong>{livre.titre}</strong>
            {#if livre.auteur}, {livre.auteur}{/if}
            {#if livre.annee} ({livre.annee}){/if}
          </li>
        {/each}
      </ul>
    {/if}
  {:catch}
    <p role="alert">Votre bibliothèque n'a pas pu être chargée. Vérifiez votre connexion, puis rechargez la page.</p>
  {/await}
{/if}
