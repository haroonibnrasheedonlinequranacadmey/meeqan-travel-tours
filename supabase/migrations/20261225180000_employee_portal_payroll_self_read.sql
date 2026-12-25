create policy "payroll_runs_employee_self_read"
on public.payroll_runs
for select
to authenticated
using (
  exists (
    select 1
    from public.payroll_items pi
    join public.hr_employees e on e.id = pi.employee_id
    where pi.payroll_run_id = payroll_runs.id
      and e.auth_user_id = (select auth.uid())
  )
);
