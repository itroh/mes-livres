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
  // Une couverture qui ne se charge pas (lien mort, source en panne) est traitée comme absente.
  let sansImage = $state(new Set<string>());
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
      <p>Votre bibliothèque est vide. Scannez le code-barres d'un premier livre pour commencer.</p>
    {:else}
      <p>{livres.length} {livres.length > 1 ? "livres" : "livre"}</p>
      <ul class="livres">
        {#each livres as livre (livre.id)}
          <li>
            {#if livre.couverture && !sansImage.has(livre.id)}
              <img
                src={livre.couverture}
                alt=""
                loading="lazy"
                onerror={() => (sansImage = new Set(sansImage).add(livre.id))}
              />
            {:else}
              <span class="sans-couverture">Pas de couverture</span>
            {/if}
            <div>
              <strong>{livre.titre}</strong>
              {#if livre.auteur}<br />{livre.auteur}{:else}<br /><span>Auteur inconnu</span>{/if}
              {#if livre.annee}<br /><small>{livre.annee}</small>{/if}
            </div>
          </li>
        {/each}
      </ul>
    {/if}
  {:catch}
    <p role="alert">Votre bibliothèque n'a pas pu être chargée. Vérifiez votre connexion, puis rechargez la page.</p>
  {/await}
{/if}

<style>
  .livres {
    list-style: none;
    padding: 0;
  }
  .livres li {
    display: flex;
    gap: 1rem;
    align-items: flex-start;
    padding: 0.75rem 0;
  }
  .livres img,
  .sans-couverture {
    flex: none;
    width: 3.5rem;
    height: 5.25rem;
    object-fit: cover;
  }
  .sans-couverture {
    display: flex;
    align-items: center;
    text-align: center;
    border: 1px dashed currentColor;
    font-size: 0.7rem;
  }
</style>
