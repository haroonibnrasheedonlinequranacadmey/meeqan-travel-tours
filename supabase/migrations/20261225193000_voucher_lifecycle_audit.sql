-- Meeqan voucher lifecycle audit and controlled status transitions.
-- Applied to the existing production Supabase project after explicit user approval.
create table if not exists public.voucher_status_history (
  id uuid primary key default gen_random_uuid(),
  voucher_id uuid not null references public.vouchers(id) on delete restrict,
  old_status text,
  new_status text not null,
  note text,
  changed_by uuid references auth.users(id) on delete set null,
  changed_at timestamptz not null default now()
);
alter table public.voucher_status_history add column if not exists note text;
create index if not exists voucher_status_history_voucher_changed_idx
  on public.voucher_status_history(voucher_id, changed_at desc);
alter table public.voucher_status_history enable row level security;
drop policy if exists voucher_status_history_staff_read on public.voucher_status_history;
create policy voucher_status_history_staff_read
  on public.voucher_status_history for select to authenticated
  using (private.crm_role() in ('admin','staff','accounts'));
revoke all on public.voucher_status_history from anon, public;
grant select on public.voucher_status_history to authenticated;

-- Enforce lifecycle rules even if a client attempts a direct table update instead of the RPC.
create or replace function public.enforce_voucher_status_rules()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_role text := private.crm_role();
begin
  if auth.uid() is null or v_role not in ('admin','staff') then
    raise exception 'Not authorized to create or change vouchers' using errcode = '42501';
  end if;
  if new.status not in ('Draft','Pending','Confirmed','Final','Void','Cancelled','Used','Expired') then
    raise exception 'Invalid voucher status';
  end if;
  if new.status in ('Final','Void') and v_role <> 'admin' then
    raise exception 'Only an Admin can finalize or void a voucher' using errcode = '42501';
  end if;
  if tg_op = 'UPDATE' and old.status in ('Void','Cancelled','Used','Expired')
     and new.status is distinct from old.status then
    raise exception 'This voucher is closed and cannot be reopened through a normal status change';
  end if;
  return new;
end;
$$;
revoke all on function public.enforce_voucher_status_rules() from public, anon, authenticated;
drop trigger if exists vouchers_enforce_status_rules on public.vouchers;
create trigger vouchers_enforce_status_rules
before insert or update of status on public.vouchers
for each row execute function public.enforce_voucher_status_rules();

create or replace function public.capture_voucher_status_history()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.voucher_status_history(voucher_id, old_status, new_status, note, changed_by)
    values (new.id, null, new.status, 'Voucher created', auth.uid());
  elsif new.status is distinct from old.status then
    insert into public.voucher_status_history(voucher_id, old_status, new_status, note, changed_by)
    values (new.id, old.status, new.status, null, auth.uid());
  end if;
  return new;
end;
$$;
revoke all on function public.capture_voucher_status_history() from public, anon, authenticated;
drop trigger if exists vouchers_capture_status_history on public.vouchers;
create trigger vouchers_capture_status_history
after insert or update of status on public.vouchers
for each row execute function public.capture_voucher_status_history();

create or replace function public.transition_voucher_status(
  p_voucher_id uuid,
  p_new_status text,
  p_note text default null
)
returns public.vouchers
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_role text;
  v_current public.vouchers;
  v_next text := initcap(lower(trim(coalesce(p_new_status,''))));
begin
  v_role := private.crm_role();
  if auth.uid() is null or v_role not in ('admin','staff') then
    raise exception 'Not authorized to change voucher status' using errcode = '42501';
  end if;
  if v_next not in ('Draft','Pending','Confirmed','Final','Void','Cancelled','Used','Expired') then
    raise exception 'Invalid voucher status';
  end if;
  select * into v_current from public.vouchers where id = p_voucher_id for update;
  if not found then raise exception 'Voucher not found'; end if;
  if v_current.status in ('Void','Cancelled','Used','Expired') and v_next <> v_current.status then
    raise exception 'This voucher is closed and cannot be reopened through a normal status change';
  end if;
  if v_next in ('Final','Void') and v_role <> 'admin' then
    raise exception 'Only an Admin can finalize or void a voucher' using errcode = '42501';
  end if;
  if v_next = v_current.status then return v_current; end if;
  update public.vouchers set status = v_next, updated_at = now() where id = p_voucher_id returning * into v_current;
  if nullif(trim(coalesce(p_note,'')),'') is not null then
    update public.voucher_status_history
      set note = trim(p_note)
      where id = (select id from public.voucher_status_history where voucher_id=p_voucher_id order by changed_at desc, id desc limit 1);
  end if;
  return v_current;
end;
$$;
revoke all on function public.transition_voucher_status(uuid,text,text) from public, anon;
grant execute on function public.transition_voucher_status(uuid,text,text) to authenticated;
