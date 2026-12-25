create or replace function public.post_journal_entry(p_entry_id uuid)
returns void
language plpgsql
security invoker
set search_path=''
as $$
declare v_role text; v_debit numeric(14,2); v_credit numeric(14,2); v_status text;
begin
 v_role:=private.crm_role();
 if v_role not in ('admin','accounts') then raise exception 'Not authorized'; end if;
 select status into v_status from public.journal_entries where id=p_entry_id for update;
 if not found then raise exception 'Journal entry not found'; end if;
 if v_status<>'draft' then raise exception 'Only draft journal entries can be posted'; end if;
 select coalesce(sum(debit),0),coalesce(sum(credit),0) into v_debit,v_credit from public.journal_lines where journal_entry_id=p_entry_id;
 if v_debit<=0 or v_debit<>v_credit then raise exception 'Journal entry must balance: debit % and credit %',v_debit,v_credit; end if;
 if (select count(*) from public.journal_lines where journal_entry_id=p_entry_id)<2 then raise exception 'At least two journal lines are required'; end if;
 update public.journal_entries set status='posted',posted_by=auth.uid(),posted_at=now() where id=p_entry_id;
end;
$$;
revoke all on function public.post_journal_entry(uuid) from public;
revoke all on function public.post_journal_entry(uuid) from anon;
grant execute on function public.post_journal_entry(uuid) to authenticated;
create or replace function public.guard_posted_journal_entry()
returns trigger language plpgsql set search_path='' as $$
begin
 if tg_op='DELETE' then
  if old.status<>'draft' then raise exception 'Posted or reversed journal entries cannot be deleted'; end if;
  return old;
 end if;
 if old.status<>'draft' then raise exception 'Posted or reversed journal entries are immutable'; end if;
 return new;
end; $$;
drop trigger if exists journal_entry_immutable on public.journal_entries;
create trigger journal_entry_immutable before update or delete on public.journal_entries for each row execute function public.guard_posted_journal_entry();
create or replace function public.guard_journal_line_draft_only()
returns trigger language plpgsql set search_path='' as $$
declare v_id uuid; v_status text;
begin
 if tg_op='DELETE' then v_id:=old.journal_entry_id;
 else v_id:=new.journal_entry_id;
 end if;
 select status into v_status from public.journal_entries where id=v_id;
 if v_status is distinct from 'draft' then raise exception 'Journal lines can only be changed while the journal is draft'; end if;
 if tg_op='DELETE' then return old; end if;
 return new;
end; $$;
drop trigger if exists journal_lines_draft_only on public.journal_lines;
create trigger journal_lines_draft_only before insert or update or delete on public.journal_lines for each row execute function public.guard_journal_line_draft_only();