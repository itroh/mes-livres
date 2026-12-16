<script lang="ts">
  import { base } from "./lib/base.ts";
  import { messageErreur } from "./lib/erreurs.ts";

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

<h1>Mes livres</h1>
<p>Votre bibliothèque, sans rien saisir.</p>

<form onsubmit={valider}>
  <h2>{creation ? "Créer un compte" : "Se connecter"}</h2>
  <p>
    <label for="email">E-mail</label><br />
    <input id="email" type="email" autocomplete="email" required bind:value={email} />
  </p>
  <p>
    <label for="mdp">Mot de passe</label><br />
    <input
      id="mdp"
      type="password"
      autocomplete={creation ? "new-password" : "current-password"}
      minlength={creation ? 8 : undefined}
      required
      bind:value={motDePasse}
    />
    {#if creation}<br /><small>Au moins 8 caractères.</small>{/if}
  </p>
  {#if erreur}<p role="alert">{erreur}</p>{/if}
  {#if info}<p role="status">{info}</p>{/if}
  <button type="submit" disabled={envoi}>{creation ? "Créer mon compte" : "Me connecter"}</button>
</form>

<p>
  <button type="button" onclick={() => { creation = !creation; erreur = info = ""; }}>
    {creation ? "J'ai déjà un compte" : "Créer un compte"}
  </button>
</p>
