<script lang="ts">
  import { tick } from "svelte";
  import { base } from "./lib/base.ts";
  import { messageErreur } from "./lib/erreurs.ts";
  import Alerte from "./Alerte.svelte";

  // DEC-30 : l'inscription est fermée, l'appli ne crée plus de compte.
  type Mode = "connexion" | "oubli" | "nouveau";
  // oubli : demander le lien par e-mail ; nouveau : arrivé par ce lien, choisir le mot de passe (US-01).
  let { depart = "connexion", erreurDepart = "", fini }: { depart?: Mode; erreurDepart?: string; fini?: () => void } = $props();

  // svelte-ignore state_referenced_locally
  let mode = $state<Mode>(depart);
  let email = $state("");
  let motDePasse = $state("");
  // svelte-ignore state_referenced_locally
  let erreur = $state(erreurDepart);
  let info = $state("");
  let envoi = $state(false);

  const TITRES = { connexion: "Se connecter", oubli: "Mot de passe oublié", nouveau: "Nouveau mot de passe" };
  const BOUTONS = { connexion: "Me connecter", oubli: "Recevoir le lien", nouveau: "Enregistrer le mot de passe" };
  const ATTENTES = { connexion: "Connexion…", oubli: "Envoi…", nouveau: "Enregistrement…" };
  const nouveauMotDePasse = $derived(mode === "nouveau");

  // Le titre reçoit le focus quand on change d'écran, pour que les lecteurs d'écran l'annoncent.
  let titre = $state<HTMLElement>();
  $effect(() => {
    document.title = `${TITRES[mode]} · Mes livres`;
  });
  async function changer(vers: Mode) {
    mode = vers;
    erreur = info = "";
    await tick();
    titre?.focus();
  }

  // Les appels à Supabase, chacun ramené à { error } ; une panne réseau devient le code « reseau ».
  function appel() {
    const identifiants = { email, password: motDePasse };
    if (mode === "connexion") return base.auth.signInWithPassword(identifiants);
    if (mode === "oubli") return base.auth.resetPasswordForEmail(email, { redirectTo: location.origin });
    return base.auth.updateUser({ password: motDePasse });
  }

  async function valider(e: SubmitEvent) {
    e.preventDefault();
    erreur = info = "";
    envoi = true;
    const { error } = await appel().catch(() => ({ error: { code: "reseau" } }));
    envoi = false;
    if (error) erreur = messageErreur(error.code);
    // Le même message qu'un compte existe ou non : on ne révèle pas quelles adresses ont un compte.
    else if (mode === "oubli")
      info = `Si un compte existe pour ${email}, un e-mail vient de partir. Ouvrez le lien qu'il contient pour choisir un nouveau mot de passe.`;
    else if (mode === "nouveau") fini?.();
  }
</script>

<!-- L'aplat porte le nom et la promesse (DEC-19). -->
<header class="tete accueil">
  <h1>Mes livres</h1>
  <p class="promesse">Votre bibliothèque, sans rien saisir.</p>
</header>

<form class="champs" onsubmit={valider}>
  <h2 bind:this={titre} tabindex="-1">{TITRES[mode]}</h2>
  {#if mode !== "nouveau"}
    <p class="champ">
      <label for="email">E-mail</label>
      <input id="email" type="email" autocomplete="email" required bind:value={email} />
    </p>
  {/if}
  {#if mode !== "oubli"}
    <p class="champ">
      <label for="mdp">{mode === "nouveau" ? "Nouveau mot de passe" : "Mot de passe"}</label>
      <input
        id="mdp"
        type="password"
        autocomplete={nouveauMotDePasse ? "new-password" : "current-password"}
        minlength={nouveauMotDePasse ? 8 : undefined}
        aria-describedby={nouveauMotDePasse ? "aide-mdp" : undefined}
        required
        bind:value={motDePasse}
      />
      {#if nouveauMotDePasse}<span id="aide-mdp" class="aide">Au moins 8 caractères.</span>{/if}
      {#if mode === "connexion"}
        <button type="button" class="btn-lien oubli" onclick={() => changer("oubli")}>Mot de passe oublié ?</button>
      {/if}
    </p>
  {/if}
  {#if erreur}<Alerte message={erreur} />{/if}
  {#if info}<p class="note" role="status">{info}</p>{/if}
  <button type="submit" class="btn-principal" disabled={envoi}>
    {#if envoi}<span class="roue" aria-hidden="true"></span>{ATTENTES[mode]}{:else}{BOUTONS[mode]}{/if}
  </button>
</form>

{#if mode === "oubli"}
  <p class="bascule">
    <button type="button" class="btn-lien" onclick={() => changer("connexion")}>Retour à la connexion</button>
  </p>
{/if}

<style>
  .accueil { padding-top: 72px; padding-bottom: 28px; }
  h1 {
    margin: 0; color: var(--color-ink);
    font: 700 2.5rem/1.05 var(--font); letter-spacing: -0.04em;
  }
  .promesse { margin: 10px 0 0; color: var(--color-ink-2); font-size: 1.125rem; line-height: 1.35; }
  h2 { margin: 0; color: var(--color-ink); font: 700 1.1875rem/1.2 var(--font); }
  .oubli { justify-self: start; font-size: 0.9375rem; }
  .bascule { margin: 16px 0 0; text-align: center; }
</style>
