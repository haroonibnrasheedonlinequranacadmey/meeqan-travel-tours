import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, x-client-info, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);
  const authorization = req.headers.get("Authorization") || "";
  if (!authorization.startsWith("Bearer ")) return json({ error: "Sign in as a CRM Admin first." }, 401);

  const url = Deno.env.get("SUPABASE_URL");
  const publicKey = Deno.env.get("SUPABASE_ANON_KEY") || Deno.env.get("SUPABASE_PUBLISHABLE_KEY");
  const secretKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || Deno.env.get("SUPABASE_SECRET_KEY");
  if (!url || !publicKey || !secretKey) return json({ error: "Supabase function environment is not configured." }, 500);

  const callerClient = createClient(url, publicKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: authorization } },
  });
  const admin = createClient(url, secretKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: authData, error: authError } = await callerClient.auth.getUser();
  if (authError || !authData.user) return json({ error: "Your session is invalid or expired." }, 401);

  const { data: profile, error: profileError } = await admin.from("profiles")
    .select("role,active").eq("id", authData.user.id).maybeSingle();
  if (profileError) return json({ error: "Unable to verify Admin access." }, 500);
  if (!profile || profile.role !== "admin" || profile.active !== true) return json({ error: "Only an active CRM Admin can view portal account links." }, 403);

  const users: any[] = [];
  for (let page = 1; page <= 10; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) return json({ error: "Unable to load customer portal accounts." }, 500);
    users.push(...(data.users || []));
    if (!data.users || data.users.length < 1000) break;
  }

  const expiryNow = new Date().toISOString();
  const { error: expiryError } = await admin.from("customer_accounts").update({ status: "expired", updated_at: expiryNow }).in("status", ["active", "invited"]).not("expires_at", "is", null).lte("expires_at", expiryNow);
  if (expiryError) return json({ error: "Unable to update expired pilgrim access." }, 500);

  const { data: links, error: linksError } = await admin.from("customer_accounts")
    .select("user_id,customer_id,created_at,status,expires_at,booking_id");
  if (linksError) return json({ error: "Unable to load customer account links." }, 500);
  const { data: bookings, error: bookingsError } = await admin.from("bookings")
    .select("id,customer_id,booking_number,travel_date,return_date,status").order("created_at", { ascending: false });
  if (bookingsError) return json({ error: "Unable to load customer bookings." }, 500);

  const { data: customers, error: customersError } = await admin.from("customers")
    .select("id,full_name,email,phone,country").order("created_at", { ascending: false });
  if (customersError) return json({ error: "Unable to load CRM customers." }, 500);

  const portalUsers = users.filter(u => u.user_metadata?.account_type === "customer");
  const linkedUserIds = new Set((links || []).map(x => x.user_id));
  const linkedCustomerIds = new Set((links || []).map(x => x.customer_id));
  const pending = portalUsers.filter(u => !linkedUserIds.has(u.id)).map(u => ({
    user_id: u.id, email: u.email || "", full_name: u.user_metadata?.full_name || "",
    email_confirmed: !!u.email_confirmed_at, created_at: u.created_at,
  }));
  const customerById = new Map((customers || []).map(c => [c.id, c]));
  const userById = new Map(users.map(u => [u.id, u]));
  const linked = (links || []).map(link => ({
    user_id: link.user_id, customer_id: link.customer_id, created_at: link.created_at, status: link.status, expires_at: link.expires_at, booking_id: link.booking_id,
    booking: (bookings || []).find(b => b.id === link.booking_id) || null,
    email: userById.get(link.user_id)?.email || "",
    customer_name: customerById.get(link.customer_id)?.full_name || "",
    customer_email: customerById.get(link.customer_id)?.email || "",
  }));
  const unlinkedCustomers = (customers || []).filter(c => !linkedCustomerIds.has(c.id));

  return json({
    success: true,
    pending_portal_users: pending,
    unlinked_customers: unlinkedCustomers,
    customer_bookings: bookings || [],
    linked_accounts: linked,
  });
});
