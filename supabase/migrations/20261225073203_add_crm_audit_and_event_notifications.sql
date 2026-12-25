create table if not exists public.audit_logs (
  id bigint generated always as identity primary key,
  table_name text not null,
  record_id text,
  operation text not null check (operation in ('INSERT','UPDATE','DELETE')),
  actor_id uuid references auth.users(id) on delete set null,
  changed_columns text[] not null default '{}',
  created_at timestamptz not null default now()
);
create index if not exists audit_logs_created_at_idx on public.audit_logs (created_at desc);
create index if not exists audit_logs_table_record_idx on public.audit_logs (table_name, record_id);
alter table public.audit_logs enable row level security;
grant select on public.audit_logs to authenticated;
drop policy if exists audit_logs_admin_read on public.audit_logs;
create policy audit_logs_admin_read on public.audit_logs
for select to authenticated
using ((select private.crm_role()) = 'admin');

create or replace function private.log_crm_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  old_row jsonb;
  new_row jsonb;
  changed text[];
  target_id text;
begin
  if tg_op = 'INSERT' then
    new_row := to_jsonb(new);
    target_id := new_row ->> 'id';
    select coalesce(array_agg(k order by k), '{}'::text[])
      into changed from jsonb_object_keys(new_row) as k;
  elsif tg_op = 'UPDATE' then
    old_row := to_jsonb(old);
    new_row := to_jsonb(new);
    target_id := new_row ->> 'id';
    select coalesce(array_agg(n.key order by n.key), '{}'::text[])
      into changed
      from jsonb_each(new_row) n
      left join jsonb_each(old_row) o on o.key = n.key
      where n.value is distinct from o.value;
  else
    old_row := to_jsonb(old);
    target_id := old_row ->> 'id';
    select coalesce(array_agg(k order by k), '{}'::text[])
      into changed from jsonb_object_keys(old_row) as k;
  end if;

  insert into public.audit_logs(table_name, record_id, operation, actor_id, changed_columns)
  values (tg_table_name, target_id, tg_op, (select auth.uid()), changed);

  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;
revoke all on function private.log_crm_change() from public, anon, authenticated;

do $$
declare
  t text;
begin
  foreach t in array array[
    'profiles','customers','inquiries','packages','hotels','bookings','visa_cases',
    'flight_requests','transport_requests','payments','tasks','tours','notifications',
    'crm_settings','website_content'
  ] loop
    execute format('drop trigger if exists audit_%I_changes on public.%I', t, t);
    execute format(
      'create trigger audit_%I_changes after insert or update or delete on public.%I for each row execute function private.log_crm_change()',
      t, t
    );
  end loop;
end;
$$;

create or replace function private.emit_crm_notification()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  label text;
  current_status text;
  previous_status text;
  event_title text;
  event_body text;
begin
  label := case tg_table_name
    when 'inquiries' then 'Inquiry'
    when 'bookings' then 'Booking'
    when 'payments' then 'Payment'
    when 'visa_cases' then 'Visa case'
    else 'CRM record'
  end;

  if tg_table_name = 'visa_cases' then
    current_status := coalesce(new.application_status, 'not_started');
    if tg_op = 'UPDATE' then previous_status := coalesce(old.application_status, 'not_started'); end if;
  else
    current_status := coalesce(new.status, 'new');
    if tg_op = 'UPDATE' then previous_status := coalesce(old.status, 'new'); end if;
  end if;

  if tg_op = 'INSERT' then
    event_title := 'New ' || label || ' created';
    event_body := label || ' record ' || coalesce(new.id::text, '') || ' was created. Status: ' || current_status || '.';
  elsif current_status is distinct from previous_status then
    event_title := label || ' status updated';
    event_body := label || ' record ' || coalesce(new.id::text, '') || ' changed from ' || previous_status || ' to ' || current_status || '.';
  else
    return new;
  end if;

  insert into public.notifications(title, body, category, is_read)
  values (event_title, event_body, tg_table_name, false);

  return new;
end;
$$;
revoke all on function private.emit_crm_notification() from public, anon, authenticated;

drop trigger if exists notify_inquiry_events on public.inquiries;
create trigger notify_inquiry_events after insert or update on public.inquiries
for each row execute function private.emit_crm_notification();

drop trigger if exists notify_booking_events on public.bookings;
create trigger notify_booking_events after insert or update on public.bookings
for each row execute function private.emit_crm_notification();

drop trigger if exists notify_payment_events on public.payments;
create trigger notify_payment_events after insert or update on public.payments
for each row execute function private.emit_crm_notification();

drop trigger if exists notify_visa_events on public.visa_cases;
create trigger notify_visa_events after insert or update on public.visa_cases
for each row execute function private.emit_crm_notification();
