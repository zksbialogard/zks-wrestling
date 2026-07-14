create table if not exists app_daily_visits (
  visit_date date primary key,
  visit_count integer not null default 0 check (visit_count >= 0),
  updated_at timestamptz not null default now()
);

create or replace function increment_app_daily_visit(p_visit_date date)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into app_daily_visits (visit_date, visit_count)
  values (p_visit_date, 1)
  on conflict (visit_date) do update
  set
    visit_count = app_daily_visits.visit_count + 1,
    updated_at = now();
end;
$$;

grant execute on function increment_app_daily_visit(date) to service_role;
