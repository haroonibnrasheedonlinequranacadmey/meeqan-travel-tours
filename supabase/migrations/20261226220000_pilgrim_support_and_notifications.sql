create table if not exists public.pilgrim_support_requests (
 id uuid primary key default gen_random_uuid(),
 customer_id uuid not null references public.customers(id) on delete restrict,
 user_id uuid not null references auth.users(id) on delete cascade,
 booking_id uuid not null references public.bookings(id) on delete restrict,
 category text not null default 'general' check(category in ('general','booking','visa','flight','hotel','transport','payment','documents')),
 subject text not null check(length(trim(subject)) between 3 and 160),
 message text not null check(length(trim(message)) between 5 and 3000),
 status text not null default 'open' check(status in ('open','in_progress','resolved','closed')),
 admin_reply text,
 assigned_to uuid references auth.users(id),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 resolved_at timestamptz
);
create index if not exists pilgrim_support_requests_user_idx on public.pilgrim_support_requests(user_id,created_at desc);
alter table public.pilgrim_support_requests enable row level security;
drop policy if exists pilgrim_support_customer_read on public.pilgrim_support_requests;
create policy pilgrim_support_customer_read on public.pilgrim_support_requests for select to authenticated using (
 user_id=(select auth.uid()) and exists(select 1 from public.customer_accounts ca where ca.user_id=(select auth.uid())
 and ca.customer_id=pilgrim_support_requests.customer_id and ca.status='active' and (ca.expires_at is null or ca.expires_at>now())
 and ca.booking_id=pilgrim_support_requests.booking_id)
);
drop policy if exists pilgrim_support_customer_insert on public.pilgrim_support_requests;
create policy pilgrim_support_customer_insert on public.pilgrim_support_requests for insert to authenticated with check (
 user_id=(select auth.uid()) and status='open' and exists(select 1 from public.customer_accounts ca where ca.user_id=(select auth.uid())
 and ca.customer_id=pilgrim_support_requests.customer_id and ca.status='active' and (ca.expires_at is null or ca.expires_at>now())
 and ca.booking_id=pilgrim_support_requests.booking_id)
);
drop policy if exists pilgrim_support_staff_manage on public.pilgrim_support_requests;
create policy pilgrim_support_staff_manage on public.pilgrim_support_requests for all to authenticated
using ((select private.crm_role()) in ('admin','staff'))
with check ((select private.crm_role()) in ('admin','staff'));

create table if not exists public.pilgrim_notifications (
 id uuid primary key default gen_random_uuid(),
 customer_id uuid not null references public.customers(id) on delete restrict,
 user_id uuid not null references auth.users(id) on delete cascade,
 booking_id uuid not null references public.bookings(id) on delete restrict,
 category text not null default 'general' check(category in ('general','voucher','document','payment','support','travel')),
 title text not null check(length(trim(title)) between 2 and 160),
 body text not null check(length(trim(body)) between 2 and 1000),
 read_at timestamptz,
 created_by uuid references auth.users(id),
 created_at timestamptz not null default now()
);
create index if not exists pilgrim_notifications_user_created_idx on public.pilgrim_notifications(user_id,created_at desc);
alter table public.pilgrim_notifications enable row level security;
drop policy if exists pilgrim_notifications_customer_read on public.pilgrim_notifications;
create policy pilgrim_notifications_customer_read on public.pilgrim_notifications for select to authenticated using (
 user_id=(select auth.uid()) and exists(select 1 from public.customer_accounts ca where ca.user_id=(select auth.uid())
 and ca.customer_id=pilgrim_notifications.customer_id and ca.status='active' and (ca.expires_at is null or ca.expires_at>now())
 and ca.booking_id=pilgrim_notifications.booking_id)
);
drop policy if exists pilgrim_notifications_staff_read on public.pilgrim_notifications;
create policy pilgrim_notifications_staff_read on public.pilgrim_notifications for select to authenticated using ((select private.crm_role()) in ('admin','staff'));

create or replace function public.mark_pilgrim_notification_read(p_notification_id uuid)
returns boolean language plpgsql security definer set search_path='' as $$
declare v_updated integer;
begin
 update public.pilgrim_notifications n set read_at=now()
 where n.id=p_notification_id and n.user_id=(select auth.uid())
 and exists(select 1 from public.customer_accounts ca where ca.user_id=(select auth.uid())
  and ca.customer_id=n.customer_id and ca.booking_id=n.booking_id and ca.status='active'
  and (ca.expires_at is null or ca.expires_at>now()));
 get diagnostics v_updated=row_count;
 return v_updated=1;
end;
$$;
revoke all on function public.mark_pilgrim_notification_read(uuid) from public;
grant execute on function public.mark_pilgrim_notification_read(uuid) to authenticated;

create or replace function private.notify_pilgrim_document_published()
returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.is_published=true and (tg_op='INSERT' or old.is_published is distinct from true) then
  insert into public.pilgrim_notifications(customer_id,user_id,booking_id,category,title,body)
  values(new.customer_id,new.user_id,new.booking_id,'document','A new travel document is ready',new.title||' is now available in your Meeqan portal.');
 end if;
 return new;
end;
$$;
drop trigger if exists pilgrim_document_published_notification on public.pilgrim_travel_documents;
create trigger pilgrim_document_published_notification after insert or update of is_published on public.pilgrim_travel_documents
for each row execute function private.notify_pilgrim_document_published();

create or replace function private.notify_pilgrim_payment_review()
returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.status is distinct from old.status then
  insert into public.pilgrim_notifications(customer_id,user_id,booking_id,category,title,body)
  values(new.customer_id,new.user_id,new.booking_id,'payment','Your payment proof was reviewed','Meeqan reviewed your payment proof. Status: '||new.status||coalesce('. Note: '||nullif(new.admin_note,''),''));
 end if;
 return new;
end;
$$;
drop trigger if exists pilgrim_payment_review_notification on public.pilgrim_payment_submissions;
create trigger pilgrim_payment_review_notification after update of status on public.pilgrim_payment_submissions
for each row execute function private.notify_pilgrim_payment_review();

create or replace function private.notify_pilgrim_support_reply()
returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.admin_reply is distinct from old.admin_reply or new.status is distinct from old.status then
  insert into public.pilgrim_notifications(customer_id,user_id,booking_id,category,title,body)
  values(new.customer_id,new.user_id,new.booking_id,'support','Meeqan support updated your request',
   coalesce(nullif(new.admin_reply,''),'Your request status is now '||new.status||'.'));
 end if;
 return new;
end;
$$;
drop trigger if exists pilgrim_support_reply_notification on public.pilgrim_support_requests;
create trigger pilgrim_support_reply_notification after update of admin_reply,status on public.pilgrim_support_requests
for each row execute function private.notify_pilgrim_support_reply();

create or replace function private.notify_pilgrim_voucher_final()
returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.status in ('Final','Confirmed') and (tg_op='INSERT' or old.status is distinct from new.status) then
  insert into public.pilgrim_notifications(customer_id,user_id,booking_id,category,title,body)
  values(new.customer_id,(select ca.user_id from public.customer_accounts ca where ca.customer_id=new.customer_id and ca.booking_id=new.booking_id limit 1),
   new.booking_id,'voucher','Your official voucher is ready','Voucher '||coalesce(new.voucher_number,'')||' is available in your Meeqan portal.')
  on conflict do nothing;
 end if;
 return new;
end;
$$;
drop trigger if exists pilgrim_voucher_final_notification on public.vouchers;
create trigger pilgrim_voucher_final_notification after insert or update of status on public.vouchers
for each row when (new.customer_id is not null and new.booking_id is not null)
execute function private.notify_pilgrim_voucher_final();
