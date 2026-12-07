-- Zgłoszenie płatności od rodzica (do szybkiej weryfikacji przez admina)
alter table public.membership_fees
  add column if not exists parent_reported_method text
    check (parent_reported_method is null or parent_reported_method in ('transfer', 'blik')),
  add column if not exists parent_reported_at timestamptz;

create index if not exists membership_fees_parent_report_idx
  on public.membership_fees (parent_reported_at desc)
  where parent_reported_method is not null;
