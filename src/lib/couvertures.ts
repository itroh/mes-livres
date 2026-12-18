// Dans le navigateur : lire une couverture (DEC-12), et ranger ou effacer une couverture détourée dans Supabase Storage (DEC-14).
import { base } from "./base.ts";
import { cheminPhoto, detourer } from "./photo.ts";
import type { Coins } from "./detourage.ts";
import type { Champ, Notice, Source } from "./fiche.ts";

export type Lecture = { trouve: boolean; fiche: Notice; sources: Partial<Record<Champ, Source>>; photo: Blob | null };

/** La lecture de la couverture par le serveur, avec la couverture détourée si ses coins sont bons ; sinon le message à afficher. */
export async function lireCouverture(image: string, largeur: number, hauteur: number): Promise<Lecture | string> {
  const { data } = await base.auth.getSession();
  const rep = await fetch("/api/couverture", {
    method: "POST",
    headers: { Authorization: `Bearer ${data.session?.access_token ?? ""}`, "Content-Type": "application/json" },
    body: JSON.stringify({ image, largeur, hauteur }),
  }).catch(() => null);
  if (!rep?.ok) {
    if (rep?.status === 429) return "Vous avez atteint la limite de lectures par l'IA pour aujourd'hui. Réessayez demain. Vous pouvez saisir le livre sans photo.";
    return rep?.status === 401
      ? "Votre session a expiré. Reconnectez-vous, puis réessayez."
      : "La couverture n'a pas pu être lue. Réessayez, ou saisissez le livre sans photo.";
  }
  const corps: (Omit<Lecture, "photo"> & { coins?: Coins }) | null = await rep.json().catch(() => null);
  if (!corps?.fiche) return "La couverture n'a pas pu être lue. Réessayez, ou saisissez le livre sans photo.";
  const { coins, ...lu } = corps;
  const photo = coins ? await detourer(image, coins).catch(() => null) : null;
  return { ...lu, photo };
}

/** Envoie la couverture détourée dans le dossier de la personne connectée ; son adresse publique, ou null en cas d'échec. */
export async function envoyerCouverture(photo: Blob): Promise<string | null> {
  const { data } = await base.auth.getSession();
  const chemin = `${data.session?.user.id}/${crypto.randomUUID()}.jpg`;
  const { error } = await base.storage.from("couvertures").upload(chemin, photo, { contentType: "image/jpeg" });
  return error ? null : base.storage.from("couvertures").getPublicUrl(chemin).data.publicUrl;
}

/** Efface une couverture détourée ; une image de catalogue n'est pas à nous et ne bouge pas. */
export async function effacerCouverture(url: string | null | undefined): Promise<void> {
  const chemin = cheminPhoto(url);
  if (chemin) await base.storage.from("couvertures").remove([chemin]);
}
