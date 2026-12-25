-- Meeqan public website CMS: allow anonymous visitors to read published content only.
-- Prepared on the feature branch; do not apply to production without an approved deployment window.
begin;
drop policy if exists "public_read_published_website_content" on public.website_content;
create policy "public_read_published_website_content"
on public.website_content
for select
to anon, authenticated
using (lower(coalesce(status, 'draft')) = 'published');
grant select on public.website_content to anon, authenticated;
commit;
