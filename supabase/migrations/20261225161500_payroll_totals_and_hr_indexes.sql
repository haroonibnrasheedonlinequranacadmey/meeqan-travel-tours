create index if not exists hr_employees_created_by_idx on public.hr_employees(created_by);
create index if not exists payroll_runs_created_by_idx on public.payroll_runs(created_by);
create index if not exists payroll_runs_approved_by_idx on public.payroll_runs(approved_by);

create or replace function public.refresh_payroll_run_totals()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_run_id uuid;
begin
  v_run_id := coalesce(new.payroll_run_id, old.payroll_run_id);
  update public.payroll_runs r
  set total_gross = coalesce((select sum(i.basic_salary+i.allowances+i.overtime+i.bonus) from public.payroll_items i where i.payroll_run_id=v_run_id),0),
      total_deductions = coalesce((select sum(i.deductions) from public.payroll_items i where i.payroll_run_id=v_run_id),0),
      total_net = coalesce((select sum(i.net_salary) from public.payroll_items i where i.payroll_run_id=v_run_id),0)
  where r.id=v_run_id;
  return coalesce(new,old);
end;
$$;
drop trigger if exists payroll_items_refresh_run_totals on public.payroll_items;
create trigger payroll_items_refresh_run_totals
after insert or update or delete on public.payroll_items
for each row execute function public.refresh_payroll_run_totals();