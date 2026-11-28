begin;

-- Each token identifies one field revision, even across deletion and re-creation.
alter table library_entries
  add column status_version uuid not null default gen_random_uuid(),
  add column rating_version uuid not null default gen_random_uuid(),
  add column minutes_version uuid not null default gen_random_uuid();
alter table library_applied_operations
  add column fingerprint bytea,
  add column outcome jsonb;

-- A v1 receipt has no payload from which to reconstruct a digest.
-- It remains authoritative evidence that its ID was already applied.
create function apply_library_operations_v2(account_id uuid, operations jsonb)
returns jsonb language plpgsql as $$
declare
  op jsonb;
  op_id uuid;
  field_name text;
  game_slug text;
  digest bytea;
  receipt library_applied_operations%rowtype;
  existing library_entries%rowtype;
  field_version uuid;
  result jsonb;
  results jsonb := '[]';
begin
  -- Serialize batches for the same account, including missing rows and duplicate IDs.
  perform id from users where id = account_id for update;
  for op in select value from jsonb_array_elements(operations) with ordinality order by ordinality loop
    op_id := (op->>'id')::uuid;
    field_name := op->>'kind';
    game_slug := op->>'slug';
    digest := sha256(convert_to(op::text, 'UTF8'));
    result := jsonb_build_object('id', op_id);
    select * into receipt from library_applied_operations
      where user_id = account_id and operation_id = op_id;
    if found then
      if receipt.fingerprint is null then
        result := result || '{"error":"legacy_receipt"}'::jsonb;
      elsif receipt.fingerprint <> digest then
        result := result || '{"error":"operation_id_reused"}'::jsonb;
      else
        result := receipt.outcome;
      end if;
    else
      if field_name in ('add','import') then
        insert into library_entries (user_id, slug, status, added_at, rating, minutes,
          status_version, rating_version, minutes_version)
        values (account_id, game_slug, op#>>'{entry,status}', (op#>>'{entry,addedAt}')::bigint,
          (op#>>'{entry,rating}')::integer, (op#>>'{entry,minutes}')::integer, op_id, op_id, op_id)
        on conflict (user_id, slug) do nothing;
      elsif field_name = 'remove' then
        delete from library_entries where user_id = account_id and slug = game_slug;
      elsif field_name in ('status','rating','minutes') then
        select * into existing from library_entries where user_id = account_id and slug = game_slug;
        field_version := (to_jsonb(existing)->>(field_name || '_version'))::uuid;
        if field_version is null or field_version is distinct from (op->>'expectedVersion')::uuid then
          result := result || jsonb_build_object('error','field_conflict',
            'version',field_version,'value',to_jsonb(existing)->field_name);
        elsif field_name = 'status' then
          update library_entries set status = op->>'status', status_version = op_id
            where user_id = account_id and slug = game_slug;
        elsif field_name = 'rating' then
          update library_entries set rating = (op->>'value')::integer, rating_version = op_id
            where user_id = account_id and slug = game_slug;
        else
          update library_entries set minutes = (op->>'value')::integer, minutes_version = op_id
            where user_id = account_id and slug = game_slug;
        end if;
      else
        raise exception 'Invalid operation kind';
      end if;
      insert into library_applied_operations (user_id, operation_id, fingerprint, outcome)
        values (account_id, op_id, digest, result);
    end if;
    results := results || jsonb_build_array(result);
  end loop;
  return results;
end;
$$;
-- Older servers assume any successful call applied the entire batch.
-- Roll back on conflict so they cannot acknowledge a rejected field edit.
create or replace function apply_library_operations(account_id uuid, operations jsonb)
returns void language plpgsql as $$
declare
  results jsonb;
begin
  results := apply_library_operations_v2(account_id, operations);
  if exists (select 1 from jsonb_array_elements(results) item where item ? 'error') then
    raise exception 'Refresh the client to resolve pending changes';
  end if;
end;
$$;
commit;
