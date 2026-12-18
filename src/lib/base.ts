import { createClient } from "@supabase/supabase-js";
import type { Champ, Source } from "./fiche.ts";

// L'URL et la clé publiable sont faites pour être visibles dans le navigateur :
// ce sont les règles de la base (supabase/schema.sql) qui protègent les livres de chacun.
const url = import.meta.env.VITE_SUPABASE_URL;
const cle = import.meta.env.VITE_SUPABASE_CLE_PUBLIQUE;
if (!url || !cle) throw new Error("VITE_SUPABASE_URL et VITE_SUPABASE_CLE_PUBLIQUE manquent dans .env (voir .env.example).");

// US-01 : le lien « mot de passe oublié » revient ici avec, après le #, type=recovery ou une erreur (lien expiré).
// On le lit avant que Supabase ne l'efface de l'adresse.
const retour = new URLSearchParams(location.hash.slice(1));
export const lienRecuperation = retour.get("type") === "recovery";
export const erreurLien = retour.get("error_code");
if (erreurLien) history.replaceState(null, "", location.pathname + location.search);

export const base = createClient(url, cle);

export type Livre = {
  id: string;
  isbn: string | null;
  titre: string;
  auteur: string | null;
  editeur: string | null;
  annee: number | null;
  couverture: string | null;
  ajoute_le: string;
  // RM-11 et RM-03 : toujours saisis, jamais mesurés (RM-08).
  lieu: string | null;
  pret_sens: "a" | "par" | null;
  pret_nom: string | null;
  // RM-08 : la source de chaque champ et les champs corrigés, mis à jour quand on modifie le livre (US-08).
  sources: Partial<Record<Champ, Source | "manuel">> | null;
  champs_corriges: string[] | null;
};
