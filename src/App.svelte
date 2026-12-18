<script lang="ts">
  import type { Session } from "@supabase/supabase-js";
  import { base, erreurLien, lienRecuperation } from "./lib/base.ts";
  import Connexion from "./Connexion.svelte";
  import { messageErreur } from "./lib/erreurs.ts";
  import Bibliotheque from "./Bibliotheque.svelte";

  // undefined : on ne sait pas encore si une session existe (premier affichage).
  let session = $state<Session | null | undefined>(undefined);
  // US-01 : arrivé par le lien « mot de passe oublié », on choisit d'abord un nouveau mot de passe.
  let recuperation = $state(lienRecuperation);

  base.auth.getSession().then(({ data }) => (session = data.session));
  base.auth.onAuthStateChange((evenement, s) => {
    session = s;
    if (evenement === "PASSWORD_RECOVERY") recuperation = true;
  });
</script>

<main>
  {#if session === undefined}
    <p role="status">Chargement…</p>
  {:else if session && recuperation}
    <Connexion depart="nouveau" fini={() => (recuperation = false)} />
  {:else if session}
    <Bibliotheque email={session.user.email ?? ""} />
  {:else}
    <Connexion depart={erreurLien ? "oubli" : "connexion"} erreurDepart={erreurLien ? messageErreur(erreurLien) : ""} />
  {/if}
</main>

<style>
  main {
    max-width: 40rem;
    margin: 0 auto;
    padding: 0 20px;
  }
  :global(button, input) {
    min-height: 44px;
    font: inherit;
  }
</style>
