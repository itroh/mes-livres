-- DEC-25 : les temps d'ajout, par mois et par façon d'ajouter. À lancer dans Supabase > SQL Editor,
-- quand la bibliothèque compte assez de livres pour que les chiffres veuillent dire quelque chose.
-- Médiane : la moitié des ajouts va plus vite. 90e centile : 9 ajouts sur 10 vont plus vite.
select
  to_char(date_trunc('month', ajoute_le), 'YYYY-MM') as mois,
  case when isbn is not null then 'ISBN' else 'couverture' end as ajout,
  count(*) as livres,
  round((percentile_cont(0.5) within group (order by duree_capture_ms) / 1000)::numeric, 1) as capture_mediane_s,
  round((percentile_cont(0.9) within group (order by duree_capture_ms) / 1000)::numeric, 1) as capture_90e_s,
  round((percentile_cont(0.5) within group (order by duree_fiche_ms) / 1000)::numeric, 1) as fiche_mediane_s,
  round((percentile_cont(0.9) within group (order by duree_fiche_ms) / 1000)::numeric, 1) as fiche_90e_s
from public.livres
where duree_fiche_ms is not null -- les livres saisis à la main n'ont pas de temps
group by 1, 2
order by 1 desc, 2;

-- DEC-28 : les tokens de l'IA, par jour, par personne et par appel. Pour le coût, multipliez par le tarif du modèle
-- (page Pricing d'Anthropic, en $ par million de tokens) : il change, il n'est pas écrit ici.
select
  to_char(date_trunc('day', t.le), 'YYYY-MM-DD') as jour,
  u.email,
  t.appel,
  t.modele,
  count(*) as appels,
  sum(t.tokens_entree) as tokens_entree,
  sum(t.tokens_sortie) as tokens_sortie
from public.tokens_ia t join auth.users u on u.id = t.proprietaire
group by 1, 2, 3, 4
order by 1 desc, 2, 3;
