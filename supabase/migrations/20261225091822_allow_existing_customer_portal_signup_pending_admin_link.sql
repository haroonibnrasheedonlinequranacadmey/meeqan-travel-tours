-- Allow existing CRM customers to register for the portal without automatic email linking.
-- New customers are still created and linked automatically; existing customer matches remain pending Admin verification.
create or replace function public.handle_new_crm_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_customer_id uuid;
  v_full_name text;
  v_phone text;
  v_country text;
begin
  v_full_name := coalesce(
    nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''),
    split_part(coalesce(new.email, ''), '@', 1),
    'Meeqan Customer'
  );
  v_phone := nullif(btrim(new.raw_user_meta_data ->> 'phone'), '');
  v_country := nullif(btrim(new.raw_user_meta_data ->> 'country'), '');

  insert into public.profiles (id, full_name, email, role, active, status)
  values (new.id, v_full_name, new.email, 'staff', false, 'Inactive')
  on conflict (id) do nothing;

  if new.raw_user_meta_data ->> 'account_type' = 'customer' then
    if new.email is null then
      raise exception 'A verified email address is required for a customer portal account.';
    end if;

    select c.id into v_customer_id
    from public.customers c
    where lower(c.email) = lower(new.email)
    order by c.created_at asc
    limit 1;

    if v_customer_id is null then
      insert into public.customers (full_name, name, email, phone, whatsapp, country, status)
      values (v_full_name, v_full_name, new.email, v_phone, v_phone, v_country, 'Active')
      returning id into v_customer_id;

      insert into public.customer_accounts (user_id, customer_id)
      values (new.id, v_customer_id);
    end if;
    -- Existing CRM customers are deliberately left unlinked for Admin verification.
  end if;
  return new;
end;
$function$;
