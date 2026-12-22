-- La base de Mes livres (DEC-05, DEC-06). À coller une fois dans Supabase > SQL Editor.

-- Les livres : chacun ne voit et ne modifie que les siens (RM-06).
create table public.livres (
  id uuid primary key default gen_random_uuid(),
  proprietaire uuid not null default auth.uid() references auth.users on delete cascade,
  isbn text,
  titre text not null,
  auteur text,
  editeur text,
  annee int, -- l'année de l'édition, pas celle de l'impression (RM-10)
  couverture text, -- URL de l'image chez la source
  -- La mesure des sources (RM-08) : la source de chaque champ, { "titre": "bnf", "couverture": "inventaire", … },
  -- puis les champs vides que l'utilisateur a remplis, et ceux qu'il a modifiés.
  sources jsonb not null default '{}',
  champs_manquants text[] not null default '{}',
  champs_corriges text[] not null default '{}',
  ajoute_le timestamptz not null default now(),
  lieu text, -- où le livre est rangé, texte libre (RM-11)
  pret_sens text check (pret_sens in ('a', 'par')), -- prêté à quelqu'un, ou prêté par quelqu'un (RM-03)
  pret_nom text,
  -- DEC-25 : mesurés sur le téléphone à l'ajout. Capture : de l'ouverture de la caméra au code lu, à l'ISBN tapé
  -- ou à la photo de la couverture prise. Fiche : de là à la fiche affichée (recherche ISBN, ou lecture de la couverture).
  duree_capture_ms int,
  duree_fiche_ms int,
  check ((pret_sens is null) = (pret_nom is null)), -- un prêt a toujours un nom, et un nom toujours un prêt
  -- DEC-35 : des tailles larges pour un vrai livre, qui empêchent d'écrire des mégaoctets par l'API.
  constraint livres_tailles check (
    char_length(titre) <= 1000 and char_length(auteur) <= 1000 and char_length(editeur) <= 1000
    and char_length(isbn) <= 20 and char_length(couverture) <= 2000
    and char_length(lieu) <= 200 and char_length(pret_nom) <= 200
    and pg_column_size(sources) <= 4000
    and cardinality(champs_manquants) <= 10 and cardinality(champs_corriges) <= 10
  )
);

create index livres_proprietaire on public.livres (proprietaire, ajoute_le desc);

alter table public.livres enable row level security;

create policy "ses livres" on public.livres for all to authenticated
  using (proprietaire = (select auth.uid()))
  with check (proprietaire = (select auth.uid()));

-- Le cache des fiches trouvées (RM-09), partagé entre tous : seule la fonction serveur l'écrit et le lit,
-- avec la clé secrète. RLS active sans aucune règle : le navigateur n'y a pas accès.
create table public.fiches_isbn (
  isbn text primary key,
  fiche jsonb not null, -- { fiche: { titre, auteur, editeur, annee, couverture }, sources: { <champ>: <source> } }
  recupere_le timestamptz not null default now()
);

alter table public.fiches_isbn enable row level security;

-- DEC-22 : le lieu et le prêt. À coller seul dans le SQL Editor si la base existe déjà.
-- alter table public.livres
--   add column lieu text,
--   add column pret_sens text check (pret_sens in ('a', 'par')),
--   add column pret_nom text,
--   add check ((pret_sens is null) = (pret_nom is null));

-- DEC-25 : les temps d'ajout. À coller seul dans le SQL Editor si la base existe déjà.
-- alter table public.livres add column duree_capture_ms int, add column duree_fiche_ms int;

-- DEC-14 : les couvertures détourées. À coller seul dans le SQL Editor si la base existe déjà.
-- Espace public en lecture : la liste affiche les images par leur adresse, impossible à deviner (<propriétaire>/<uuid>.jpg).
-- Chacun n'ajoute, ne voit dans la liste et ne supprime que les images de son dossier. JPEG de 500 Ko au plus.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('couvertures', 'couvertures', true, 512000, array['image/jpeg']);

create policy "ses couvertures : ajout" on storage.objects for insert to authenticated
  with check (bucket_id = 'couvertures' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "ses couvertures : lecture" on storage.objects for select to authenticated
  using (bucket_id = 'couvertures' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "ses couvertures : suppression" on storage.objects for delete to authenticated
  using (bucket_id = 'couvertures' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- DEC-28 : les tokens de chaque appel à l'IA, par personne, pour suivre le coût. À coller seul dans le SQL Editor si la base existe déjà.
-- Écrite par les fonctions serveur seulement, avec la clé secrète : RLS active sans aucune règle, le navigateur n'y a pas accès.
create table public.tokens_ia (
  id bigint generated always as identity primary key,
  proprietaire uuid not null references auth.users on delete cascade,
  appel text not null check (appel in ('etagere', 'couverture')),
  modele text not null,
  tokens_entree int not null,
  tokens_sortie int not null,
  le timestamptz not null default now()
);

create index tokens_ia_proprietaire on public.tokens_ia (proprietaire, le desc);

alter table public.tokens_ia enable row level security;
