# Meeqan Public Website CMS Integration

## Connected public pages
The authenticated CRM editor stores page key, title, content, status, and update metadata in the existing `website_content` table. The public website reader is connected on these pages:

- `home` — index.html
- `about-us`, `contact-us`, `careers`, `our-companies`, `services`
- `hotel-directory`, `hotel-details`, `makkah-hotels`, `madinah-hotels`
- `umrah-packages`, `umrah-visa`, `ticketing`, `voucher-verify`

Each connected page exposes the hero description as the CMS key `Hero Description`. The reader updates only text content, so it does not interpret published content as HTML.

## Publish content
1. Open CRM → Website Content.
2. Add a record.
3. Set Page / section to the exact page key above (for the homepage use `home`).
4. Set Title to `Hero Description`.
5. Enter the replacement text and set Status to `Published`.
6. Save. The public page reads the latest Published value for that page and key.

To prepare content without displaying it, keep Status as Draft. Archived content is not displayed.

## Security
The public reader is read-only. The database policy allows anonymous SELECT only where status is Published. Writes remain protected by the existing authenticated CRM policy and RLS. The reader uses `textContent`, not `innerHTML`, to prevent published text from injecting scripts or arbitrary markup.

## Scope limitations
This integration currently publishes the hero description only. Rich media, galleries, hotel/package structured records, SEO metadata, public forms and visitor write workflows require separate reviewed data models and UI integration. It does not create or imply live hotel inventory or live booking availability.
