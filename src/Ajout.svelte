<script lang="ts">
  import { base } from "./lib/base.ts";
  import { isbn13, type Champ, type Notice, type Source } from "./lib/fiche.ts";
  import { mesurer, messageDoublon } from "./lib/ajout.ts";
  import Scanner from "./Scanner.svelte";

  let { fermer }: { fermer: (ajoute: boolean) => void } = $props();

  // lue : la fiche vient de la photo de la couverture (DEC-12).
  type Proposition = { isbn: string; trouve: boolean; fiche: Notice; sources: Partial<Record<Champ, Source>>; lue?: boolean };

  let saisieIsbn = $state("");
  let sansIsbn = $state(false);
  let proposition = $state<Proposition | null>(null);
  let champs = $state({ titre: "", auteur: "", editeur: "", annee: "" });
  let erreur = $state("");
  let attente = $state("");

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

  // Réduite à 1200 px en JPEG : la photo du téléphone pèse plusieurs Mo, l'IA n'en a pas besoin.
  async function reduire(fichier: File): Promise<string> {
    const image = await createImageBitmap(fichier);
    const echelle = Math.min(1, 1200 / Math.max(image.width, image.height));
    const toile = document.createElement("canvas");
    toile.width = Math.round(image.width * echelle);
    toile.height = Math.round(image.height * echelle);
    toile.getContext("2d")!.drawImage(image, 0, 0, toile.width, toile.height);
    return toile.toDataURL("image/jpeg", 0.85).split(",")[1];
  }

  // DEC-12 : la couverture est lue par l'IA côté serveur ; la photo n'est gardée nulle part.
  async function lireCouverture(e: Event) {
    const fichier = (e.currentTarget as HTMLInputElement).files?.[0];
    if (!fichier) return;
    erreur = "";
    attente = "Lecture de la couverture…";
    const image = await reduire(fichier).catch(() => null);
    if (!image) {
      attente = "";
      erreur = "Cette photo n'a pas pu être ouverte. Réessayez, ou saisissez le livre sans photo.";
      return;
    }
    const { data } = await base.auth.getSession();
    const rep = await fetch("/api/couverture", {
      method: "POST",
      headers: { Authorization: `Bearer ${data.session?.access_token ?? ""}`, "Content-Type": "application/json" },
      body: JSON.stringify({ image }),
    }).catch(() => null);
    attente = "";
    if (!rep?.ok) {
      erreur = rep?.status === 401
        ? "Votre session a expiré. Reconnectez-vous, puis réessayez."
        : "La couverture n'a pas pu être lue. Réessayez, ou saisissez le livre sans photo.";
      return;
    }
    const lu: Omit<Proposition, "isbn" | "lue"> = await rep.json();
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
    const { error } = await base.from("livres").insert({
      isbn: proposition.isbn || null,
      titre: champs.titre.trim(),
      auteur: champs.auteur.trim() || null,
      editeur: champs.editeur.trim() || null,
      annee: Number(champs.annee) || null,
      couverture: proposition.fiche.couverture || null,
      ...mesurer(proposition.fiche, proposition.sources, champs),
    });
    attente = "";
    if (error) erreur = "Le livre n'a pas pu être ajouté. Vérifiez votre connexion, puis réessayez.";
    else fermer(true);
  }
</script>

<h2>Ajouter un livre</h2>

{#if !proposition && sansIsbn}
  <p>Photographiez la couverture : le titre, l'auteur et l'éditeur seront lus pour vous. Vous les vérifierez avant l'ajout.</p>
  <p>
    <label for="photo-couverture">Photographier la couverture</label><br />
    <input id="photo-couverture" type="file" accept="image/*" capture="environment" onchange={lireCouverture} disabled={!!attente} />
  </p>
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
    {#if proposition.fiche.couverture}<img src={proposition.fiche.couverture} alt="Couverture du livre" width="120" />{/if}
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
