-- Customers submit a fresh correction instead of editing a reviewed row.
-- This prevents a customer from altering Admin review metadata or decision fields.
drop policy if exists pilgrim_submissions_customer_update on public.pilgrim_submissions;
