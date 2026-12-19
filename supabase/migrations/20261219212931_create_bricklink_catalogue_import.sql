create schema if not exists bricklink_import;
revoke all on schema bricklink_import from public,anon,authenticated;
create table bricklink_import.parts (
 part_id text primary key,category_id integer not null,category_name text not null,name text not null,alternate_item_numbers text,weight_grams text,dimensions text
);
create table bricklink_import.categories (category_id integer primary key,name text not null);
create table bricklink_import.colours (colour_id integer primary key,name text not null,rgb text,colour_type text,parts_count text,in_sets text,wanted text,for_sale text,year_from text,year_to text);
create table bricklink_import.part_codes (row_number integer primary key,part_id text not null,colour_name text not null,element_code text not null);
create table bricklink_import.import_manifest (dataset text primary key, row_count integer not null, sha256 text not null, downloaded_at timestamptz not null);
alter table bricklink_import.parts enable row level security;
alter table bricklink_import.categories enable row level security;
alter table bricklink_import.colours enable row level security;
alter table bricklink_import.part_codes enable row level security;
alter table bricklink_import.import_manifest enable row level security;
revoke all on all tables in schema bricklink_import from public,anon,authenticated;
comment on schema bricklink_import is 'Raw BrickLink official catalogue export, downloaded 2026-12-19; user confirms reuse permission. Intentionally not an exposed API schema.';

