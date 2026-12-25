do $$ begin
 if not exists(select 1 from pg_constraint where conname='voucher_accommodation_segment_order_range') then alter table public.voucher_accommodation_segments add constraint voucher_accommodation_segment_order_range check(segment_order between 1 and 6); end if;
 if not exists(select 1 from pg_constraint where conname='voucher_accommodation_segment_order_unique') then alter table public.voucher_accommodation_segments add constraint voucher_accommodation_segment_order_unique unique(voucher_id,segment_order); end if;
 if not exists(select 1 from pg_constraint where conname='voucher_transport_segment_order_range') then alter table public.voucher_transport_segments add constraint voucher_transport_segment_order_range check(segment_order between 1 and 4); end if;
 if not exists(select 1 from pg_constraint where conname='voucher_transport_segment_order_unique') then alter table public.voucher_transport_segments add constraint voucher_transport_segment_order_unique unique(voucher_id,segment_order); end if;
end $$;
create or replace function public.guard_ticket_group_capacity_update()
returns trigger language plpgsql security invoker set search_path=public as $$
declare assigned integer;
begin
 if new.seat_capacity<old.seat_capacity then
  select count(*)::integer into assigned from public.ticket_group_members where group_id=old.id and status<>'cancelled';
  if new.seat_capacity<assigned then raise exception 'Capacity cannot be lower than the % passengers already assigned',assigned; end if;
 end if;
 return new;
end $$;
drop trigger if exists ticket_group_capacity_update_guard on public.ticket_groups;
create trigger ticket_group_capacity_update_guard before update of seat_capacity on public.ticket_groups for each row execute function public.guard_ticket_group_capacity_update();