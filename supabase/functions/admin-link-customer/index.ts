import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, x-client-info, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);

  const authorization = req.headers.get("Authorization") || "";
  if (!authorization.startsWith("Bearer ")) {
    return json({ error: "Sign in as a CRM administrator first." }, 401);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const publishableKey = Deno.env.get("SUPABASE_ANON_KEY") || Deno.env.get("SUPABASE_PUBLISHABLE_KEY");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || Deno.env.get("SUPABASE_SECRET_KEY");
  if (!supabaseUrl || !publishableKey || !serviceKey) {
    return json({ error: "Supabase Edge Function environment is missing required keys." }, 500);
  }

  const userClient = createClient(supabaseUrl, publishableKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: authorization } },
  });
  const adminClient = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: authData, error: authError } = await userClient.auth.getUser();
  const caller = authData?.user;
  if (authError || !caller) return json({ error: "Your session is invalid or expired. Please sign in again." }, 401);

  const { data: profile, error: profileError } = await adminClient
    .from("profiles").select("id, role, active").eq("id", caller.id).maybeSingle();
  if (profileError) return json({ error: "Unable to verify administrator permissions." }, 500);
  if (!profile || profile.active !== true || profile.role !== "admin") {
    return json({ error: "Only an active CRM Admin can link a customer account." }, 403);
  }

  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return json({ error: "Invalid request body." }, 400); }

  const userId = String(body.user_id || "").trim();
  const customerId = String(body.customer_id || "").trim();
  const bookingId = String(body.booking_id || "").trim();
  const expiry = body.expires_at ? new Date(String(body.expires_at)) : null;
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  if (!uuid.test(userId) || !uuid.test(customerId) || (bookingId && !uuid.test(bookingId))) {
    return json({ error: "A valid portal user ID and CRM customer ID are required." }, 400);
  }

  if (!expiry || !Number.isFinite(expiry.getTime()) || expiry.getTime() <= Date.now()) return json({ error: "Choose a future portal expiry date. Pilgrim access must be temporary." }, 400);

  const { data: authUser, error: userError } = await adminClient.auth.admin.getUserById(userId);
  if (userError || !authUser?.user || authUser.user.deleted_at) {
    return json({ error: "The customer portal account does not exist or is deleted." }, 404);
  }

  const { data: customer, error: customerError } = await adminClient
    .from("customers").select("id, full_name, email").eq("id", customerId).maybeSingle();
  if (customerError) return json({ error: "Unable to verify the CRM customer record." }, 500);
  if (!customer) return json({ error: "The selected CRM customer record was not found." }, 404);

  if (bookingId) {
    const { data: booking, error: bookingError } = await adminClient.from("bookings").select("id,customer_id").eq("id", bookingId).maybeSingle();
    if (bookingError) return json({ error: "Unable to verify the selected booking." }, 500);
    if (!booking || booking.customer_id !== customerId) return json({ error: "The selected booking does not belong to this customer." }, 400);
  }

  const { data: existingUserLink, error: userLinkError } = await adminClient
    .from("customer_accounts").select("user_id, customer_id").eq("user_id", userId).maybeSingle();
  if (userLinkError) return json({ error: "Unable to check existing customer account links." }, 500);
  if (existingUserLink) {
    if (existingUserLink.customer_id === customerId) {
      return json({ success: true, already_linked: true, user_id: userId, customer_id: customerId });
    }
    return json({ error: "This portal account is already linked to another CRM customer. An Admin must resolve the existing link first." }, 409);
  }

  const { data: existingCustomerLink, error: customerLinkError } = await adminClient
    .from("customer_accounts").select("user_id, customer_id").eq("customer_id", customerId).maybeSingle();
  if (customerLinkError) return json({ error: "Unable to check whether this customer is already linked." }, 500);
  if (existingCustomerLink) {
    return json({ error: "This CRM customer is already linked to a different portal account. No changes were made." }, 409);
  }

  const { error: insertError } = await adminClient.from("customer_accounts").insert({
    user_id: userId,
    customer_id: customerId,
    booking_id: bookingId || null,
    expires_at: expiry.toISOString(),
    status: "active",
  });
  if (insertError) {
    if (insertError.code === "23505") {
      return json({ error: "A customer account link was created at the same time. Refresh the records and check the existing link." }, 409);
    }
    return json({ error: "The customer account could not be linked. No account access was granted." }, 500);
  }

  return json({
    success: true,
    already_linked: false,
    user_id: userId,
    customer_id: customerId,
    customer_name: customer.full_name,
  });
});
