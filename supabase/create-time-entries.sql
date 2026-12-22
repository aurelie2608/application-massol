-- À exécuter dans le SQL Editor du projet Supabase connecté.
-- Les comptes et leurs rôles restent dans Payload. La table est réservée
-- au serveur applicatif, qui doit vérifier la session et filtrer par employé.
begin;

create table public.time_entries (
  id uuid primary key default gen_random_uuid(),
  employee_id text not null check (btrim(employee_id) <> ''),
  date date not null,
  start_time time not null,
  end_time time not null,
  break_minutes integer not null default 0 check (break_minutes >= 0),
  total_minutes integer generated always as (
    (extract(epoch from (end_time - start_time)) / 60)::integer - break_minutes
  ) stored,
  details jsonb not null,
  day_detail text not null default '' check (char_length(day_detail) <= 4000),
  created_at timestamptz not null default now(),
  constraint time_entries_valid_hours check (
    start_time < end_time and end_time < time '24:00'
    and extract(second from start_time) = 0 and extract(second from end_time) = 0
    and total_minutes > 0
  )
);

create function public.time_entry_client_minutes(client_details jsonb)
returns integer
language plpgsql
immutable
strict
set search_path = ''
as $$
declare
  item jsonb;
  duration integer;
  minutes_sum integer := 0;
begin
  if jsonb_typeof(client_details) <> 'array' then
    return -1;
  end if;
  if jsonb_array_length(client_details) not between 1 and 30 then
    return -1;
  end if;
  for item in select value from jsonb_array_elements(client_details)
  loop
    if jsonb_typeof(item) is distinct from 'object'
      or jsonb_typeof(item->'client') is distinct from 'string'
      or char_length(btrim(item->>'client')) not between 1 and 120
      or jsonb_typeof(item->'minutes') is distinct from 'number'
      or (item->>'minutes') !~ '^[1-9][0-9]{0,3}$'
    then
      return -1;
    end if;
    duration := (item->>'minutes')::integer;
    minutes_sum := minutes_sum + duration;
  end loop;
  return minutes_sum;
end;
$$;

alter table public.time_entries
  add constraint time_entries_client_total
  check (public.time_entry_client_minutes(details) = total_minutes);

create index time_entries_date_idx on public.time_entries (date desc, id);
create index time_entries_employee_date_idx on public.time_entries (employee_id, date desc, id);

alter table public.time_entries enable row level security;
revoke all on public.time_entries from public, anon, authenticated, service_role;
revoke all on function public.time_entry_client_minutes(jsonb) from public, anon, authenticated, service_role;
grant execute on function public.time_entry_client_minutes(jsonb) to service_role;
grant select on public.time_entries to service_role;
grant insert (employee_id, date, start_time, end_time, break_minutes, details, day_detail)
  on public.time_entries to service_role;

commit;
