# Meeqan Public Website CMS Integration

## Current status
- The authenticated CRM editor already stores page key, title, content, status, and update metadata in the existing `website_content` table.
- The public website reader in `assets/js/public-cms.js` only reads rows whose status is Published.
- The migration in `supabase/migrations/20261225190000_public_cms_published_read_policy.sql` grants anonymous SELECT through RLS only for Published rows. It is prepared, not applied.
- No public visitor can write CMS records.

## Connect a public page
1. Include the Supabase JS v2 CDN before `assets/js/public-cms.js`.
2. Set the page body attribute, for example `data-cms-page="home"`.
3. Add `data-cms-key="Hero Heading"` to the element whose text should be managed.
4. In CRM Website Content, create a record with Page / section = `home`, Title = the exact key (e.g. `Hero Heading`), Content = desired text, and Status = Published.

The reader deliberately uses textContent, not innerHTML, so published content cannot inject scripts or arbitrary markup. Rich media, galleries, hotel/package structured records, SEO metadata, forms and public write workflows require their own reviewed data model and UI integration. They are not represented as completed by this foundation.

## Safety
Apply the migration only after creating an approved development database branch or obtaining explicit approval for a production migration. Do not disable RLS.
