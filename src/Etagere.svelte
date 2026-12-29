<script lang="ts">
  import { COCHE, CROIX, SANS_COUVERTURE } from "./lib/icones.ts";
  // V2 (DEC-27) : ajouter les livres d'une étagère par une photo. On prend la photo, l'IA lit les tranches, le catalogue de la BnF
  // confirme chaque livre ; on valide la liste (RM-04), puis on scanne les livres illisibles un par un.
  import { base, type Livre as LivreRange } from "./lib/base.ts";
  import { illisible, ordonner, type Cadre, type LivreLu, type Verdict } from "./lib/etagere.ts";
  import { couvrirLivres, lireEtagere, preparerPhoto, verifierLivres, type Photo } from "./lib/etageres.ts";
  import type { Source } from "./lib/fiche.ts";
  import { vignette } from "./lib/photo.ts";
  import { dejaSaisis, memeLivre, mesurer } from "./lib/ajout.ts";
  import Alerte from "./Alerte.svelte";
  import Ajout from "./Ajout.svelte";

  // vide : la bibliothèque est vide (DEC-47), une phrase d'accueil précède la consigne.
  let { fermer, unLivre, livres, vide = false }: { fermer: (ajoute: boolean) => void; unLivre: () => void; livres: LivreConnu[]; vide?: boolean } = $props();

  type LivreConnu = Pick<LivreRange, "titre" | "auteur" | "annee" | "lieu" | "pret_nom">;
  type Etat = Verdict["etat"] | "illisible" | "doublon";
  type Livre = LivreLu & { n: number; etat: Etat; auteurCatalogue?: string; coche: boolean; couverture?: { url: string; source: Source }; sansImage?: boolean };

  let etape = $state<"prise" | "lecture" | "liste" | "fini">("prise");
  let attente = $state("");
  let erreur = $state("");
  let photo = $state<Photo | null>(null);
  let liste = $state<Livre[]>([]);
  let choisi = $state(0);
  let ajoutes = $state(0);
  let scan = $state<Livre | null>(null);
  let scannes = $state<number[]>([]);
  // DEC-38 : les couvertures arrivent après la liste ; tant qu'on les cherche, leur place reste grise.
  let couvertures = $state<"recherche" | "finies">("finies");
  let lecture: AbortController | undefined;
  // DEC-30 : reprendre la photo efface la lecture de l'IA ; on le demande d'abord.
  let confirmerReprise = $state<HTMLDialogElement>();
  let titre = $state<HTMLElement>();
  $effect(() => titre?.focus());
  // Le titre de l'onglet (DEC-37) ; un livre scanné depuis la photo (scan) a celui de l'ajout.
  $effect(() => {
    if (!scan) document.title = "Ajouter des livres · Mes livres";
  });
  $effect(() => () => photo && URL.revokeObjectURL(photo.url));
  // Fermer l'écran pendant la lecture l'arrête : l'appel à l'IA ne continue pas pour rien.
  let ferme = false;
  $effect(() => () => {
    ferme = true;
    lecture?.abort();
  });

  // Les livres de la bibliothèque, pour les doublons et les lieux ; ceux ajoutés par la photo s'y joignent, pour les livres scannés ensuite.
  // svelte-ignore state_referenced_locally : la liste de départ, complétée ici
  let connus = $state<LivreConnu[]>([...livres]);
  const lieux = $derived(dejaSaisis(connus.map((l) => l.lieu)));
  let lieu = $state("");
  let modifierLieu = $state(false);

  // --- La caméra : la photo en pleine résolution quand le navigateur sait la prendre (ImageCapture), sinon l'image du moment. ---
  type Capture = { takePhoto(): Promise<Blob> };
  const ImageCaptureNatif = (globalThis as { ImageCapture?: new (piste: MediaStreamTrack) => Capture }).ImageCapture;
  let video = $state<HTMLVideoElement>();
  let piste: MediaStreamTrack | undefined;
  let prete = $state(false);
  let sansCamera = $state("");

  $effect(() => {
    if (!video || etape !== "prise") return;
    const ecran = video;
    let flux: MediaStream | undefined;
    let fini = false;
    if (!navigator.mediaDevices?.getUserMedia) {
      sansCamera = "Ce navigateur n'a pas accès à la caméra en direct. Photographiez l'étagère ci-dessous.";
      return;
    }
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: "environment", width: { ideal: 4096 } }, audio: false })
      .then(async (f) => {
        flux = f;
        if (fini) return f.getTracks().forEach((p) => p.stop());
        piste = f.getVideoTracks()[0];
        ecran.srcObject = f;
        await ecran.play();
        prete = true;
      })
      .catch(() => (sansCamera = "La caméra n'a pas pu démarrer. Photographiez l'étagère ci-dessous."));
    return () => {
      fini = true;
      prete = false;
      flux?.getTracks().forEach((p) => p.stop());
    };
  });

  async function prendre() {
    if (!video?.videoWidth) return;
    const plein = piste && ImageCaptureNatif ? await new ImageCaptureNatif(piste).takePhoto().then(createImageBitmap).catch(() => null) : null;
    lire(plein ?? (await createImageBitmap(video)));
  }

  async function lireFichier(e: Event) {
    const fichier = (e.currentTarget as HTMLInputElement).files?.[0];
    const image = fichier && (await createImageBitmap(fichier).catch(() => null));
    if (image) lire(image);
    else if (fichier) erreur = "Cette photo n'a pas pu être ouverte. Réessayez.";
  }

  // --- La lecture, puis la vérification au catalogue. ---
  async function lire(image: ImageBitmap) {
    erreur = "";
    photo = await preparerPhoto(image).finally(() => image.close());
    if (ferme) return; // l'écran s'est fermé pendant la préparation : rien ne part à l'IA
    etape = "lecture";
    attente = "Lecture de l'étagère…";
    // Chaque lecture garde son propre signal : une lecture annulée puis remplacée ne peut pas écrire sa liste sur la photo suivante.
    const { signal } = (lecture = new AbortController());
    const lus = await lireEtagere(photo, signal);
    if (signal.aborted) return;
    if (typeof lus === "string" || !lus.length) {
      erreur = typeof lus === "string" ? lus : "Aucun livre n'a été trouvé sur la photo. Prenez l'étagère de face, entière dans le cadre.";
      return reprendre();
    }
    attente = "Vérification des livres au catalogue…";
    const tries = ordonner(lus);
    const lisibles = tries.filter((l) => !illisible(l.titre));
    const verdicts = await verifierLivres(lisibles);
    if (signal.aborted) return;
    liste = tries.map((l, i) => {
      const v = illisible(l.titre) ? undefined : verdicts[lisibles.indexOf(l)];
      // RM-01 : un livre déjà dans la bibliothèque est signalé, et laissé de côté sauf si on le coche.
      const etat: Etat = !v ? "illisible" : connus.some((c) => memeLivre(c, l)) ? "doublon" : v.etat;
      return { ...l, n: i + 1, etat, auteurCatalogue: v?.notice?.auteur, coche: etat === "confirme" || etat === "panne" };
    });
    choisi = Math.max(0, liste.findIndex((l) => aVerifier(l)));
    attente = "";
    etape = "liste";
    // Identifier les livres passe d'abord : leur couverture est cherchée en fond, la liste ne l'attend pas.
    const aCouvrir = liste.filter((l) => l.etat === "confirme");
    if (!aCouvrir.length) return;
    couvertures = "recherche";
    await couvrirLivres(aCouvrir, (i, c) => {
      if (!signal.aborted) aCouvrir[i].couverture = c;
    });
    if (!signal.aborted) couvertures = "finies";
  }

  function reprendre() {
    lecture?.abort();
    attente = "";
    if (photo) URL.revokeObjectURL(photo.url);
    photo = null;
    etape = "prise";
  }

  const aVerifier = (l: Livre) => ["auteur", "serie", "introuvable", "doublon"].includes(l.etat);
  const doutes = $derived(liste.filter(aVerifier));
  const prets = $derived(liste.filter((l) => l.etat === "confirme" || l.etat === "panne"));
  const illisibles = $derived(liste.filter((l) => l.etat === "illisible"));
  const nonVerifies = $derived(liste.filter((l) => l.etat === "panne").length);
  const aAjouter = $derived(liste.filter((l) => l.coche).length);
  const nb = (n: number) => `${n} livre${n > 1 ? "s" : ""}`;

  const raison = (l: Livre) =>
    ({
      auteur: `Au catalogue, ce titre est de ${l.auteurCatalogue} : vérifiez l'auteur.`,
      serie: "Seule la série est lisible : vérifiez de quel tome il s'agit.",
      introuvable: "Introuvable au catalogue : vérifiez le titre.",
      doublon: "Déjà dans votre bibliothèque.",
    })[l.etat as string];

  // --- L'ajout : une seule insertion pour tous les livres cochés. ---
  async function ajouter() {
    erreur = "";
    attente = "Ajout des livres…";
    const lignes = liste.filter((l) => l.coche).map((l) => {
      const fiche = { titre: l.titre, auteur: l.auteur || undefined, editeur: l.editeur || undefined, couverture: l.couverture?.url };
      return {
        titre: l.titre,
        auteur: l.auteur || null,
        editeur: l.editeur || null,
        couverture: l.couverture?.url ?? null,
        // RM-08 : lus sur la tranche par l'IA ; le catalogue les a seulement confirmés. La couverture garde la source de son image.
        ...mesurer(fiche, { titre: "ia", auteur: "ia", editeur: "ia", couverture: l.couverture?.source }, fiche),
        lieu: lieu.trim() || null,
      };
    });
    const { error } = await base.from("livres").insert(lignes);
    attente = "";
    if (error) return (erreur = "Les livres n'ont pas pu être ajoutés. Vérifiez votre connexion, puis réessayez.");
    ajoutes = lignes.length;
    connus = [...connus, ...lignes.map(({ titre, auteur, lieu }) => ({ titre, auteur, lieu, annee: null, pret_nom: null }))];
    if (illisibles.length) etape = "fini";
    else fermer(true);
  }

  // --- La photo agrandie, centrée sur un livre. ---
  let largeurBande = $state(390);
  function vue(centre: Cadre, l: number, h: number, echelle: number) {
    if (!photo) return { img: "", dx: 0, dy: 0 };
    const cx = ((centre.x1 + centre.x2) / 2) * echelle, cy = ((centre.y1 + centre.y2) / 2) * echelle;
    const dx = Math.min(0, Math.max(l - photo.largeur * echelle, l / 2 - cx));
    const dy = Math.min(0, Math.max(h - photo.hauteur * echelle, h / 2 - cy));
    return { img: `width:${photo.largeur * echelle}px;left:${dx}px;top:${dy}px`, dx, dy };
  }
  const place = (c: Cadre, e: number, dx: number, dy: number) =>
    `left:${c.x1 * e + dx}px;top:${c.y1 * e + dy}px;width:${(c.x2 - c.x1) * e}px;height:${(c.y2 - c.y1) * e}px`;
</script>

{#snippet barre(nom: string, retour = false)}
  <div class="barre">
    <h1 class="titre-ecran" bind:this={titre} tabindex="-1">{nom}</h1>
    <button type="button" class="picto" aria-label={retour ? "Reprendre la photo" : "Fermer"} onclick={() => (retour ? confirmerReprise?.showModal() : fermer(ajoutes > 0))} disabled={!!attente && etape !== "lecture"}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d={CROIX} /></svg>
    </button>
  </div>
{/snippet}

{#snippet zoom(centre: Cadre, l: number, h: number, echelle: number, cadres: Livre[], actif?: Livre)}
  {@const v = vue(centre, l, h, echelle)}
  <div class="zoom" style="width:{l}px;height:{h}px">
    <img src={photo?.url} alt="" style={v.img} />
    {#each cadres as c (c.n)}
      <span class="cadre" class:actif={c === actif} class:pointille={c.etat === "illisible"} style={place(c.cadre, echelle, v.dx, v.dy)}><b>{c.n}</b></span>
    {/each}
  </div>
{/snippet}

<span class="lecteur" role="status">{attente}</span>

<dialog class="feuille" bind:this={confirmerReprise} aria-labelledby="reprise-titre" aria-describedby="reprise-texte">
  <p id="reprise-titre" class="question">Reprendre la photo ?</p>
  <p id="reprise-texte">La liste des livres lus sur cette photo sera effacée.</p>
  <button type="button" class="btn-principal" onclick={() => (confirmerReprise?.close(), reprendre())}>Reprendre la photo</button>
  <!-- svelte-ignore a11y_autofocus : le choix qui ne change rien reçoit le focus -->
  <button type="button" class="btn-lien" onclick={() => confirmerReprise?.close()} autofocus>Annuler</button>
</dialog>

{#if scan}
  <!-- Un livre illisible, scanné comme un livre seul, avec le lieu de l'étagère. -->
  <Ajout lieu={lieu} livres={connus} fermer={(ok) => { if (ok && scan) scannes = [...scannes, scan.n]; scan = null; }} />
{:else if etape === "prise" || etape === "lecture"}
  <div class="tete tete-cheval" style="--bande: 150px">
    {@render barre("Ajouter des livres")}
    {#if etape === "prise"}
      <fieldset class="segments seg-mode">
        <legend class="lecteur">Ce que vous ajoutez</legend>
        <label><input type="radio" name="mode" onchange={unLivre} />Un livre</label>
        <label><input type="radio" name="mode" checked /><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d={COCHE} /></svg>Une étagère</label>
      </fieldset>
    {/if}
    {#if etape === "lecture" && photo}
      <img class="viseur viseur-etagere fige" src={photo.url} alt="L'étagère en cours de lecture" />
    {:else if sansCamera}
      <Alerte message={sansCamera} />
    {:else}
      <!-- svelte-ignore a11y_media_has_caption : image de la caméra en direct, sans son ni paroles -->
      <video class="viseur viseur-etagere" bind:this={video} playsinline muted aria-label="Image de la caméra"></video>
    {/if}
  </div>
  {#if erreur}<div class="alerte-ecran"><Alerte message={erreur} /></div>{/if}
  {#if etape === "lecture"}
    <p class="attente-texte"><span class="roue" aria-hidden="true"></span>{attente}</p>
    <p class="consigne">Cela prend une vingtaine de secondes. Rien n'est ajouté sans votre accord.</p>
    <p class="suite"><button type="button" class="btn-lien" onclick={reprendre}>Annuler</button></p>
  {:else}
    {#if vide}<p class="accueil">Votre bibliothèque est vide. Commencez par une étagère : les livres seront reconnus sur la photo.</p>{/if}
    <p class="consigne">Une étagère à la fois, entière dans le cadre, prise de face.</p>
    <p class="champ">
      <label for="lieu-etagere">Lieu de ces livres</label>
      <input id="lieu-etagere" bind:value={lieu} list="lieux-etagere" autocomplete="off" maxlength="200" aria-describedby="aide-lieu-etagere" />
      <span id="aide-lieu-etagere" class="aide">Pour tous les livres de la photo. Facultatif.</span>
    </p>
    <datalist id="lieux-etagere">{#each lieux as l (l)}<option value={l}></option>{/each}</datalist>
    <div class="pied">
      {#if sansCamera}
        <input id="photo-etagere" class="lecteur" type="file" accept="image/*" capture="environment" onchange={lireFichier} />
        <label for="photo-etagere" class="btn-principal">Prendre la photo</label>
      {:else}
        <button type="button" class="btn-principal" onclick={prendre} disabled={!prete}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></svg>
          Prendre la photo
        </button>
      {/if}
    </div>
  {/if}
{:else if etape === "liste" && photo}
  {@const actif = liste[choisi]}
  <div class="tete">
    {@render barre(`${nb(liste.length)} sur la photo`, true)}
    {#if modifierLieu}
      <p class="champ lieu-champ">
        <label for="lieu-liste">Lieu de ces livres</label>
        <input id="lieu-liste" bind:value={lieu} list="lieux-etagere" autocomplete="off" maxlength="200" />
      </p>
      <datalist id="lieux-etagere">{#each lieux as l (l)}<option value={l}></option>{/each}</datalist>
    {:else}
      <p class="sous">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-6-5.5-6-11a6 6 0 0 1 12 0c0 5.5-6 11-6 11z" /><circle cx="12" cy="10" r="2.2" /></svg>
        {lieu.trim() || "Sans lieu"} · <button type="button" class="btn-lien" onclick={() => (modifierLieu = true)}>Modifier</button>
      </p>
    {/if}
  </div>

  <!-- La photo reste en haut et cadre le livre choisi dans la liste. -->
  <div class="bande-photo" bind:clientWidth={largeurBande} aria-hidden="true">
    {@render zoom(actif.cadre, largeurBande, 230, (1.7 * largeurBande) / photo.largeur, liste, actif)}
  </div>

  {#if nonVerifies}<p class="note">Le catalogue n'a pas répondu pour {nb(nonVerifies)} : {nonVerifies > 1 ? "ils n'ont" : "il n'a"} pas été vérifié{nonVerifies > 1 ? "s" : ""}.</p>{/if}

  {#snippet ligne(l: Livre, avecCouverture = false)}
    <li class:choisie={l === actif}>
      <label class="case"><input type="checkbox" bind:checked={l.coche} aria-label="Ajouter « {l.titre} »" /></label>
      <button type="button" class="livre" class:avec-couverture={avecCouverture} onclick={() => (choisi = liste.indexOf(l))}>
        <span class="num">{l.n}</span>
        {#if avecCouverture}
          {#if l.couverture && !l.sansImage}
            <img class="vignette" src={vignette(l.couverture.url)} alt="" loading="lazy" onerror={() => (l.sansImage = true)} />
          {:else if couvertures === "recherche" && l.etat === "confirme" && !l.sansImage}
            <span class="vignette"></span>
          {:else}
            <span class="vignette sans-couverture">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d={SANS_COUVERTURE} /></svg>
              <span class="lecteur">Pas de couverture</span>
            </span>
          {/if}
        {/if}
        <span>
          <span class="titre">{l.titre}</span>
          <span class="auteur">{#if l.auteur}{l.auteur}{:else}<span class="inconnu">Auteur inconnu</span>{/if}</span>
          {#if raison(l)}<span class="etat">{raison(l)}</span>{/if}
        </span>
      </button>
    </li>
  {/snippet}

  {#if doutes.length}
    <h2 class="section">À vérifier · {doutes.length}</h2>
    <ul class="lignes">{#each doutes as l (l.n)}{@render ligne(l)}{/each}</ul>
  {/if}
  {#if prets.length}
    <h2 class="section">Reconnus · {prets.length}</h2>
    <ul class="lignes">{#each prets as l (l.n)}{@render ligne(l, true)}{/each}</ul>
  {/if}
  {#if illisibles.length}
    <h2 class="section">Illisibles · {illisibles.length}</h2>
    <p class="consigne gauche">Vous les scannerez après l'ajout.</p>
    <ul class="lignes">
      {#each illisibles as l (l.n)}
        <li class:choisie={l === actif}>
          <span></span>
          <button type="button" class="livre" onclick={() => (choisi = liste.indexOf(l))}>
            <span class="num">{l.n}</span><span class="titre inconnu">Titre illisible</span>
          </button>
        </li>
      {/each}
    </ul>
  {/if}
  {#if erreur}<div class="alerte-ecran"><Alerte message={erreur} /></div>{/if}
  <div class="pied">
    <button type="button" class="btn-principal" onclick={ajouter} disabled={!!attente || !aAjouter}>
      {#if attente}<span class="roue" aria-hidden="true"></span>{attente}{:else}Ajouter {nb(aAjouter)}{/if}
    </button>
  </div>
{:else if etape === "fini" && photo}
  {@const reste = illisibles.filter((l) => !scannes.includes(l.n))}
  <div class="tete">
    {@render barre(`${nb(ajoutes)} ajouté${ajoutes > 1 ? "s" : ""}`)}
    <p class="sous">{reste.length ? `Il reste ${nb(reste.length)} à scanner.` : "Tous les livres illisibles sont scannés."}</p>
  </div>
  <div class="a-scanner" bind:clientWidth={largeurBande}>
    {#each reste as l (l.n)}
      <div class="un-livre">
        {@render zoom(l.cadre, largeurBande, 150, (1.2 * largeurBande) / photo.largeur, [l], l)}
        <p class="titre">Livre n° {l.n}</p>
        <button type="button" class="btn-secondaire" onclick={() => (scan = l)}>Scanner ce livre</button>
      </div>
    {/each}
  </div>
  <p class="suite"><button type="button" class="btn-lien" onclick={() => fermer(true)}>{reste.length ? "Plus tard" : "Terminer"}</button></p>
{/if}

<style>
  .titre-ecran:focus { outline: none; }
  /* L'image entière, sans rognage : le viseur montre tout ce que la photo contiendra. */
  .viseur-etagere { height: 260px; object-fit: contain; }
  .fige { opacity: 0.7; }
  .consigne { margin: 16px 0; color: var(--color-ink-2); text-align: center; }
  .accueil { margin: 20px 0 0; color: var(--color-ink); font-weight: 600; text-align: center; }
  .accueil + .consigne { margin-top: 8px; }
  .consigne.gauche { margin: 0 0 4px; text-align: left; }
  .attente-texte { display: flex; justify-content: center; align-items: center; gap: 10px; margin: 24px 0 0; color: var(--color-ink); font-weight: 600; }
  .suite { margin: 8px 0 0; text-align: center; }
  .alerte-ecran { margin-top: 16px; }
  .sous { display: flex; flex-wrap: wrap; align-items: center; gap: 4px; margin: 4px 0 0; color: var(--color-muted); font-size: 0.9375rem; }
  .sous svg { width: 16px; height: 16px; }
  .lieu-champ { margin-top: 8px; }

  .bande-photo { position: sticky; top: 0; z-index: 1; margin: 0 -20px; background: var(--color-ink); }
  .zoom { position: relative; overflow: hidden; background: var(--color-ink); }
  .zoom img { position: absolute; max-width: none; }
  .cadre { position: absolute; box-sizing: border-box; border: 2px solid var(--color-paper); box-shadow: 0 0 0 1px var(--color-ink); }
  .cadre.actif { z-index: 1; border-width: 3px; box-shadow: 0 0 0 2px var(--color-ink), 0 0 0 999px color-mix(in oklch, var(--color-ink) 55%, transparent); }
  .cadre.pointille { border-style: dashed; }
  .cadre b {
    position: absolute; top: 4px; left: 50%; transform: translateX(-50%); min-width: 22px; height: 22px; padding: 0 4px; box-sizing: border-box;
    display: grid; place-items: center; border-radius: 11px; background: var(--color-ink); color: var(--color-paper);
    font: 600 0.75rem/1 var(--font); font-variant-numeric: tabular-nums;
  }
  .cadre.actif b { background: var(--color-paper); color: var(--color-ink); box-shadow: 0 0 0 2px var(--color-ink); }

  .note { margin-top: 16px; }
  .section { margin: 20px 0 4px; color: var(--color-ink); font: 700 1.0625rem/1.2 var(--font); }
  .lignes { margin: 0; padding: 0; list-style: none; }
  .lignes li { display: grid; grid-template-columns: 44px 1fr; align-items: start; border-bottom: 1px solid var(--color-rule); }
  .lignes li.choisie { margin: 0 -20px; padding: 0 20px; background: var(--color-paper-2); }
  /* La case fait 22 px ; son libellé donne la cible de 44 × 48 px. */
  .case { display: grid; place-items: center; width: 44px; height: 48px; margin-left: -11px; cursor: pointer; }
  .case input { width: 22px; height: 22px; min-height: 0; margin: 0; accent-color: var(--color-ink); }
  .livre {
    display: grid; grid-template-columns: 28px 1fr; gap: 8px; min-height: 48px; padding: 12px 0; text-align: left;
    border: 0; background: none; color: inherit; font: inherit; cursor: pointer;
  }
  .livre > span:last-child { display: grid; gap: 2px; }
  /* DEC-38 : la couverture d'un livre reconnu, comme la ligne de la bibliothèque en plus petit. */
  .livre.avec-couverture { grid-template-columns: 28px 36px 1fr; gap: 12px 8px; }
  .vignette {
    display: block; width: 36px; height: 54px; object-fit: cover;
    border-radius: var(--radius-cover); background: var(--color-paper-3);
    outline: 1px solid var(--color-rule); outline-offset: -1px;
  }
  .sans-couverture { display: grid; place-items: center; color: var(--color-muted); background: var(--color-paper); outline: 1px dashed var(--color-muted); }
  .sans-couverture svg { width: 18px; height: 18px; }
  .num { color: var(--color-muted); font-size: 0.875rem; font-variant-numeric: tabular-nums; padding-top: 2px; }
  .titre { color: var(--color-ink); font-weight: 600; line-height: 1.3; }
  .auteur { font-size: 0.9375rem; }
  .inconnu { color: var(--color-muted); }
  .etat { margin-top: 4px; color: var(--color-ink); font-size: 0.875rem; font-weight: 600; }
  .etat::before { content: "? "; }

  .a-scanner { display: grid; gap: 20px; margin-top: 16px; }
  .un-livre { display: grid; gap: 8px; }
  .un-livre .zoom { border-radius: var(--radius-control); }
  .un-livre .titre { margin: 0; }
  label.btn-principal { cursor: pointer; }
</style>
