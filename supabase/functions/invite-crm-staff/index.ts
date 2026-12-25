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
  if (!authorization.startsWith("Bearer ")) return json({ error: "Sign in as an administrator first." }, 401);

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

  const { data: callerProfile, error: profileError } = await adminClient
    .from("profiles")
    .select("id, role, active")
    .eq("id", caller.id)
    .maybeSingle();

  if (profileError) return json({ error: "Unable to verify administrator permissions." }, 500);
  if (!callerProfile || callerProfile.active !== true || callerProfile.role !== "admin") {
    return json({ error: "Only an active CRM Admin can invite staff." }, 403);
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return json({ error: "Invalid request body." }, 400);
  }

  const email = String(body.email || "").trim().toLowerCase();
  const fullName = String(body.full_name || "").trim();
  const requestedRole = String(body.role || "staff").trim().toLowerCase();

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: "Enter a valid work email address." }, 400);
  if (fullName.length < 2 || fullName.length > 100) return json({ error: "Enter a name between 2 and 100 characters." }, 400);
  if (!["staff", "accounts"].includes(requestedRole)) return json({ error: "New invitations can only be Staff or Accounts. Admin access is protected." }, 400);

  const { data: inviteData, error: inviteError } = await adminClient.auth.admin.inviteUserByEmail(email, {
    data: { full_name: fullName },
  });
  if (inviteError || !inviteData?.user) {
    return json({ error: inviteError?.message || "Supabase could not create the invitation." }, 400);
  }

  const { error: updateError } = await adminClient
    .from("profiles")
    .update({ full_name: fullName, role: requestedRole, active: true, status: "Active" })
    .eq("id", inviteData.user.id);

  if (updateError) {
    return json({
      error: "The invitation was created, but the CRM profile could not be updated. Contact the administrator before sending another invitation.",
      user_id: inviteData.user.id,
    }, 500);
  }

  return json({ success: true, user_id: inviteData.user.id, email, role: requestedRole });
});
