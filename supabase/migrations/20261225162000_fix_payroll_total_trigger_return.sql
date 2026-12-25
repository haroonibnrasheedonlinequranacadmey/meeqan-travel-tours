create or replace function public.refresh_payroll_run_totals()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_run_id uuid;
begin
  if tg_op = 'DELETE' then
    v_run_id := old.payroll_run_id;
  else
    v_run_id := new.payroll_run_id;
  end if;
  update public.payroll_runs r
  set total_gross = coalesce((select sum(i.basic_salary+i.allowances+i.overtime+i.bonus) from public.payroll_items i where i.payroll_run_id=v_run_id),0),
      total_deductions = coalesce((select sum(i.deductions) from public.payroll_items i where i.payroll_run_id=v_run_id),0),
      total_net = coalesce((select sum(i.net_salary) from public.payroll_items i where i.payroll_run_id=v_run_id),0)
  where r.id=v_run_id;
  return null;
end;
$$;