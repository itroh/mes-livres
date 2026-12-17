<script lang="ts">
  import type { Session } from "@supabase/supabase-js";
  import { base } from "./lib/base.ts";
  import Connexion from "./Connexion.svelte";
  import Bibliotheque from "./Bibliotheque.svelte";

  // undefined : on ne sait pas encore si une session existe (premier affichage).
  let session = $state<Session | null | undefined>(undefined);

  base.auth.getSession().then(({ data }) => (session = data.session));
  base.auth.onAuthStateChange((_, s) => (session = s));
</script>

<main>
  {#if session === undefined}
    <p role="status">Chargement…</p>
  {:else if session}
    <Bibliotheque email={session.user.email ?? ""} />
  {:else}
    <Connexion />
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
