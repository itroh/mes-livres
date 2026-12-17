<script lang="ts">
  import { base } from "./lib/base.ts";
  import { isbn13, type Champ, type Notice, type Source } from "./lib/fiche.ts";
  import { mesurer, messageDoublon } from "./lib/ajout.ts";
  import Scanner from "./Scanner.svelte";
  import Couverture from "./Couverture.svelte";
  import { detourer } from "./lib/photo.ts";
  import type { Coins } from "./lib/detourage.ts";

  let { fermer }: { fermer: (ajoute: boolean) => void } = $props();

  // lue : la fiche vient de la photo de la couverture (DEC-12).
  type Proposition = { isbn: string; trouve: boolean; fiche: Notice; sources: Partial<Record<Champ, Source>>; lue?: boolean };

  let saisieIsbn = $state("");
  let sansIsbn = $state(false);
  let proposition = $state<Proposition | null>(null);
  let champs = $state({ titre: "", auteur: "", editeur: "", annee: "" });
  let erreur = $state("");
  let attente = $state("");
  // DEC-14 : la couverture détourée, gardée en mémoire jusqu'à la confirmation (RM-04), et son aperçu.
  let photo = $state<Blob | null>(null);
  const apercu = $derived(photo ? URL.createObjectURL(photo) : "");
  $effect(() => () => apercu && URL.revokeObjectURL(apercu));

  // shortcut: on charge tous les livres pour chercher les doublons ; à revoir au-delà de quelques milliers de livres.
  let livres = $state<{ titre: string; auteur: string | null; annee: number | null }[]>([]);
  base.from("livres").select("titre, auteur, annee").then(({ data }) => (livres = data ?? []));

  const doublon = $derived(proposition && champs.titre ? messageDoublon(livres, champs.titre, champs.auteur, champs.annee) : null);

  function chercherSaisie(e: SubmitEvent) {
    e.preventDefault();
    const isbn = isbn13(saisieIsbn);
    if (isbn) chercher(isbn);
    else erreur = "Cet ISBN n'est pas valide. Vérifiez les 10 ou 13 chiffres sous le code-barres.";
  }

  // Appelée par la caméra (Scanner) ou par la saisie, avec un ISBN déjà vérifié.
  async function chercher(isbn: string) {
    erreur = "";
    saisieIsbn = isbn;
    attente = "Recherche du livre…";
    const { data } = await base.auth.getSession();
    const rep = await fetch(`/api/isbn/${isbn}`, { headers: { Authorization: `Bearer ${data.session?.access_token ?? ""}` } }).catch(() => null);
    attente = "";
    if (!rep?.ok) {
      erreur = rep?.status === 401
        ? "Votre session a expiré. Reconnectez-vous, puis réessayez."
        : "La recherche n'a pas abouti. Vérifiez votre connexion, puis réessayez.";
      return;
    }
    proposition = await rep.json();
    const f = proposition!.fiche;
    champs = { titre: f.titre ?? "", auteur: f.auteur ?? "", editeur: f.editeur ?? "", annee: f.annee ?? "" };
  }

  // DEC-12 : la couverture (JPEG en base64, déjà réduite par Couverture) est lue par l'IA côté serveur.
  // DEC-14 : avec ses coins, le téléphone la détoure ; la photo d'origine n'est gardée nulle part.
  async function lireCouverture(image: string, largeur: number, hauteur: number) {
    erreur = "";
    attente = "Lecture de la couverture…";
    const { data } = await base.auth.getSession();
    const rep = await fetch("/api/couverture", {
      method: "POST",
      headers: { Authorization: `Bearer ${data.session?.access_token ?? ""}`, "Content-Type": "application/json" },
      body: JSON.stringify({ image, largeur, hauteur }),
    }).catch(() => null);
    attente = "";
    if (!rep?.ok) {
      erreur = rep?.status === 401
        ? "Votre session a expiré. Reconnectez-vous, puis réessayez."
        : "La couverture n'a pas pu être lue. Réessayez, ou saisissez le livre sans photo.";
      return;
    }
    const { coins, ...lu }: Omit<Proposition, "isbn" | "lue"> & { coins?: Coins } = await rep.json();
    photo = coins ? await detourer(image, coins).catch(() => null) : null;
    proposition = { ...lu, isbn: "", lue: true };
    champs = { titre: lu.fiche.titre ?? "", auteur: lu.fiche.auteur ?? "", editeur: lu.fiche.editeur ?? "", annee: "" };
  }

  // US-06 : un livre sans code-barres (ancien, hors commerce) se saisit à la main, sans ISBN.
  function saisirSansIsbn() {
    erreur = "";
    proposition = { isbn: "", trouve: false, fiche: {}, sources: {} };
    champs = { titre: "", auteur: "", editeur: "", annee: "" };
  }

  async function ajouter(e: SubmitEvent) {
    e.preventDefault();
    if (!proposition) return;
    erreur = "";
    attente = "Ajout du livre…";
    const fiche = { ...proposition.fiche };
    const sources = { ...proposition.sources };
    // DEC-14 : la photo détourée part dans Supabase Storage seulement maintenant, et passe avant l'image du catalogue.
    let chemin = "";
    if (photo) {
      const { data } = await base.auth.getSession();
      chemin = `${data.session?.user.id}/${crypto.randomUUID()}.jpg`;
      const { error: refus } = await base.storage.from("couvertures").upload(chemin, photo, { contentType: "image/jpeg" });
      if (refus) chemin = ""; // sans photo, le livre garde l'image du catalogue s'il en a une
      else {
        fiche.couverture = base.storage.from("couvertures").getPublicUrl(chemin).data.publicUrl;
        sources.couverture = "photo";
      }
    }
    const { error } = await base.from("livres").insert({
      isbn: proposition.isbn || null,
      titre: champs.titre.trim(),
      auteur: champs.auteur.trim() || null,
      editeur: champs.editeur.trim() || null,
      annee: Number(champs.annee) || null,
      couverture: fiche.couverture || null,
      ...mesurer(fiche, sources, champs),
    });
    attente = "";
    if (error) {
      // Pas de photo orpheline : sans livre, l'image envoyée est retirée.
      if (chemin) await base.storage.from("couvertures").remove([chemin]);
      erreur = "Le livre n'a pas pu être ajouté. Vérifiez votre connexion, puis réessayez.";
    } else fermer(true);
  }
</script>

<h2>Ajouter un livre</h2>

{#if !proposition && sansIsbn}
  <p>Le titre, l'auteur et l'éditeur seront lus sur la couverture. Vous les vérifierez avant l'ajout.</p>
  <Couverture lire={lireCouverture} occupe={!!attente} />
  <p>
    <button type="button" onclick={saisirSansIsbn} disabled={!!attente}>Saisir le livre sans photo</button>
    <button type="button" onclick={() => fermer(false)}>Annuler</button>
  </p>
{:else if !proposition}
  {#if !attente}<Scanner lu={chercher} />{/if}
  <form onsubmit={chercherSaisie}>
    <p>
      <label for="isbn">Ou tapez l'ISBN</label><br />
      <input id="isbn" bind:value={saisieIsbn} autocomplete="off" aria-describedby="aide-isbn" required />
      <br /><small id="aide-isbn">Les 10 ou 13 chiffres sous le code-barres, au dos du livre.</small>
    </p>
    <button type="submit" disabled={!!attente}>Chercher le livre</button>
    <button type="button" onclick={() => fermer(false)}>Annuler</button>
  </form>
  <p><button type="button" onclick={() => ((sansIsbn = true), (erreur = ""))} disabled={!!attente}>Mon livre n'a pas d'ISBN</button></p>
{:else}
  <form onsubmit={ajouter}>
    {#if proposition.lue && proposition.trouve}
      <p>Vérifiez ce qui a été lu sur la couverture, corrigez-le si besoin, puis ajoutez le livre.</p>
    {:else if proposition.lue}
      <p>Le titre n'a pas pu être lu sur la photo. Saisissez le livre à la main.</p>
    {:else if proposition.trouve}
      <p>Vérifiez la fiche, corrigez-la si besoin, puis ajoutez le livre.</p>
    {:else if proposition.isbn}
      <p>Aucune source ne connaît cet ISBN. Saisissez le livre à la main.</p>
    {:else}
      <p>Saisissez le livre à la main. Seul le titre est obligatoire.</p>
    {/if}
    {#if apercu || proposition.fiche.couverture}<img src={apercu || proposition.fiche.couverture} alt="Couverture du livre" width="120" />{/if}
    <p><label for="titre">Titre</label><br /><input id="titre" bind:value={champs.titre} required /></p>
    <p><label for="auteur">Auteur</label><br /><input id="auteur" bind:value={champs.auteur} /></p>
    <p><label for="editeur">Éditeur</label><br /><input id="editeur" bind:value={champs.editeur} /></p>
    <p><label for="annee">Année de l'édition</label><br /><input id="annee" bind:value={champs.annee} inputmode="numeric" pattern={"[0-9]{4}"} maxlength="4" /></p>
    {#if proposition.isbn}<p><small>ISBN {proposition.isbn}</small></p>{/if}
    {#if doublon}<p role="status">{doublon}</p>{/if}
    <button type="submit" disabled={!!attente}>{doublon ? "Ajouter quand même" : "Ajouter à ma bibliothèque"}</button>
    <button type="button" onclick={() => fermer(false)}>Annuler</button>
  </form>
{/if}

{#if attente}<p role="status">{attente}</p>{/if}
{#if erreur}<p role="alert">{erreur}</p>{/if}
