do $$ begin
 if (select count(*) from bricklink_import.parts)<>97614 or (select count(*) from bricklink_import.part_codes)<>111523 or (select count(*) from bricklink_import.categories)<>1232 or (select count(*) from bricklink_import.colours)<>215 then raise exception 'Incomplete import'; end if;
end $$;
-- Preserve existing internal colour identifiers. Only name-identical colours are joined, without guessing.
insert into public.colours(colour_id,name,rgb,is_transparent,source,source_revision,source_snapshot_date)
select 20000+b.colour_id,b.name,upper(b.rgb),b.colour_type ilike '%transparent%','BrickLink official export','2026-12-19','2026-12-19'
from bricklink_import.colours b where b.rgb ~ '^[0-9A-Fa-f]{6}$'
 and not exists(select 1 from public.colours c where lower(c.name)=lower(b.name))
on conflict(colour_id) do nothing;
insert into public.bricklink_colour_reference(bricklink_colour_id,name,rgb,colour_type,colour_id)
select b.colour_id,b.name,nullif(b.rgb,''),b.colour_type,
 (select c.colour_id from public.colours c where lower(c.name)=lower(b.name) and b.rgb ~ '^[0-9A-Fa-f]{6}$' order by c.colour_id limit 1)
from bricklink_import.colours b
on conflict(bricklink_colour_id) do update set name=excluded.name,rgb=excluded.rgb,colour_type=excluded.colour_type,colour_id=excluded.colour_id;
insert into public.parts_catalogue(part_id,name,category,source_category_id,source_category,source,source_revision,source_snapshot_date,catalogue_status,bricklink_category_id,bricklink_alternate_ids,bricklink_weight_grams,bricklink_dimensions)
select b.part_id,b.name,b.category_name,b.category_id,b.category_name,'BrickLink official export','2026-12-19','2026-12-19','source_matched',b.category_id,nullif(b.alternate_item_numbers,''),case when b.weight_grams ~ '^[0-9]+(\.[0-9]+)?$' then b.weight_grams::numeric end,nullif(b.dimensions,'')
from bricklink_import.parts b
on conflict(part_id) do update set name=excluded.name,source_category_id=excluded.source_category_id,source_category=excluded.source_category,source=excluded.source,source_revision=excluded.source_revision,source_snapshot_date=excluded.source_snapshot_date,catalogue_status='source_matched',bricklink_category_id=excluded.bricklink_category_id,bricklink_alternate_ids=excluded.bricklink_alternate_ids,bricklink_weight_grams=excluded.bricklink_weight_grams,bricklink_dimensions=excluded.bricklink_dimensions;
insert into public.bricklink_element_codes(part_id,bricklink_colour_id,element_code)
select distinct c.part_id,b.colour_id,c.element_code from bricklink_import.part_codes c join bricklink_import.colours b on b.name=c.colour_name
on conflict do nothing;
