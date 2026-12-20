<script module lang="ts">
  import { BarcodeDetector, prepareZXingModule } from "barcode-detector/ponyfill";
  import lecteurWasm from "zxing-wasm/reader/zxing_reader.wasm?url";

  // Le module de lecture vient de notre site, pas de jsDelivr (DEC-10). Il se télécharge dès maintenant, pendant que la caméra démarre,
  // et non au premier essai de lecture.
  prepareZXingModule({
    overrides: { locateFile: (path, prefix) => (path.endsWith(".wasm") ? lecteurWasm : prefix + path) },
    fireImmediately: true,
  });
</script>

<script lang="ts">
  import Alerte from "./Alerte.svelte";
  import { isbn13 } from "./lib/fiche.ts";

  let { lu }: { lu: (isbn: string) => void } = $props();

  let video = $state<HTMLVideoElement>();
  let erreur = $state("");

  $effect(() => {
    if (!video) return;
    const ecran = video;
    let flux: MediaStream | undefined;
    let fini = false;
    let minuteur: ReturnType<typeof setTimeout>;
    const arreter = () => flux?.getTracks().forEach((piste) => piste.stop());
    const detecteur = new BarcodeDetector({ formats: ["ean_13"] });

    async function chercherCode() {
      if (fini) return;
      const codes = await detecteur.detect(ecran).catch(() => []);
      if (fini) return; // l'écran a pu se fermer, ou un ISBN être tapé, pendant la lecture
      // Un EAN-13 qui n'est pas un ISBN (978 ou 979) est ignoré : on continue de chercher.
      const isbn = codes.map((c) => isbn13(c.rawValue)).find(Boolean);
      if (isbn) {
        fini = true;
        arreter();
        lu(isbn);
      } else minuteur = setTimeout(chercherCode, 150);
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      erreur = "Ce navigateur n'a pas accès à la caméra. Saisissez l'ISBN ci-dessous.";
      return;
    }
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: "environment" }, audio: false })
      .then(async (f) => {
        flux = f;
        if (fini) return arreter();
        ecran.srcObject = f;
        await ecran.play();
        chercherCode();
      })
      .catch((e: DOMException) => {
        erreur = e.name === "NotAllowedError"
          ? "L'accès à la caméra est refusé. Autorisez-le dans les réglages du navigateur, ou saisissez l'ISBN ci-dessous."
          : "La caméra n'a pas pu démarrer. Saisissez l'ISBN ci-dessous.";
      });

    return () => {
      fini = true;
      clearTimeout(minuteur);
      arreter();
    };
  });
</script>

{#if erreur}
  <Alerte message={erreur} />
{:else}
  <!-- svelte-ignore a11y_media_has_caption : image de la caméra en direct, sans son ni paroles -->
  <video class="viseur" bind:this={video} playsinline muted aria-label="Image de la caméra"></video>
{/if}
