create or replace function public.reject_wallet_ledger_mutation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'Wallet ledger entries are immutable; create a compensating entry instead'
    using errcode = '42501';
end;
$$;

create trigger wallet_ledger_is_immutable
  before update or delete on public.wallet_ledger
  for each row execute function public.reject_wallet_ledger_mutation();

revoke all on public.orders, public.order_items, public.payments,
  public.escrow_transactions, public.wallets, public.wallet_ledger,
  public.bank_accounts, public.withdrawals, public.disputes,
  public.dispute_evidence, public.refunds, public.reviews
  from anon, authenticated;

grant select on public.wallets, public.wallet_ledger, public.bank_accounts,
  public.withdrawals to authenticated;
grant select on public.reviews to anon, authenticated;

revoke all on function public.reject_wallet_ledger_mutation() from public, anon, authenticated;
