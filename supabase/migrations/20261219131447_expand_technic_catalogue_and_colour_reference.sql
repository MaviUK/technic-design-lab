alter table public.parts_catalogue
  add column source_category_id integer,
  add column source_category text,
  add column material text,
  add column source_revision text,
  add column source_snapshot_date date,
  add column catalogue_status text not null default 'prototype' check (catalogue_status in ('prototype','source_matched','legacy_alias'));

create index parts_catalogue_source_category_idx on public.parts_catalogue(source_category_id);
create index parts_catalogue_status_idx on public.parts_catalogue(catalogue_status);

create table public.colours (
  colour_id integer primary key,
  name text not null check (length(btrim(name)) > 0),
  rgb text not null check (rgb ~ '^[0-9A-Fa-f]{6}$'),
  is_transparent boolean not null,
  source text not null,
  source_revision text not null,
  source_snapshot_date date not null
);

create table public.part_elements (
  element_id text primary key check (length(btrim(element_id)) > 0),
  part_id text not null references public.parts_catalogue(part_id) on delete restrict,
  colour_id integer not null references public.colours(colour_id) on delete restrict,
  design_id text,
  source text not null default 'Rebrickable mirror: CanardConfit/lego-inventory-tool',
  source_revision text not null default '4c348680fa4a7bd71c7294f02d445895e49c9eb4',
  source_snapshot_date date not null default '2026-01-23'
);
create index part_elements_part_colour_idx on public.part_elements(part_id,colour_id);
create index part_elements_colour_idx on public.part_elements(colour_id);

alter table public.colours enable row level security;
alter table public.part_elements enable row level security;
revoke all on public.colours,public.part_elements from public,anon,authenticated;
grant select on public.colours,public.part_elements to anon,authenticated;
grant select,insert,update,delete on public.colours,public.part_elements to service_role;
create policy colours_read on public.colours for select to anon,authenticated using (true);
create policy elements_read on public.part_elements for select to anon,authenticated using (true);

create view public.part_colours with (security_invoker=true) as
select distinct e.part_id,e.colour_id,c.name as colour_name,c.rgb,c.is_transparent
from public.part_elements e join public.colours c using(colour_id);
revoke all on public.part_colours from public,anon,authenticated;
grant select on public.part_colours to anon,authenticated,service_role;

comment on column public.parts_catalogue.verified is 'Engineering and geometry verification; source-matched catalogue records alone do not establish geometry or build validity.';
comment on column public.parts_catalogue.source_snapshot_date is 'Date the mirrored source repository contained the snapshot, not an independently verified upstream CSV download date.';
comment on view public.part_colours is 'Distinct part and colour combinations from imported Rebrickable element records; historical catalogue coverage may be incomplete.';
