-- Admin-only company settings with optimistic concurrency and immutable history.
create table if not exists public.company_fiscal_profile (
 id text primary key check (id = 'althera'), profile jsonb not null,
 updated_at timestamptz not null default clock_timestamp()
);
create table if not exists public.company_fiscal_profile_history (
 id bigint generated always as identity primary key,
 profile jsonb not null, recorded_at timestamptz not null default clock_timestamp()
);
alter table public.company_fiscal_profile enable row level security;
alter table public.company_fiscal_profile_history enable row level security;
revoke all on public.company_fiscal_profile, public.company_fiscal_profile_history from anon, authenticated;
create or replace function public.save_company_fiscal_profile(new_profile jsonb, expected_updated_at timestamptz)
returns timestamptz language plpgsql security invoker set search_path=public as $$
declare previous_time timestamptz; saved_time timestamptz;
begin
 perform pg_advisory_xact_lock(58295001);
 select updated_at into previous_time from company_fiscal_profile where id='althera' for update;
 if previous_time is distinct from expected_updated_at then raise exception 'conflict'; end if;
 saved_time:=clock_timestamp();
 insert into company_fiscal_profile(id,profile,updated_at) values('althera',new_profile,saved_time)
 on conflict(id) do update set profile=excluded.profile,updated_at=excluded.updated_at;
 insert into company_fiscal_profile_history(profile,recorded_at) values(new_profile,saved_time);
 return saved_time;
end $$;
revoke all on function public.save_company_fiscal_profile(jsonb,timestamptz) from public,anon,authenticated;
grant execute on function public.save_company_fiscal_profile(jsonb,timestamptz) to service_role;
grant all on public.company_fiscal_profile,public.company_fiscal_profile_history to service_role;
grant usage,select on sequence public.company_fiscal_profile_history_id_seq to service_role;
