<script lang="ts">
  import Alerte from "./Alerte.svelte";
  // DEC-12 : la couverture se cadre dans la vue caméra, et l'image du moment part à la lecture quand on touche le bouton.
  // image : le JPEG en base64 ; largeur et hauteur servent à situer les coins de la couverture (DEC-14).
  // photo : on change seulement l'image (fiche du livre), on ne lit pas le livre sur la couverture.
  let { lire, occupe, photo = false }: { lire: (image: string, largeur: number, hauteur: number) => void; occupe: boolean; photo?: boolean } = $props();
  const action = $derived(photo ? "Prendre la photo" : "Lire la couverture");
  const attente = $derived(photo ? "Préparation de la photo…" : "Lecture de la couverture…");

  let video = $state<HTMLVideoElement>();
  let prete = $state(false);
  let erreur = $state("");

  // Réduite à 1200 px en JPEG : l'image de la caméra est plus grande que ce dont l'IA a besoin.
  function enJpeg(source: CanvasImageSource, largeur: number, hauteur: number) {
    const echelle = Math.min(1, 1200 / Math.max(largeur, hauteur));
    const toile = document.createElement("canvas");
    toile.width = Math.round(largeur * echelle);
    toile.height = Math.round(hauteur * echelle);
    toile.getContext("2d")!.drawImage(source, 0, 0, toile.width, toile.height);
    lire(toile.toDataURL("image/jpeg", 0.85).split(",")[1], toile.width, toile.height);
  }

  function lireImage() {
    if (video?.videoWidth) enJpeg(video, video.videoWidth, video.videoHeight);
  }

  // Secours sans caméra en direct : l'appareil photo du téléphone, par un fichier.
  async function lireFichier(e: Event) {
    const fichier = (e.currentTarget as HTMLInputElement).files?.[0];
    if (!fichier) return;
    const image = await createImageBitmap(fichier).catch(() => null);
    if (image) enJpeg(image, image.width, image.height);
    else erreur = "Cette photo n'a pas pu être ouverte. Réessayez, ou saisissez le livre sans photo.";
  }

  $effect(() => {
    if (!video) return;
    const ecran = video;
    let flux: MediaStream | undefined;
    let fini = false;
    if (!navigator.mediaDevices?.getUserMedia) {
      erreur = "Ce navigateur n'a pas accès à la caméra en direct. Prenez une photo de la couverture ci-dessous.";
      return;
    }
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: "environment", width: { ideal: 1920 } }, audio: false })
      .then(async (f) => {
        flux = f;
        if (fini) return f.getTracks().forEach((piste) => piste.stop());
        ecran.srcObject = f;
        await ecran.play();
        prete = true;
      })
      .catch(() => {
        erreur = "La caméra n'a pas pu démarrer. Prenez une photo de la couverture ci-dessous.";
      });
    return () => {
      fini = true;
      flux?.getTracks().forEach((piste) => piste.stop());
    };
  });
</script>

<div class="couverture-camera">
  {#if erreur}
    <Alerte message={erreur} />
    <!-- Sans caméra en direct, l'appareil photo du téléphone prend le relais. -->
    <input id="photo-couverture" class="lecteur" type="file" accept="image/*" capture="environment" onchange={lireFichier} disabled={occupe} />
    <label for="photo-couverture" class="btn-principal">
      {#if occupe}<span class="roue" aria-hidden="true"></span>{attente}{:else}Photographier la couverture{/if}
    </label>
  {:else}
    <!-- svelte-ignore a11y_media_has_caption : image de la caméra en direct, sans son ni paroles -->
    <video class="viseur" bind:this={video} playsinline muted aria-label="Image de la caméra"></video>
    <p class="consigne">Cadrez la couverture en entier, puis touchez « {action} ».</p>
    <button type="button" class="btn-principal" onclick={lireImage} disabled={!prete || occupe}>
      {#if occupe}<span class="roue" aria-hidden="true"></span>{attente}{:else}{action}{/if}
    </button>
  {/if}
</div>

<style>
  .couverture-camera { display: grid; gap: 12px; width: 100%; }
  /* Une couverture est plus haute que large : le viseur aussi. */
  .viseur { height: 340px; object-fit: contain; }
  .consigne { margin: 0; color: var(--color-muted); font-size: 0.9375rem; }
  label.btn-principal { cursor: pointer; }
  input:focus-visible + label { outline: 2px solid var(--color-accent); outline-offset: 3px; }
</style>
