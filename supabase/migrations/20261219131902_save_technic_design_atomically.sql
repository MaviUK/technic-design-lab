create function public.save_technic_design(
 p_name text,p_kind text,p_parameters jsonb,p_result jsonb,p_parts jsonb,p_engine_version text
) returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_design uuid;
begin
  if v_user is null then
    raise exception 'Sign in to save a design.' using errcode='42501';
  end if;
  if p_name is null or length(btrim(p_name)) not between 1 and 120 then
    raise exception 'Design name must contain 1 to 120 characters.';
  end if;
  if p_kind is null or p_kind not in ('gear_train','chassis','custom') then
    raise exception 'Invalid design type.';
  end if;
  if p_parameters is null or jsonb_typeof(p_parameters) <> 'object' or
     p_result is null or jsonb_typeof(p_result) <> 'object' then
    raise exception 'Design parameters and result must be objects.';
  end if;
  if p_parts is null or jsonb_typeof(p_parts) <> 'array' then
    raise exception 'Parts must be an array.';
  end if;
  if jsonb_array_length(p_parts)>4000 or pg_column_size(p_result)>2000000 or pg_column_size(p_parameters)>100000 then
    raise exception 'Design exceeds the supported size.';
  end if;
  if p_engine_version is null or length(btrim(p_engine_version)) not between 1 and 40 then
    raise exception 'Invalid engine version.';
  end if;
  insert into public.designs(user_id,name,kind,parameters,result,engine_version,validation_status)
  values(v_user,btrim(p_name),p_kind,p_parameters,p_result,p_engine_version,'concept_only') returning id into v_design;
  insert into public.design_parts(user_id,design_id,part_id,colour_key,quantity)
  select v_user,v_design,p.part_id,coalesce(p.colour_key,'unspecified'),p.quantity
  from jsonb_to_recordset(p_parts) as p(part_id text,colour_key text,quantity integer);
  return v_design;
end;
$$;
revoke all on function public.save_technic_design(text,text,jsonb,jsonb,jsonb,text) from public,anon,authenticated;
grant execute on function public.save_technic_design(text,text,jsonb,jsonb,jsonb,text) to authenticated;
comment on function public.save_technic_design(text,text,jsonb,jsonb,jsonb,text) is 'Creates an owned design and its bill of materials atomically, with caller privileges and RLS.';
