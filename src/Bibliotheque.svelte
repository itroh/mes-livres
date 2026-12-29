<script lang="ts">
  import { COCHE, CROIX, LOUPE, SANS_COUVERTURE } from "./lib/icones.ts";
  import { base, type Livre } from "./lib/base.ts";
  import Ajout from "./Ajout.svelte";
  import FicheLivre from "./FicheLivre.svelte";
  import Alerte from "./Alerte.svelte";
  import Pret from "./Pret.svelte";
  import { dejaSaisis } from "./lib/ajout.ts";
  import { vignette } from "./lib/photo.ts";
  import { cle, filtrer, regrouper, trier, SANS_FILTRE, type Filtres, type Tri } from "./lib/liste.ts";

  let { email }: { email: string } = $props();

  // La RLS ne renvoie que les livres de la personne connectée (RM-06).
  // Supabase rend 1 000 lignes au plus par requête : on lit par pages, triées aussi par id pour qu'aucune ligne ne saute.
  async function charger() {
    const livres: Livre[] = [];
    for (let de = 0; ; de += 1000) {
      const { data, error } = await base
        .from("livres")
        .select("id, isbn, titre, auteur, editeur, annee, couverture, ajoute_le, sources, champs_corriges, lieu, pret_sens, pret_nom")
        .order("ajoute_le", { ascending: false })
        .order("id")
        .range(de, de + 999);
      if (error) throw error;
      livres.push(...(data as Livre[]));
      if (data.length < 1000) return livres;
    }
  }

  let chargement = $state(charger());
  // Une couverture qui ne se charge pas (lien mort, source en panne) est traitée comme absente.
  let sansImage = $state(new Set<string>());
  let ajout = $state(false);
  // L'ajout ouvert par « Mon livre n'a pas de code-barres » commence par la couverture.
  let sansCode = $state(false);
  // La fiche ouverte (PARCOURS ⑥), ou null pour la liste.
  let ouvert = $state<Livre | null>(null);
  // La feuille du compte : l'adresse de connexion et « Me déconnecter » (DEC-19).
  let compte = $state<HTMLDialogElement>();

  // Chercher, trier, filtrer (US-10, DEC-23). Seul le tri est retenu d'une fois sur l'autre, sur ce téléphone.
  const CLE_TRI = "mes-livres:tri";
  const triRetenu = localStorage.getItem(CLE_TRI);
  let tri = $state<Tri>(triRetenu === "titre" || triRetenu === "auteur" ? triRetenu : "date");
  let recherche = $state("");
  let rechercheOuverte = $state(false);
  let filtres = $state<Filtres>({ ...SANS_FILTRE });
  // La feuille travaille sur un brouillon : rien ne change tant qu'on n'a pas touché « Voir ».
  let brouillon = $state<Filtres & { tri: Tri }>({ ...SANS_FILTRE, tri: "date" });
  let feuilleFiltres = $state<HTMLDialogElement>();
  const filtresActifs = $derived(!!(filtres.pret || filtres.personne || filtres.lieu || filtres.afficher));
  const PRET = { non: "Non prêté", a: "Prêté à", par: "Prêté par" } as const;
  const AFFICHER = { double: "En double", "sans-isbn": "Sans ISBN" } as const;
  const actifs = $derived([
    ...(recherche.trim() ? [{ libelle: `«\u00a0${recherche.trim()}\u00a0»`, retirer: () => (recherche = "") }] : []),
    ...(filtres.pret ? [{ libelle: PRET[filtres.pret], retirer: () => (filtres.pret = "") }] : []),
    ...(filtres.personne ? [{ libelle: filtres.personne, retirer: () => (filtres.personne = "") }] : []),
    ...(filtres.lieu ? [{ libelle: filtres.lieu, retirer: () => (filtres.lieu = "") }] : []),
    ...(filtres.afficher ? [{ libelle: AFFICHER[filtres.afficher], retirer: () => (filtres.afficher = "") }] : []),
  ]);

  function ouvrirFiltres() {
    brouillon = { ...filtres, tri };
    feuilleFiltres?.showModal();
  }

  function appliquerFiltres(e: SubmitEvent) {
    e.preventDefault();
    const { tri: choisi, ...choisis } = brouillon;
    tri = choisi;
    localStorage.setItem(CLE_TRI, choisi);
    filtres = choisis;
    feuilleFiltres?.close();
  }

  function toutEffacer() {
    recherche = "";
    filtres = { ...SANS_FILTRE };
  }

  // La liste rechargée ne remplace l'ancienne qu'une fois prête : pas de lignes fantômes, pas de saut. Un échec garde l'ancienne,
  // et seul le dernier rechargement compte (deux peuvent se croiser).
  let dernier = 0;
  function recharger() {
    const n = ++dernier;
    const p = charger();
    p.then(
      () => {
        if (n === dernier) chargement = p;
      },
      () => {},
    );
  }

  // Au retour à la liste : la même position, et le focus sur le livre qu'on avait ouvert.
  // DEC-31 : la fiche et l'ajout ont leur entrée dans l'historique, pour que le retour du téléphone (geste ou bouton) y ramène.
  let position = 0;
  let quitte = "";
  function quitterListe(id = "") {
    position = scrollY;
    quitte = id;
    history.pushState({ ecran: true }, "");
  }
  // Le titre de l'onglet suit l'écran (DEC-37) : la fiche et l'ajout ont le leur.
  $effect(() => {
    if (!ouvert && !ajout) document.title = "Ma bibliothèque · Mes livres";
  });

  // C'est l'appli qui rend la position de la liste (revenir), pas le navigateur.
  history.scrollRestoration = "manual";
  // Fermé par l'appli : on retire aussi son entrée de l'historique.
  const retirerEntree = () => history.state?.ecran && history.back();
  // Fermé par le retour du téléphone : on ne sait pas si le livre a changé, la liste est relue (sans clignoter).
  $effect(() => {
    const retour = () => {
      if (!ouvert && !ajout) return;
      ouvert = null;
      ajout = false;
      recharger();
      revenir();
    };
    addEventListener("popstate", retour);
    return () => removeEventListener("popstate", retour);
  });
  function revenir() {
    requestAnimationFrame(() => {
      scrollTo(0, position);
      document.querySelector<HTMLElement>(`[data-id="${quitte}"]`)?.focus({ preventScroll: true });
    });
  }

  function fermerFiche(change: boolean) {
    retirerEntree();
    ouvert = null;
    if (change) recharger();
    revenir();
  }

  function fermerAjout(ajoute: boolean) {
    retirerEntree();
    ajout = false;
    if (ajoute) recharger();
    revenir();
  }
</script>

{#snippet iconeScan()}
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
    <path d="M3 7V4h3M18 4h3v3M21 17v3h-3M6 20H3v-3M7 8v8M10 8v8M13 8v8M16 8v8" />
  </svg>
{/snippet}

{#if ajout}
  {#await chargement then livres}<Ajout fermer={fermerAjout} {livres} {sansCode} />{/await}
{:else if ouvert}
  {#await chargement then livres}
    {#key ouvert.id}
      <FicheLivre livre={ouvert} {livres} fermer={fermerFiche} ouvrir={(autre, change) => {
        if (change) recharger();
        ouvert = autre;
      }} />
    {/key}
  {/await}
{:else}
  <header class="tete">
    <div class="barre">
      <span></span>
      <button type="button" class="picto" aria-label="Mon compte" onclick={() => compte?.showModal()}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0M4 21c1-4 4-6 8-6s7 2 8 6" />
        </svg>
      </button>
    </div>
    <div class="titre-ligne">
      <div>
        <h1>Ma bibliothèque</h1>
        {#await chargement then livres}
          {@const n = filtrer(livres, recherche, filtres).length}
          {#if livres.length > 0}
            <p class="nombre" aria-live="polite">{n} {n > 1 ? "livres" : "livre"}{#if n !== livres.length}{` sur ${livres.length}`}{/if}</p>
          {/if}
        {/await}
      </div>
      {#await chargement then livres}
        {#if livres.length > 0}
          <!-- Ces deux pictos ne servent qu'à la liste (DEC-23) ; un point dit qu'une recherche ou un filtre est en cours. -->
          <span class="pictos">
            <button type="button" class="picto" class:marque={!!recherche.trim()} aria-label="Chercher un livre" aria-expanded={rechercheOuverte} onclick={() => (rechercheOuverte = true)}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d={LOUPE} /></svg>
            </button>
            <button type="button" class="picto" class:marque={filtresActifs} aria-label="Trier et filtrer" onclick={ouvrirFiltres}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16M7 12h10M10 18h4" /></svg>
            </button>
          </span>
        {/if}
      {/await}
    </div>
  </header>

  {#if rechercheOuverte}
    <form class="recherche" role="search" onsubmit={(e) => ((e.preventDefault(), (rechercheOuverte = false)))}>
      <span class="champ-recherche">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d={LOUPE} /></svg>
        <!-- svelte-ignore a11y_autofocus : le champ s'ouvre parce qu'on veut y taper -->
        <input type="search" bind:value={recherche} placeholder="Titre ou auteur" aria-label="Titre ou auteur" enterkeyhint="search" autocomplete="off" autofocus />
      </span>
      <button type="button" class="btn-lien" onclick={() => ((recherche = ""), (rechercheOuverte = false))}>Annuler</button>
    </form>
  {:else if actifs.length}
    <div class="actifs">
      {#each actifs as a (a.libelle)}
        <button type="button" class="puce" aria-label="Retirer {a.libelle}" onclick={a.retirer}>
          {a.libelle}<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17" /></svg>
        </button>
      {/each}
      <button type="button" class="btn-lien" onclick={toutEffacer}>Tout effacer</button>
    </div>
  {/if}

  <dialog class="feuille" bind:this={compte} aria-labelledby="compte-titre">
    <p id="compte-titre" class="question">Mon compte</p>
    <p>Votre adresse de connexion : <strong class="adresse">{email}</strong></p>
    <button type="button" class="btn-principal" onclick={() => base.auth.signOut()}>Me déconnecter</button>
    <!-- svelte-ignore a11y_autofocus : le choix qui ne change rien reçoit le focus -->
    <button type="button" class="btn-lien" onclick={() => compte?.close()} autofocus>Fermer</button>
  </dialog>

  {#await chargement}
    <div role="status">
      <span class="lecteur">Chargement de votre bibliothèque…</span>
      {#each [1, 2, 3, 4] as n (n)}<div class="fantome" aria-hidden="true"></div>{/each}
    </div>
  {:then livres}
    {#if livres.length === 0}
      <section class="vide">
        <p class="vide-titre">Votre bibliothèque est vide.</p>
        <p>Scannez le code-barres d'un livre : son titre et son auteur s'affichent seuls.</p>
        <button type="button" class="btn-principal" onclick={() => (quitterListe(), (sansCode = false), (ajout = true))}>
          {@render iconeScan()}Scanner mon premier livre
        </button>
        <p class="sans-code"><button type="button" class="btn-lien" onclick={() => (quitterListe(), (sansCode = true), (ajout = true))}>Mon livre n'a pas de code-barres</button></p>
      </section>
    {:else}
      {@const tries = trier(filtrer(livres, recherche, filtres), tri)}
      {@const visibles = filtres.afficher === "double" ? regrouper(tries) : tries}
      {@const titresDoubles = new Set(visibles.map(cle)).size}
      {@const nBrouillon = filtrer(livres, recherche, brouillon).length}
      {#if visibles.length === 0}
        <section class="aucun" role="status">
          {#if recherche.trim()}
            <p class="vide-titre">Aucun livre ne correspond à {`«\u00a0${recherche.trim()}\u00a0».`}</p>
            <p>Vérifiez l'orthographe, ou cherchez un autre mot.</p>
          {:else}
            <p class="vide-titre">Aucun livre ne correspond à ces filtres.</p>
            <p>Retirez un filtre pour voir plus de livres.</p>
          {/if}
          <button type="button" class="btn-lien" onclick={toutEffacer}>{filtresActifs ? "Tout effacer" : "Effacer la recherche"}</button>
        </section>
      {/if}
      {#if filtres.afficher === "double" && visibles.length}
        <p class="groupe">{titresDoubles} {titresDoubles > 1 ? "titres" : "titre"} en double</p>
      {/if}
      <ul class="livres">
        {#each visibles as livre (livre.id)}
          <li>
            <button type="button" class="ligne" data-id={livre.id} onclick={() => (quitterListe(livre.id), (ouvert = livre))}>
            {#if livre.couverture && !sansImage.has(livre.id)}
              <img
                class="couverture"
                src={vignette(livre.couverture)}
                alt=""
                loading="lazy"
                onerror={() => (sansImage = new Set(sansImage).add(livre.id))}
              />
            {:else}
              <span class="couverture sans-couverture">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d={SANS_COUVERTURE} />
                </svg>
                <span class="lecteur">Pas de couverture</span>
              </span>
            {/if}
            <span class="texte">
              <span class="titre">{livre.titre}</span>
              <span class="auteur">{#if livre.auteur}{livre.auteur}{:else}<span class="inconnu">Auteur inconnu</span>{/if}</span>
              {#if livre.lieu}
                <span class="lieu">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M12 21s-6-5.5-6-11a6 6 0 0 1 12 0c0 5.5-6 11-6 11zM14.2 10a2.2 2.2 0 1 1-4.4 0 2.2 2.2 0 0 1 4.4 0" />
                  </svg>
                  <span class="lecteur">Lieu :</span>{livre.lieu}
                </span>
              {/if}
              {#if livre.pret_sens && livre.pret_nom}<span class="pret"><Pret sens={livre.pret_sens} nom={livre.pret_nom} /></span>{/if}
            </span>
            {#if livre.annee}
              <span class="annee">{livre.annee}</span>
            {:else}
              <span class="annee inconnu">Année inconnue</span>
            {/if}
            </button>
          </li>
        {/each}
      </ul>
      <div class="action">
        <button type="button" class="btn-principal" onclick={() => (quitterListe(), (sansCode = false), (ajout = true))}>
          {@render iconeScan()}Ajouter un livre
        </button>
      </div>

      <dialog class="feuille" bind:this={feuilleFiltres} aria-labelledby="filtres-titre">
        <form class="filtres" onsubmit={appliquerFiltres}>
          <div class="haut-feuille">
            <p id="filtres-titre" class="question">Trier et filtrer</p>
            <!-- Fermer sans rien changer : le brouillon est oublié (Échap fait de même). -->
            <button type="button" class="picto" aria-label="Fermer sans rien changer" onclick={() => feuilleFiltres?.close()}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d={CROIX} /></svg>
            </button>
          </div>
          <fieldset class="champ">
            <legend>Trier par</legend>
            <div class="segments">
              {#each [["titre", "Titre"], ["auteur", "Auteur"], ["date", "Date d'ajout"]] as const as [valeur, libelle] (valeur)}
                <label>
                  <input type="radio" name="tri" value={valeur} bind:group={brouillon.tri} />
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d={COCHE} /></svg>
                  {libelle}
                </label>
              {/each}
            </div>
          </fieldset>
          <fieldset class="champ">
            <legend>Prêt</legend>
            <div class="segments">
              {#each [["", "Tous"], ["non", "Non prêté"], ["a", "Prêté à"], ["par", "Prêté par"]] as const as [valeur, libelle] (valeur)}
                <label>
                  <input type="radio" name="pret-filtre" value={valeur} bind:group={brouillon.pret} />
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d={COCHE} /></svg>
                  {libelle}
                </label>
              {/each}
            </div>
          </fieldset>
          {#if brouillon.pret !== "non"}
            <p class="champ">
              <label for="filtre-personne">Personne</label>
              <select id="filtre-personne" bind:value={brouillon.personne}>
                <option value="">Toutes les personnes</option>
                {#each dejaSaisis(livres.map((l) => l.pret_nom)) as nom (nom)}<option value={nom}>{nom}</option>{/each}
              </select>
            </p>
          {/if}
          <p class="champ">
            <label for="filtre-lieu">Lieu</label>
            <select id="filtre-lieu" bind:value={brouillon.lieu}>
              <option value="">Tous les lieux</option>
              {#each dejaSaisis(livres.map((l) => l.lieu)) as lieu (lieu)}<option value={lieu}>{lieu}</option>{/each}
            </select>
          </p>
          <fieldset class="champ">
            <legend>Afficher</legend>
            <div class="segments">
              {#each [["", "Tous"], ["double", "En double"], ["sans-isbn", "Sans ISBN"]] as const as [valeur, libelle] (valeur)}
                <label>
                  <input type="radio" name="afficher" value={valeur} bind:group={brouillon.afficher} />
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d={COCHE} /></svg>
                  {libelle}
                </label>
              {/each}
            </div>
          </fieldset>
          <button type="submit" class="btn-principal">
            {nBrouillon === 0 ? "Aucun livre ne correspond" : `Voir ${nBrouillon} ${nBrouillon > 1 ? "livres" : "livre"}`}
          </button>
          <button type="button" class="btn-lien" onclick={() => (brouillon = { ...brouillon, ...SANS_FILTRE })}>Tout effacer</button>
        </form>
      </dialog>
    {/if}
  {:catch}
    <div class="erreur">
      <Alerte message="Votre bibliothèque n'a pas pu être chargée. Vérifiez votre connexion." reessayer={() => (chargement = charger())} />
    </div>
  {/await}
{/if}

<style>
  h1 {
    margin: 0;
    color: var(--color-ink);
    font: 700 2rem/1.05 var(--font);
    letter-spacing: -0.04em;
    overflow-wrap: break-word;
  }
  .titre-ligne { display: flex; align-items: flex-end; justify-content: space-between; gap: 8px; }
  .pictos { display: flex; margin-right: -12px; }
  /* Une recherche ou un filtre en cours : un point sur le picto, en plus de la pastille sous l'aplat. */
  .picto.marque { position: relative; }
  .picto.marque::after {
    content: ""; position: absolute; top: 8px; right: 8px; width: 9px; height: 9px; border-radius: 50%;
    background: var(--color-ink); outline: 2px solid var(--color-aplat);
  }
  .recherche, .actifs {
    position: sticky; top: 0; z-index: 1; margin: 0 -20px; padding: 12px 20px;
    background: var(--color-paper); border-bottom: 1px solid var(--color-rule);
  }
  .recherche { display: flex; gap: 12px; align-items: center; }
  .champ-recherche { position: relative; flex: 1; display: flex; }
  .champ-recherche svg { position: absolute; left: 12px; top: 13px; width: 18px; height: 18px; color: var(--color-muted); pointer-events: none; }
  .champ-recherche input {
    flex: 1; min-width: 0; min-height: 44px; padding: 0 12px 0 38px; font: inherit;
    border: 1px solid var(--color-field-border); border-radius: var(--radius-control); background: var(--color-paper); color: var(--color-ink);
  }
  .champ-recherche input:focus-visible { outline-offset: 0; border-color: var(--color-accent); }
  .actifs { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
  .actifs .btn-lien { margin-left: 4px; font-size: 0.875rem; }
  /* Une recherche ou un filtre en cours : une pastille noire, qu'on retire d'un geste. */
  .puce {
    display: inline-flex; align-items: center; gap: 2px; min-height: 32px; height: 32px; padding: 0 6px 0 12px;
    border: 0; border-radius: 999px; background: var(--color-ink); color: var(--color-paper);
    font: 600 0.875rem/1.2 var(--font); cursor: pointer; position: relative;
  }
  /* 32 px à l'œil, 44 px sous le doigt. */
  .puce::before { content: ""; position: absolute; inset: -6px 0; }
  .puce svg { width: 16px; height: 16px; }
  .aucun { padding-top: 24px; }
  .groupe { margin: 16px 0 0; color: var(--color-muted); font-size: 0.875rem; font-weight: 600; }
  .aucun p { margin: 0 0 4px; }
  .filtres { display: grid; gap: 16px; }
  .haut-feuille { display: flex; align-items: center; justify-content: space-between; margin: -10px -12px -4px 0; }
  .filtres .btn-lien { justify-self: center; }
  .nombre { margin: 6px 0 0; color: var(--color-muted); font-size: 0.9375rem; font-variant-numeric: tabular-nums; }
  .adresse { color: var(--color-ink); overflow-wrap: anywhere; }
  .erreur { padding-top: 20px; }

  .livres { margin: 0; padding: 0; list-style: none; }
  .livres li { border-bottom: 1px solid var(--color-rule); }
  /* Toute la ligne ouvre la fiche du livre (DESIGN.md, Ligne de livre). */
  .ligne {
    display: grid; grid-template-columns: 48px minmax(0, 1fr) auto; gap: 16px; align-items: start;
    width: 100%; min-height: 44px; padding: 16px 4px;
    border: 0; background: none; color: inherit; font: inherit; text-align: left; cursor: pointer;
    transition: background-color var(--dur-micro) var(--ease-out);
  }
  .ligne:hover { background: var(--color-paper-2); }
  .ligne:active { background: var(--color-paper-3); }
  .couverture {
    display: block; width: 48px; height: 72px; object-fit: cover;
    border-radius: var(--radius-cover); background: var(--color-paper-3);
    outline: 1px solid var(--color-rule); outline-offset: -1px;
  }
  .sans-couverture {
    display: grid; place-items: center; color: var(--color-muted);
    background: var(--color-paper); outline: 1px dashed var(--color-muted);
  }
  .sans-couverture svg { width: 22px; height: 22px; }
  .texte { display: block; min-width: 0; }
  .titre { display: block; margin: 0; color: var(--color-ink); font-weight: 600; line-height: 1.3; overflow-wrap: break-word; }
  .auteur { display: block; margin: 2px 0 0; font-size: 0.9375rem; overflow-wrap: break-word; }
  .lieu { display: flex; align-items: flex-start; gap: 4px; margin: 4px 0 0; color: var(--color-muted); font-size: 0.875rem; overflow-wrap: anywhere; }
  .lieu svg { width: 16px; height: 16px; flex: none; margin-top: 2px; }
  .pret { display: block; margin: 6px 0 0; }
  .annee { padding-top: 2px; font-size: 0.9375rem; font-variant-numeric: tabular-nums; }
  .annee.inconnu { max-width: 7ch; text-align: right; font-size: 0.8125rem; line-height: 1.3; }
  .inconnu { color: var(--color-muted); }

  /* Le bouton d'ajout reste à portée de pouce, en bas de l'écran. */
  .action {
    position: sticky; bottom: 0;
    margin: 0 -20px; padding: 12px 20px 20px;
    background: var(--color-paper); border-top: 1px solid var(--color-rule);
  }

  .vide { padding-top: 24px; }
  .vide p { margin: 0 0 8px; }
  .vide-titre { color: var(--color-ink); font-size: 1.125rem; font-weight: 600; }
  .vide .btn-principal { margin-top: 20px; }
  .vide .sans-code { margin: 12px 0 0; text-align: center; }

</style>
