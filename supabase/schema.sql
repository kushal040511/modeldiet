-- ModelDiet database. Paste this whole file into the Supabase SQL editor once and run it.
-- The app only talks to the database from the server with the service-role key, so every table
-- has row-level security turned on with no policies: the public anon key can read or write nothing.

create table if not exists reports (
  id text primary key,
  lines jsonb not null,
  as_of date not null,
  created_at timestamptz not null default now()
);

create table if not exists leads (
  id uuid primary key default gen_random_uuid(),
  report_id text not null references reports (id) on delete cascade,
  email text not null,
  company text,
  role text,
  spend_band text,
  intent text not null check (intent in ('save', 'call', 'price_alert')),
  created_at timestamptz not null default now()
);

create table if not exists rate_limits (
  key text not null,
  window_start timestamptz not null,
  count integer not null default 0,
  primary key (key, window_start)
);

create table if not exists llm_spend (
  day date primary key,
  reserved_usd numeric(12, 6) not null default 0
);

alter table reports enable row level security;
alter table leads enable row level security;
alter table rate_limits enable row level security;
alter table llm_spend enable row level security;

-- Counts one hit in the current fixed window and says whether it is still within the limit.
-- A single upsert, so two requests at the same moment can't both see the old count.
create or replace function hit_rate_limit(p_key text, p_window_seconds integer, p_max integer)
returns boolean
language sql
as $$
  insert into rate_limits as r (key, window_start, count)
  values (
    p_key,
    to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds),
    1
  )
  on conflict (key, window_start) do update set count = r.count + 1
  returning count <= p_max;
$$;

-- Reserves the worst-case cost of one LLM call against today's cap (UTC).
-- Returns false, and reserves nothing, if the reservation would go over the cap.
create or replace function reserve_llm_spend(p_amount numeric, p_cap numeric)
returns boolean
language plpgsql
as $$
declare
  ok boolean;
begin
  if p_amount > p_cap then
    return false;
  end if;
  insert into llm_spend as s (day, reserved_usd)
  values ((now() at time zone 'utc')::date, p_amount)
  on conflict (day) do update set reserved_usd = s.reserved_usd + p_amount
    where s.reserved_usd + p_amount <= p_cap
  returning true into ok;
  return coalesce(ok, false);
end;
$$;

-- Hands back the unused part of a reservation once the real cost is known.
create or replace function release_llm_spend(p_amount numeric)
returns void
language sql
as $$
  update llm_spend
  set reserved_usd = greatest(reserved_usd - p_amount, 0)
  where day = (now() at time zone 'utc')::date;
$$;

revoke execute on function hit_rate_limit(text, integer, integer) from public, anon, authenticated;
revoke execute on function reserve_llm_spend(numeric, numeric) from public, anon, authenticated;
revoke execute on function release_llm_spend(numeric) from public, anon, authenticated;

-- Old rate-limit windows are useless after a day; delete them now and then.
-- delete from rate_limits where window_start < now() - interval '1 day';
