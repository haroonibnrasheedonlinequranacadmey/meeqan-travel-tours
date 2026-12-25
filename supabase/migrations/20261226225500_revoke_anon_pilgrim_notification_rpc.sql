revoke all on function public.mark_pilgrim_notification_read(uuid) from public;
revoke all on function public.mark_pilgrim_notification_read(uuid) from anon;
grant execute on function public.mark_pilgrim_notification_read(uuid) to authenticated;
