drop function if exists public.mark_pilgrim_notification_read(uuid);
revoke update on table public.pilgrim_notifications from anon, authenticated;
grant update(read_at) on table public.pilgrim_notifications to authenticated;
drop policy if exists pilgrim_notifications_customer_mark_read on public.pilgrim_notifications;
create policy pilgrim_notifications_customer_mark_read on public.pilgrim_notifications for update to authenticated
using (
 user_id=(select auth.uid()) and exists(select 1 from public.customer_accounts ca where ca.user_id=(select auth.uid())
 and ca.customer_id=pilgrim_notifications.customer_id and ca.booking_id=pilgrim_notifications.booking_id
 and ca.status='active' and (ca.expires_at is null or ca.expires_at>now()))
)
with check (
 user_id=(select auth.uid()) and read_at is not null and exists(select 1 from public.customer_accounts ca where ca.user_id=(select auth.uid())
 and ca.customer_id=pilgrim_notifications.customer_id and ca.booking_id=pilgrim_notifications.booking_id
 and ca.status='active' and (ca.expires_at is null or ca.expires_at>now()))
);
