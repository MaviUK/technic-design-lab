create table public.part_ldraw_assets (
 model_id text primary key check(model_id ~ '^[a-z0-9._-]+$'),
 release text not null,
 bundle_base64 text not null check(length(bundle_base64)<=4000000),
 compressed_bytes integer not null check(compressed_bytes>0),
 sha256 text not null check(sha256~'^[a-f0-9]{64}$')
);
alter table public.part_ldraw_assets enable row level security;
revoke all on public.part_ldraw_assets from public,anon,authenticated;
grant select on public.part_ldraw_assets to anon,authenticated;
grant select,insert,update,delete on public.part_ldraw_assets to service_role;
create policy ldraw_assets_read on public.part_ldraw_assets for select to anon,authenticated using(true);
comment on table public.part_ldraw_assets is 'Gzipped, dependency-complete text bundles from official LDraw 2026-11, with original source headers/licenses retained. Geometry preview only.';
