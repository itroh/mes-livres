<script lang="ts">
  // DEC-12 : la couverture se cadre dans la vue caméra, et l'image du moment part à la lecture quand on touche le bouton.
  // image : le JPEG en base64 ; largeur et hauteur servent à situer les coins de la couverture (DEC-14).
  let { lire, occupe }: { lire: (image: string, largeur: number, hauteur: number) => void; occupe: boolean } = $props();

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

{#if erreur}
  <p role="alert">{erreur}</p>
  <p>
    <label for="photo-couverture">Photographier la couverture</label><br />
    <input id="photo-couverture" type="file" accept="image/*" capture="environment" onchange={lireFichier} disabled={occupe} />
  </p>
{:else}
  <!-- svelte-ignore a11y_media_has_caption : image de la caméra en direct, sans son ni paroles -->
  <video bind:this={video} playsinline muted aria-label="Image de la caméra"></video>
  <p>Cadrez la couverture en entier, puis touchez « Lire la couverture ».</p>
  <p><button type="button" onclick={lireImage} disabled={!prete || occupe}>Lire la couverture</button></p>
{/if}

<style>
  video {
    width: 100%;
    max-height: 60vh;
    object-fit: contain;
  }
</style>
