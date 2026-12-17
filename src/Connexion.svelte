<script lang="ts">
  import { base } from "./lib/base.ts";
  import { messageErreur } from "./lib/erreurs.ts";
  import Alerte from "./Alerte.svelte";

  let creation = $state(false); // false : se connecter ; true : créer un compte
  let email = $state("");
  let motDePasse = $state("");
  let erreur = $state("");
  let info = $state("");
  let envoi = $state(false);

  async function valider(e: SubmitEvent) {
    e.preventDefault();
    erreur = info = "";
    envoi = true;
    const identifiants = { email, password: motDePasse };
    const { data, error } = await (creation ? base.auth.signUp(identifiants) : base.auth.signInWithPassword(identifiants))
      .catch(() => ({ data: { session: null }, error: { code: "reseau" } }));
    envoi = false;
    if (error) erreur = messageErreur(error.code);
    // Inscription sans session : Supabase attend la confirmation de l'adresse.
    else if (creation && !data.session) info = `Un e-mail de confirmation vient d'être envoyé à ${email}. Ouvrez le lien, puis connectez-vous ici.`;
  }
</script>

<!-- L'aplat porte le nom et la promesse (DEC-19). -->
<header class="tete accueil">
  <h1>Mes livres</h1>
  <p class="promesse">Votre bibliothèque, sans rien saisir.</p>
</header>

<form class="champs" onsubmit={valider}>
  <h2>{creation ? "Créer un compte" : "Se connecter"}</h2>
  <p class="champ">
    <label for="email">E-mail</label>
    <input id="email" type="email" autocomplete="email" required bind:value={email} />
  </p>
  <p class="champ">
    <label for="mdp">Mot de passe</label>
    <input
      id="mdp"
      type="password"
      autocomplete={creation ? "new-password" : "current-password"}
      minlength={creation ? 8 : undefined}
      aria-describedby={creation ? "aide-mdp" : undefined}
      required
      bind:value={motDePasse}
    />
    {#if creation}<span id="aide-mdp" class="aide">Au moins 8 caractères.</span>{/if}
  </p>
  {#if erreur}<Alerte message={erreur} />{/if}
  {#if info}<p class="note" role="status">{info}</p>{/if}
  <button type="submit" class="btn-principal" disabled={envoi}>
    {#if envoi}<span class="roue" aria-hidden="true"></span>{creation ? "Création du compte…" : "Connexion…"}{:else}{creation ? "Créer mon compte" : "Me connecter"}{/if}
  </button>
</form>

<p class="bascule">
  <button type="button" class="btn-lien" onclick={() => { creation = !creation; erreur = info = ""; }}>
    {creation ? "J'ai déjà un compte" : "Créer un compte"}
  </button>
</p>

<style>
  .accueil { padding-top: 72px; padding-bottom: 28px; }
  h1 {
    margin: 0; color: var(--color-ink);
    font: 700 2.5rem/1.05 var(--font); letter-spacing: -0.04em;
  }
  .promesse { margin: 10px 0 0; color: var(--color-ink-2); font-size: 1.125rem; line-height: 1.35; }
  h2 { margin: 0; color: var(--color-ink); font: 700 1.1875rem/1.2 var(--font); }
  .bascule { margin: 16px 0 0; text-align: center; }
</style>
