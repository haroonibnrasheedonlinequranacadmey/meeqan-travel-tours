create table if not exists public.voucher_status_history (
 id uuid primary key default gen_random_uuid(), voucher_id uuid not null references public.vouchers(id) on delete cascade,
 old_status text, new_status text not null, changed_by uuid references auth.users(id) on delete set null, changed_at timestamptz not null default now()
);
alter table public.voucher_status_history enable row level security;
drop policy if exists voucher_status_history_read_crm on public.voucher_status_history;
create policy voucher_status_history_read_crm on public.voucher_status_history for select to authenticated using(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.active=true and p.role in ('admin','staff','accounts')));
drop policy if exists voucher_status_history_insert_crm on public.voucher_status_history;
create policy voucher_status_history_insert_crm on public.voucher_status_history for insert to authenticated with check(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.active=true and p.role in ('admin','staff')));
grant select,insert on public.voucher_status_history to authenticated;
create or replace function public.guard_voucher_lifecycle()
returns trigger language plpgsql security invoker set search_path=public as $$
declare current_role text;
begin
 select role into current_role from public.profiles where id=auth.uid() and active=true;
 if current_role not in ('admin','staff') then raise exception 'Not allowed to manage vouchers'; end if;
 if TG_OP='INSERT' then
  if new.status in ('Final','Void') and current_role<>'admin' then raise exception 'Only an Admin can create a Final or Void voucher'; end if;
  return new;
 end if;
 if old.status='Final' and current_role<>'admin' then raise exception 'Final vouchers can only be edited by an Admin'; end if;
 if old.status='Void' and current_role<>'admin' then raise exception 'Void vouchers are locked'; end if;
 if new.status='Void' and current_role<>'admin' then raise exception 'Only an Admin can void a voucher'; end if;
 if new.status is distinct from old.status then insert into public.voucher_status_history(voucher_id,old_status,new_status,changed_by) values(new.id,old.status,new.status,auth.uid()); end if;
 new.updated_at=now(); return new;
end $$;
drop trigger if exists voucher_lifecycle_guard on public.vouchers;
create trigger voucher_lifecycle_guard before insert or update on public.vouchers for each row execute function public.guard_voucher_lifecycle();