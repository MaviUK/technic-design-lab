create table public.parts_catalogue (
  part_id text primary key check (length(btrim(part_id)) > 0),
  name text not null check (length(btrim(name)) > 0),
  category text not null check (length(btrim(category)) > 0),
  geometry jsonb not null default '{}'::jsonb check (jsonb_typeof(geometry) = 'object'),
  source text not null,
  verified boolean not null default false,
  created_at timestamptz not null default now()
);
create index parts_catalogue_category_idx on public.parts_catalogue(category);

create table public.inventory (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  part_id text not null references public.parts_catalogue(part_id) on delete restrict,
  colour_key text not null default 'unspecified' check (length(btrim(colour_key)) > 0),
  quantity integer not null check (quantity >= 0),
  notes text not null default '',
  created_at timestamptz not null default now(),
  primary key (user_id, part_id, colour_key)
);
create index inventory_part_idx on public.inventory(part_id);

create table public.designs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (length(btrim(name)) > 0),
  kind text not null check (kind in ('gear_train','chassis','custom')),
  description text not null default '',
  parameters jsonb not null default '{}'::jsonb check (jsonb_typeof(parameters) = 'object'),
  result jsonb not null default '{}'::jsonb check (jsonb_typeof(result) = 'object'),
  engine_version text not null default '0.1',
  validation_status text not null default 'concept_only' check (validation_status in ('concept_only','physically_tested')),
  created_at timestamptz not null default now(),
  unique (user_id,id)
);

create table public.design_parts (
  user_id uuid not null default auth.uid(),
  design_id uuid not null,
  part_id text not null references public.parts_catalogue(part_id) on delete restrict,
  colour_key text not null default 'unspecified' check (length(btrim(colour_key)) > 0),
  quantity integer not null check (quantity > 0),
  primary key (user_id,design_id,part_id,colour_key),
  foreign key (user_id,design_id) references public.designs(user_id,id) on delete cascade
);
create index design_parts_part_idx on public.design_parts(part_id);

create table public.build_steps (
  user_id uuid not null default auth.uid(),
  design_id uuid not null,
  step_number integer not null check (step_number > 0),
  title text not null default '',
  instructions text not null default '',
  placements jsonb not null default '[]'::jsonb check (jsonb_typeof(placements) = 'array'),
  parts_used jsonb not null default '[]'::jsonb check (jsonb_typeof(parts_used) = 'array'),
  primary key (user_id,design_id,step_number),
  foreign key (user_id,design_id) references public.designs(user_id,id) on delete cascade
);

alter table public.parts_catalogue enable row level security;
alter table public.inventory enable row level security;
alter table public.designs enable row level security;
alter table public.design_parts enable row level security;
alter table public.build_steps enable row level security;

revoke all on public.parts_catalogue, public.inventory, public.designs, public.design_parts, public.build_steps from public, anon, authenticated;
grant select on public.parts_catalogue to anon, authenticated;
grant select, insert, update, delete on public.inventory, public.designs, public.design_parts, public.build_steps to authenticated;
grant select, insert, update, delete on public.parts_catalogue, public.inventory, public.designs, public.design_parts, public.build_steps to service_role;

create policy catalogue_read on public.parts_catalogue for select to anon,authenticated using (true);
create policy inventory_own on public.inventory for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy designs_own on public.designs for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy design_parts_own on public.design_parts for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy build_steps_own on public.build_steps for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

insert into public.parts_catalogue(part_id,name,category,geometry,source,verified) values
('10928','8-tooth spur gear','gear','{"teeth":8,"gear_type":"spur"}','Technic Design Lab v0.1 prototype',false),
('4019','16-tooth spur gear','gear','{"teeth":16,"gear_type":"spur"}','Technic Design Lab v0.1 prototype',false),
('3648','24-tooth spur gear','gear','{"teeth":24,"gear_type":"spur"}','Technic Design Lab v0.1 prototype',false),
('3649','40-tooth spur gear','gear','{"teeth":40,"gear_type":"spur"}','Technic Design Lab v0.1 prototype',false),
('32525','11-hole thick liftarm','beam','{"holes":11}','Technic Design Lab v0.1 prototype',false),
('32278','15-hole thick liftarm','beam','{"holes":15}','Technic Design Lab v0.1 prototype',false),
('64179','5 × 7 open-centre frame','frame','{"width":5,"length":7}','Technic Design Lab v0.1 prototype',false);
