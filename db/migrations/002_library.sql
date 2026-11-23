begin;

create table if not exists library_entries (
  user_id uuid not null references users (id) on delete cascade,
  slug text not null,
  status text not null check (status in ('want', 'playing', 'completed', 'dropped')),
  added_at bigint not null check (added_at >= 0),
  rating integer check (rating between 1 and 10),
  minutes integer check (minutes > 0),
  primary key (user_id, slug)
);

create table if not exists library_applied_operations (
  user_id uuid not null references users (id) on delete cascade,
  operation_id uuid not null,
  primary key (user_id, operation_id)
);

-- Called by the server with the user obtained from its authenticated session.
-- The receipt and its effect commit or roll back together.
create or replace function apply_library_operations(account_id uuid, operations jsonb)
returns void
language plpgsql
as $$
declare
  operation jsonb;
  entry jsonb;
  game_slug text;
begin
  for operation in select value from jsonb_array_elements(operations) with ordinality order by ordinality loop
    insert into library_applied_operations (user_id, operation_id)
    values (account_id, (operation->>'id')::uuid)
    on conflict do nothing;
    if not found then
      continue;
    end if;

    game_slug := operation->>'slug';
    case operation->>'kind'
      when 'add', 'import' then
        entry := operation->'entry';
        insert into library_entries (user_id, slug, status, added_at, rating, minutes)
        values (account_id, game_slug, entry->>'status', (entry->>'addedAt')::bigint,
          (entry->>'rating')::integer, (entry->>'minutes')::integer)
        on conflict (user_id, slug) do nothing;
      when 'remove' then
        delete from library_entries where user_id = account_id and slug = game_slug;
      when 'status' then
        update library_entries set status = operation->>'status'
        where user_id = account_id and slug = game_slug;
      when 'rating' then
        update library_entries set rating = (operation->>'value')::integer
        where user_id = account_id and slug = game_slug;
      when 'minutes' then
        update library_entries set minutes = (operation->>'value')::integer
        where user_id = account_id and slug = game_slug;
      else
        raise exception 'Unknown library operation';
    end case;
  end loop;
end;
$$;

commit;
