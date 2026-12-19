create table public.part_ldraw_links (
 part_id text primary key references public.parts_catalogue(part_id) on delete restrict,
 model_id text not null check(model_id ~ '^[a-z0-9._-]+$'),match_method text not null check(match_method in ('explicit_bricklink','exact_unprinted')),
 description text not null,license text not null,release text not null
);
create index part_ldraw_links_model_idx on public.part_ldraw_links(model_id);
alter table public.part_ldraw_links enable row level security;
revoke all on public.part_ldraw_links from public,anon,authenticated;
grant select on public.part_ldraw_links to anon,authenticated;
grant select,insert,update,delete on public.part_ldraw_links to service_role;
create policy ldraw_links_read on public.part_ldraw_links for select to anon,authenticated using(true);
comment on table public.part_ldraw_links is 'Conservative links to official LDraw 2026-11 files. Matching is identifier-based, not physical verification. Explicit BrickLink keywords and exact unprinted filenames only; ambiguous candidates are excluded.';
create or replace function public.catalogue_page(p_query text default '',p_category text default '',p_colour_id integer default null,p_ids text[] default null,p_offset integer default 0,p_limit integer default 40)
returns jsonb language sql stable security invoker set search_path='' as $$
with filtered as materialized (
 select p.part_id,p.name,p.category,p.source_category,p.material,p.catalogue_status,p.bricklink_category_id,p.bricklink_alternate_ids,p.bricklink_weight_grams,p.bricklink_dimensions,m.model_id as ldraw_model_id,m.match_method as ldraw_match_method,m.description as ldraw_description,m.license as ldraw_license,m.release as ldraw_release
 from public.parts_catalogue p left join public.part_ldraw_links m on m.part_id=p.part_id
 where (p_ids is null or p.part_id=any(p_ids))
 and (p_ids is not null or lower(p.part_id)=lower(trim(p_query)) or (p.catalogue_status<>'legacy_alias' and (p.bricklink_category_id is not null or not exists(select 1 from public.parts_catalogue where bricklink_category_id is not null))))
 and (coalesce(p_category,'')='' or coalesce(p.source_category,p.category)=p_category)
 and (p_colour_id is null or exists(select 1 from public.part_colours c where c.part_id=p.part_id and c.colour_id=p_colour_id))
 and not exists (select 1 from regexp_split_to_table(lower(left(trim(coalesce(p_query,'')),150)), '\s+') w where w<>'' and strpos(lower(concat_ws(' ',p.part_id,p.name,p.source_category,p.category,p.material,p.bricklink_alternate_ids)),w)=0)
), paged as (
 select * from filtered order by (lower(part_id)=lower(trim(p_query))) desc,name,part_id offset greatest(0,p_offset) limit least(100,greatest(1,p_limit))
)
select jsonb_build_object('total',(select count(*) from filtered),'rows',coalesce((select jsonb_agg(to_jsonb(p)||jsonb_build_object('colour_ids',coalesce((select jsonb_agg(c.colour_id order by c.colour_id) from public.part_colours c where c.part_id=p.part_id),'[]'::jsonb)) order by (lower(p.part_id)=lower(trim(p_query))) desc,p.name,p.part_id) from paged p),'[]'::jsonb));
$$;
