// Dans le navigateur : la couverture détourée à partir de la photo envoyée à la lecture (DEC-14).
import { etirerContraste, redresser, type Coins } from "./detourage.ts";

/** La couverture redressée, recadrée et éclaircie, en JPEG de 600 px de haut ; null si la photo ne se décode pas. */
export async function detourer(jpegBase64: string, coins: Coins): Promise<Blob | null> {
  const octets = Uint8Array.from(atob(jpegBase64), (c) => c.charCodeAt(0));
  const image = await createImageBitmap(new Blob([octets], { type: "image/jpeg" })).catch(() => null);
  if (!image) return null;
  const source = document.createElement("canvas");
  source.width = image.width;
  source.height = image.height;
  const ctx = source.getContext("2d")!;
  ctx.drawImage(image, 0, 0);
  const { data, width, height } = ctx.getImageData(0, 0, image.width, image.height);
  const droit = etirerContraste(redresser({ data, width, height, channels: 4 }, coins, 600, 0.015));
  const sortie = document.createElement("canvas");
  sortie.width = droit.width;
  sortie.height = droit.height;
  sortie.getContext("2d")!.putImageData(new ImageData(new Uint8ClampedArray(droit.data), droit.width, droit.height), 0, 0);
  return new Promise((fin) => sortie.toBlob(fin, "image/jpeg", 0.8));
}

/** Le chemin d'une couverture détourée dans l'espace « couvertures » d'après son adresse publique, ou null si l'image vient d'ailleurs (catalogue). */
export function cheminPhoto(url: string | null | undefined): string | null {
  const m = url?.match(/\/storage\/v1\/object\/public\/couvertures\/([^?#]+)$/);
  return m ? decodeURIComponent(m[1]) : null;
}

/** DEC-36 : l'image d'une couverture à la taille d'une vignette de la liste (48 × 72 px), quand la source sait la réduire.
 * Open Library : la taille moyenne plutôt que la grande ; Inventaire : 200 × 300. Les autres sont rendues telles quelles. */
export function vignette(url: string): string {
  if (url.startsWith("https://covers.openlibrary.org/")) return url.replace(/-L\.jpg/, "-M.jpg");
  return url.replace(/^(https:\/\/inventaire\.io\/img\/entities\/)([0-9a-f]{40})$/, "$1200x300/$2");
}
