-- Składki członkowskie (150 zł/miesiąc, płatność gotówką)
create table if not exists public.membership_fees (
  id uuid primary key default gen_random_uuid(),
  parent_uid text not null,
  child_id text not null,
  child_name text not null,
  child_surname text not null,
  period_month text not null,
  amount_grosze integer not null default 15000 check (amount_grosze > 0),
  due_date date not null,
  status text not null default 'due'
    check (status in ('due', 'paid', 'overdue', 'waived')),
  paid_at timestamptz,
  paid_note text,
  recorded_by_uid text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists membership_fees_child_period_uidx
  on public.membership_fees (child_id, period_month);

create index if not exists membership_fees_period_status_idx
  on public.membership_fees (period_month, status);

create index if not exists membership_fees_parent_uid_idx
  on public.membership_fees (parent_uid, period_month desc);

create table if not exists public.membership_fee_reminders (
  id uuid primary key default gen_random_uuid(),
  fee_id uuid not null references public.membership_fees(id) on delete cascade,
  reminder_key text not null,
  sent_at timestamptz not null default now()
);

create unique index if not exists membership_fee_reminders_fee_key_uidx
  on public.membership_fee_reminders (fee_id, reminder_key);

alter table public.membership_fees enable row level security;
alter table public.membership_fee_reminders enable row level security;

create policy "membership_fees_service_only"
  on public.membership_fees
  for all
  using (false)
  with check (false);

create policy "membership_fee_reminders_service_only"
  on public.membership_fee_reminders
  for all
  using (false)
  with check (false);
