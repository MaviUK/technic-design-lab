alter table public.parts_catalogue add column bricklink_category_id integer,
 add column bricklink_alternate_ids text,
 add column bricklink_weight_grams numeric,
 add column bricklink_dimensions text;
create index parts_catalogue_bl_category on public.parts_catalogue(bricklink_category_id);
create index parts_catalogue_source_name on public.parts_catalogue(source_category,name,part_id);
create table public.bricklink_colour_reference (
 bricklink_colour_id integer primary key, name text not null, rgb text, colour_type text, colour_id integer references public.colours(colour_id)
);
create table public.bricklink_element_codes (
 part_id text not null references public.parts_catalogue(part_id),
 bricklink_colour_id integer not null references public.bricklink_colour_reference(bricklink_colour_id),
 element_code text not null,
 primary key(part_id,bricklink_colour_id,element_code)
);
create index bricklink_element_codes_colour_idx on public.bricklink_element_codes(bricklink_colour_id,part_id);
create index bricklink_element_codes_code_idx on public.bricklink_element_codes(element_code);
alter table public.bricklink_colour_reference enable row level security;
alter table public.bricklink_element_codes enable row level security;
revoke all on public.bricklink_colour_reference,public.bricklink_element_codes from public,anon,authenticated;
grant select on public.bricklink_colour_reference,public.bricklink_element_codes to anon,authenticated;
grant select,insert,update,delete on public.bricklink_colour_reference,public.bricklink_element_codes to service_role;
create policy bricklink_colour_read on public.bricklink_colour_reference for select to anon,authenticated using(true);
create policy bricklink_element_read on public.bricklink_element_codes for select to anon,authenticated using(true);
create or replace view public.part_colours with(security_invoker=true) as
select e.part_id,e.colour_id,c.name as colour_name,c.rgb,c.is_transparent from public.part_elements e join public.colours c using(colour_id)
union
select e.part_id,c.colour_id,c.name,c.rgb,c.is_transparent from public.bricklink_element_codes e join public.bricklink_colour_reference b using(bricklink_colour_id) join public.colours c on c.colour_id=b.colour_id;
comment on view public.part_colours is 'Distinct recorded part-colour combinations from original Rebrickable element codes and BrickLink element codes; availability may be incomplete.';
create function public.catalogue_filters() returns jsonb
language sql stable security invoker set search_path='' as $$
select jsonb_build_object(
 'categories',coalesce((select jsonb_agg(x.category order by x.category) from (select distinct coalesce(source_category,category) category from public.parts_catalogue where bricklink_category_id is not null or not exists(select 1 from public.parts_catalogue where bricklink_category_id is not null)) x),'[]'::jsonb),
 'colours',coalesce((select jsonb_agg(to_jsonb(x) order by x.name) from (select colour_id,name,rgb,is_transparent from public.colours) x),'[]'::jsonb)
);
$$;
create function public.catalogue_page(p_query text default '',p_category text default '',p_colour_id integer default null,p_ids text[] default null,p_offset integer default 0,p_limit integer default 40)
returns jsonb language sql stable security invoker set search_path='' as $$
with filtered as materialized (
 select p.part_id,p.name,p.category,p.source_category,p.material,p.catalogue_status,p.bricklink_category_id,p.bricklink_alternate_ids,p.bricklink_weight_grams,p.bricklink_dimensions
 from public.parts_catalogue p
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
revoke all on function public.catalogue_filters() from public;
revoke all on function public.catalogue_page(text,text,integer,text[],integer,integer) from public;
grant execute on function public.catalogue_filters() to anon,authenticated,service_role;
grant execute on function public.catalogue_page(text,text,integer,text[],integer,integer) to anon,authenticated,service_role;
