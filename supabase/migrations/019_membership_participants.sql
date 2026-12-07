-- Lista uczestników składek (import z Word / edycja admina)
create table if not exists public.membership_participants (
  id uuid primary key default gen_random_uuid(),
  child_name text not null,
  child_surname text not null,
  child_id text,
  parent_uid text,
  active boolean not null default true,
  source text not null default 'manual'
    check (source in ('manual', 'import', 'app')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists membership_participants_active_idx
  on public.membership_participants (active);

create unique index if not exists membership_participants_name_uidx
  on public.membership_participants (
    lower(trim(child_name)),
    lower(trim(child_surname))
  );

alter table public.membership_fees
  alter column parent_uid drop not null;

alter table public.membership_fees
  add column if not exists participant_id uuid
    references public.membership_participants(id) on delete set null;

alter table public.membership_participants enable row level security;

create policy "membership_participants_service_only"
  on public.membership_participants
  for all
  using (false)
  with check (false);
