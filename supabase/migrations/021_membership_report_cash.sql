alter table public.membership_fees
  drop constraint if exists membership_fees_parent_reported_method_check;

alter table public.membership_fees
  add constraint membership_fees_parent_reported_method_check
  check (
    parent_reported_method is null
    or parent_reported_method in ('transfer', 'blik', 'cash')
  );
