import { createClient } from "@supabase/supabase-js";

// L'URL et la clé publiable sont faites pour être visibles dans le navigateur :
// ce sont les règles de la base (supabase/schema.sql) qui protègent les livres de chacun.
const url = import.meta.env.VITE_SUPABASE_URL;
const cle = import.meta.env.VITE_SUPABASE_CLE_PUBLIQUE;
if (!url || !cle) throw new Error("VITE_SUPABASE_URL et VITE_SUPABASE_CLE_PUBLIQUE manquent dans .env (voir .env.example).");

export const base = createClient(url, cle);

export type Livre = {
  id: string;
  titre: string;
  auteur: string | null;
  annee: number | null;
  couverture: string | null;
};
