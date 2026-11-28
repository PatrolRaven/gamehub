begin;

create table if not exists auth_rate_events (
  id uuid primary key default gen_random_uuid(),
  bucket text not null,
  occurred_at timestamptz not null,
  pending boolean not null
);
create index if not exists auth_rate_bucket_time on auth_rate_events (bucket, occurred_at);
create index if not exists auth_rate_time on auth_rate_events (occurred_at);

-- Serialize admission per key across all function instances. In-flight password
-- checks reserve capacity so parallel callers cannot all observe four failures.
create or replace function reserve_auth_attempt(key text, email_attempt boolean)
returns table (attempt_id uuid, retry_after integer)
language plpgsql as $$
declare
  checked_at timestamptz;
  used integer;
  oldest timestamptz;
begin
  perform pg_advisory_xact_lock(hashtextextended(key, 0));
  checked_at := clock_timestamp();
  -- Remove expired events across keys in bounded, nonblocking batches.
  delete from auth_rate_events where id in (
    select e.id from auth_rate_events e
    where e.occurred_at <= checked_at - interval '15 minutes'
    order by e.occurred_at limit 64 for update skip locked
  );
  select count(*), min(occurred_at) into used, oldest from auth_rate_events
    where bucket = key and occurred_at > checked_at - interval '15 minutes';
  if used >= (case when email_attempt then 5 else 20 end) then
    retry_after := greatest(1, ceil(extract(epoch from oldest + interval '15 minutes' - checked_at))::integer);
  else
    insert into auth_rate_events(bucket, occurred_at, pending)
      values(key, checked_at, email_attempt) returning id into attempt_id;
    retry_after := 0;
  end if;
  return next;
end;
$$;

-- Successful authentication clears completed failures but leaves reservations
-- for other in-flight verifications until those verifications finish.
create or replace function finish_auth_attempt(key text, attempt uuid, outcome text)
returns void language plpgsql as $$
begin
  perform pg_advisory_xact_lock(hashtextextended(key, 0));
  case outcome
    when 'success' then
      delete from auth_rate_events where bucket = key and (not pending or id = attempt);
    when 'failure' then
      update auth_rate_events set pending = false where bucket = key and id = attempt;
    when 'cancel' then
      delete from auth_rate_events where bucket = key and id = attempt and pending;
    else raise exception 'Invalid auth attempt outcome';
  end case;
end;
$$;

commit;
