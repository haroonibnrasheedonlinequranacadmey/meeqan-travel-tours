-- Allow anonymous visitors to submit only new website enquiries.
-- Public users receive INSERT only; no SELECT/UPDATE/DELETE access is granted.
grant insert on table public.inquiries to anon;

drop policy if exists public_website_submit_inquiries on public.inquiries;
create policy public_website_submit_inquiries
on public.inquiries
for insert
to anon
with check (
  status = 'new'
  and assigned_to is null
  and created_by is null
);
