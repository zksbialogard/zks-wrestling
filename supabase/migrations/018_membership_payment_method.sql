alter table public.membership_fees
  add column if not exists payment_method text
    check (payment_method is null or payment_method in ('cash', 'transfer', 'blik'));
