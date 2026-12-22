<script lang="ts">
  // « Compléter la fiche » (DEC-39) : les éditions du livre au catalogue, trouvées avec ce que la fiche a déjà ; on touche la sienne,
  // ou on scanne ou tape son ISBN. Une feuille dit ce que la fiche gagne ; rien n'est enregistré sans « Compléter la fiche » (RM-04).
  import { CROIX, EXCLAMATION, LOUPE, SANS_COUVERTURE } from "./lib/icones.ts";
  import { base, type Livre } from "./lib/base.ts";
  import { isbn13, type Champ, type Notice, type Source } from "./lib/fiche.ts";
  import type { Edition } from "./lib/etagere.ts";
  import { apport, NOMS, titreDeSerie, type Apport } from "./lib/completer.ts";
  import { vignette } from "./lib/photo.ts";
  import Scanner from "./Scanner.svelte";
  import Alerte from "./Alerte.svelte";

  let { livre, fermer }: { livre: Livre; fermer: (complete: Livre | null) => void } = $props();

  // isbn : le scan du code-barres, et la saisie de l'ISBN dessous, comme à l'ajout d'un livre.
  let mode = $state<"editions" | "isbn">("editions");
  let editions = $state<Edition[] | null>(null);
  let erreur = $state("");
  let attente = $state("");
  let saisieIsbn = $state("");
  let erreurIsbn = $state("");
  let sansImage = $state<string[]>([]);
  // Les couvertures des éditions arrivent après la liste (plusieurs secondes) ; tant qu'on les cherche, leur place reste grise.
  let images = $state<"recherche" | "finies">("recherche");
  // Ce qu'on propose d'ajouter à la fiche : le nom de ce qu'on a choisi, et son apport.
  let choix = $state<{ nom: string; note?: string; apport: Apport } | null>(null);
  let feuille = $state<HTMLDialogElement>();
  let titre = $state<HTMLElement>();
  $effect(() => titre?.focus());
  $effect(() => {
    document.title = "Compléter la fiche · Mes livres";
  });
  $effect(() => {
    if (choix) feuille?.showModal();
  });

  const jeton = async () => `Bearer ${(await base.auth.getSession()).data.session?.access_token ?? ""}`;
  const messageRep = (rep: Response | null) =>
    rep?.status === 401 ? "Votre session a expiré. Reconnectez-vous, puis réessayez." : "La recherche n'a pas abouti. Vérifiez votre connexion, puis réessayez.";

  // Les éditions, cherchées dès l'ouverture : rien à taper.
  $effect(() => {
    let fini = false;
    (async () => {
      const rep = await fetch("/api/editions", {
        method: "POST",
        headers: { Authorization: await jeton(), "Content-Type": "application/json" },
        body: JSON.stringify({ titre: livre.titre, auteur: livre.auteur ?? "", editeur: livre.editeur ?? "" }),
      }).catch(() => null);
      const liste: Edition[] | undefined = rep?.ok ? (await rep.json().catch(() => null))?.editions : undefined;
      if (fini) return;
      if (liste) {
        editions = liste;
        chercherImages(liste);
      }
      else {
        editions = [];
        erreur = rep?.status === 401 ? messageRep(rep) : "Le catalogue n'a pas répondu. Vous pouvez scanner ou saisir l'ISBN du livre.";
      }
    })();
    return () => (fini = true);
  });

  async function chercherImages(liste: Edition[]) {
    const avecIsbn = liste.filter((e) => e.isbn);
    if (avecIsbn.length) {
      const rep = await fetch("/api/images", {
        method: "POST",
        headers: { Authorization: await jeton(), "Content-Type": "application/json" },
        body: JSON.stringify({ editions: avecIsbn.map((e) => ({ isbn: e.isbn, auteur: livre.auteur || e.auteur })) }),
      }).catch(() => null);
      const trouvees: (Edition["couverture"] | null)[] | undefined = rep?.ok ? (await rep.json().catch(() => null))?.images : undefined;
      // editions est l'état de l'écran : on y écrit, pas dans la liste reçue.
      trouvees?.forEach((c, i) => {
        const e = editions?.find((x) => x.isbn === avecIsbn[i].isbn);
        if (c && e) e.couverture = c;
      });
    }
    images = "finies";
  }

  const decrire = (e: Edition) => [e.editeur, e.collection && `collection ${e.collection}`].filter(Boolean).join(", ") || "Éditeur inconnu";
  const details = (e: Edition) => [e.annee, e.pages && `${e.pages} pages`, e.isbn && `ISBN ${e.isbn}`].filter(Boolean).join(" · ");

  function choisirEdition(e: Edition) {
    const fiche: Notice & { isbn?: string } = { titre: e.titre, auteur: e.auteur, editeur: e.editeur, annee: e.annee, isbn: e.isbn, couverture: e.couverture?.url };
    const sources: Partial<Record<Champ, Source>> = { auteur: "bnf", editeur: "bnf", annee: "bnf", ...(e.couverture && { couverture: e.couverture.source }) };
    choix = { nom: [decrire(e), e.annee].filter(Boolean).join(", "), apport: apport(livre, fiche, sources) };
  }

  function chercherSaisie(ev: SubmitEvent) {
    ev.preventDefault();
    const isbn = isbn13(saisieIsbn);
    if (isbn) chercherIsbn(isbn);
    else erreurIsbn = "Cet ISBN n'est pas valide. Vérifiez les 10 ou 13 chiffres.";
  }

  // Un ISBN scanné ou tapé : la fiche de la cascade (RM-09), comme à l'ajout. Introuvable, l'ISBN seul est proposé.
  async function chercherIsbn(isbn: string) {
    erreur = erreurIsbn = "";
    saisieIsbn = isbn;
    attente = "Recherche du livre…";
    const rep = await fetch(`/api/isbn/${isbn}`, { headers: { Authorization: await jeton() } }).catch(() => null);
    const r: { trouve: boolean; fiche: Notice; sources: Partial<Record<Champ, Source>> } | null = rep?.ok ? await rep.json().catch(() => null) : null;
    attente = "";
    if (!r?.fiche) return (erreur = messageRep(rep));
    choix = {
      nom: r.trouve ? [r.fiche.titre, r.fiche.editeur, r.fiche.annee].filter(Boolean).join(", ") : `ISBN ${isbn}`,
      note: r.trouve ? undefined : "Cet ISBN n'est pas au catalogue : seul l'ISBN peut être ajouté.",
      apport: apport(livre, { ...r.fiche, isbn }, r.sources),
    };
  }

  async function enregistrer() {
    if (!choix?.apport.gagnes.length) return;
    erreur = "";
    attente = "Enregistrement…";
    const { data, error } = await base.from("livres").update(choix.apport.maj).eq("id", livre.id).select().single<Livre>();
    attente = "";
    if (error || !data) return (erreur = "La fiche n'a pas pu être complétée. Vérifiez votre connexion, puis réessayez.");
    feuille?.close();
    fermer(data);
  }

  const SCAN = "M4 8V5h3M17 5h3v3M20 16v3h-3M7 19H4v-3M8 9v6M11 9v6M14 9v6M17 9v6";
</script>

{#snippet picto(chemin: string)}
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d={chemin} /></svg>
{/snippet}

<span class="lecteur" role="status">{attente}</span>

<div class="tete" class:tete-cheval={mode === "isbn"} style={mode === "isbn" ? "--bande: 150px" : undefined}>
  <div class="barre">
    <h1 class="titre-ecran" bind:this={titre} tabindex="-1">Compléter la fiche</h1>
    <button type="button" class="picto" aria-label="Fermer sans rien changer" onclick={() => fermer(null)} disabled={!!attente}>{@render picto(CROIX)}</button>
  </div>
  <p class="livre-lu">{[livre.titre, livre.auteur, livre.editeur].filter(Boolean).join(" · ")}</p>
  {#if mode === "isbn"}
    <p class="consigne">Visez le code-barres, au dos du livre.</p>
    {#if attente}<div class="viseur viseur-attente"><p><span class="roue" aria-hidden="true"></span>{attente}</p></div>{:else}<Scanner lu={chercherIsbn} />{/if}
  {/if}
</div>

{#if mode === "isbn"}
  <form class="champs" onsubmit={chercherSaisie}>
    <p class="champ">
      <label for="isbn-completer">Ou saisissez l'ISBN</label>
      <input
        id="isbn-completer" bind:value={saisieIsbn} inputmode="numeric" autocomplete="off" required
        aria-invalid={erreurIsbn ? "true" : undefined}
        aria-describedby={erreurIsbn ? "erreur-isbn-completer aide-isbn-completer" : "aide-isbn-completer"}
        oninput={() => (erreurIsbn = "")}
      />
      {#if erreurIsbn}
        <span id="erreur-isbn-completer" class="erreur-champ" role="alert">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d={EXCLAMATION} /></svg>
          {erreurIsbn}
        </span>
      {/if}
      <span id="aide-isbn-completer" class="aide">Les 10 ou 13 chiffres, sous le code-barres, au dos du livre ou dans ses dernières pages.</span>
    </p>
    {#if erreur}<Alerte message={erreur} />{/if}
    <button type="submit" class="btn-secondaire" disabled={!!attente}>
      {#if attente}<span class="roue" aria-hidden="true"></span>{attente}{:else}{@render picto(LOUPE)}Chercher le livre{/if}
    </button>
  </form>
  <p class="suite"><button type="button" class="btn-lien" onclick={() => ((mode = "editions"), (erreur = erreurIsbn = ""))} disabled={!!attente}>Revenir aux éditions</button></p>
{:else}
  {#if editions === null}
    <p class="intro"><span class="roue" aria-hidden="true"></span> Recherche des éditions au catalogue…</p>
    <div aria-hidden="true">{#each [1, 2, 3] as i (i)}<div class="fantome"></div>{/each}</div>
  {:else}
    {#if erreur}<div class="alerte-haut"><Alerte message={erreur} /></div>{/if}
    {#if editions.length}
      <p class="intro">{editions.length > 1 ? `${editions.length} éditions trouvées au catalogue. Touchez la vôtre.` : "1 édition trouvée au catalogue. Touchez-la si c'est la vôtre."}</p>
      <ul class="editions">
        {#each editions as e, i (i)}
          <li>
            <button type="button" class="edition" onclick={() => choisirEdition(e)}>
              {#if e.couverture && !sansImage.includes(e.couverture.url)}
                <img class="vignette" src={vignette(e.couverture.url)} alt="" loading="lazy" onerror={() => (sansImage = [...sansImage, e.couverture!.url])} />
              {:else if images === "recherche" && e.isbn}
                <span class="vignette"></span>
              {:else}
                <span class="vignette sans-couverture">{@render picto(SANS_COUVERTURE)}<span class="lecteur">Pas de couverture</span></span>
              {/if}
              <span>
                <span class="nom">{decrire(e)}</span>
                <span class="details">{details(e)}</span>
                {#if e.memeEditeur && livre.editeur}<span class="marque">✓ L'éditeur de votre fiche</span>{/if}
              </span>
            </button>
          </li>
        {/each}
      </ul>
    {:else if !erreur}
      <p class="intro">Aucune édition de ce livre n'a été trouvée au catalogue.</p>
      {#if titreDeSerie(livre.titre)}
        <!-- Le catalogue range souvent un tome sous son propre titre, sans le nom de la série. -->
        <p class="intro">Ce titre semble être celui d'une série : le catalogue range souvent chaque tome sous son propre titre. Essayez avec le titre du livre (« Modifier »), ou scannez ou saisissez son ISBN.</p>
      {:else}
        <p class="intro">Scannez ou saisissez son ISBN.</p>
      {/if}
    {/if}
    <div class="autre">
      {#if editions.length}<p class="question-autre">Votre édition n'est pas là ?</p>{/if}
      <button type="button" class="btn-secondaire" onclick={() => ((mode = "isbn"), (erreur = ""))}>{@render picto(SCAN)}Scanner ou saisir l'ISBN</button>
    </div>
  {/if}
{/if}

<dialog class="feuille" bind:this={feuille} aria-labelledby="gain-titre" onclose={() => (choix = null)}>
  {#if choix}
    <p id="gain-titre" class="question">{choix.nom}</p>
    {#if choix.note}<p>{choix.note}</p>{/if}
    {#if choix.apport.gagnes.length}
      <p>La fiche gagne :</p>
      <ul class="gains">
        {#each choix.apport.gagnes as g (g.champ)}
          <li>
            <span>{NOMS[g.champ]}</span>
            {#if g.champ === "couverture"}<img src={vignette(g.valeur)} alt="La nouvelle couverture" />{:else}<span>{g.valeur}</span>{/if}
          </li>
        {/each}
        {#each choix.apport.gardes as g (g.champ)}
          <li><span>{NOMS[g.champ]}</span><span class="garde">Gardé : {g.garde} (au catalogue : {g.catalogue})</span></li>
        {/each}
      </ul>
    {:else}
      <p>Cette édition n'apporte rien de nouveau à la fiche.</p>
    {/if}
    {#if erreur}<Alerte message={erreur} />{/if}
    {#if choix.apport.gagnes.length}
      <button type="button" class="btn-principal" onclick={enregistrer} disabled={!!attente}>
        {#if attente}<span class="roue" aria-hidden="true"></span>{attente}{:else}Compléter la fiche{/if}
      </button>
    {/if}
    <!-- svelte-ignore a11y_autofocus : le choix qui ne change rien reçoit le focus -->
    <button type="button" class="btn-lien" onclick={() => feuille?.close()} disabled={!!attente} autofocus>{choix.apport.gagnes.length ? "Annuler" : "Fermer"}</button>
  {/if}
</dialog>

<style>
  .titre-ecran:focus { outline: none; }
  .livre-lu { margin: 0 0 4px; overflow-wrap: anywhere; }
  .tete-cheval .livre-lu { margin-bottom: 16px; }
  .intro { display: flex; align-items: center; gap: 8px; margin: 16px 0 8px; font-size: 0.9375rem; }
  .alerte-haut { margin-top: 16px; }
  .consigne { margin: 0 0 12px; color: var(--color-ink-2); }
  .suite { margin: 8px 0 0; text-align: center; }

  .editions { margin: 0; padding: 0; list-style: none; border-top: 1px solid var(--color-rule); }
  .editions li { border-bottom: 1px solid var(--color-rule); }
  .edition {
    display: grid; grid-template-columns: 48px 1fr; gap: 14px; width: 100%; padding: 12px 0; text-align: left;
    border: 0; background: none; color: inherit; font: inherit; cursor: pointer;
  }
  .edition:hover { background: var(--color-paper-2); }
  .edition > span { display: grid; align-content: start; gap: 2px; min-width: 0; }
  .vignette {
    display: block; width: 48px; height: 72px; object-fit: cover;
    border-radius: var(--radius-cover); background: var(--color-paper-3); outline: 1px solid var(--color-rule); outline-offset: -1px;
  }
  .sans-couverture { display: grid; place-items: center; color: var(--color-muted); background: var(--color-paper); outline: 1px dashed var(--color-muted); }
  .sans-couverture :global(svg) { width: 20px; height: 20px; }
  .nom { color: var(--color-ink); font-weight: 600; overflow-wrap: anywhere; }
  .details { color: var(--color-muted); font-size: 0.875rem; font-variant-numeric: tabular-nums; overflow-wrap: anywhere; }
  .marque { margin-top: 4px; color: var(--color-ink); font-size: 0.8125rem; font-weight: 600; }

  .autre { margin-top: 16px; }
  .question-autre { margin: 0 0 8px; color: var(--color-ink); font-weight: 600; }
  .btn-secondaire :global(svg) { width: 20px; height: 20px; flex: none; }
  .champs .btn-secondaire :global(svg) { margin-top: -2px; } /* la loupe est dessinée un peu bas dans son carré */

  .gains { margin: 0; padding: 0; list-style: none; border-top: 1px solid var(--color-rule); }
  .gains li { display: grid; grid-template-columns: 8.5rem 1fr; gap: 12px; align-items: center; padding: 10px 0; border-bottom: 1px solid var(--color-rule); font-size: 0.9375rem; }
  .gains li > span:first-child { color: var(--color-muted); }
  .gains img { width: 36px; height: 54px; object-fit: cover; border-radius: var(--radius-cover); }
  .garde { color: var(--color-muted); overflow-wrap: anywhere; }
</style>
