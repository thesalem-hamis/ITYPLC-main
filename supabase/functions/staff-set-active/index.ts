// POST /functions/v1/staff-set-active
//
// HQ only (verify_jwt = true). Activates or deactivates one individual staff
// member. Deactivating one account never affects the zone or other staff.
//
// Body: { user_id, is_active }

import { createClient } from "npm:@supabase/supabase-js@2";

const SITE_URL = Deno.env.get("SITE_URL")?.trim().replace(/\/+$/, "");
const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": SITE_URL && SITE_URL.length > 0 ? SITE_URL : "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
};

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS_HEADERS });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);

  const url = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !serviceKey) return json({ error: "Server misconfigured." }, 500);

  const token = req.headers.get("Authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  if (!token) return json({ error: "Unauthorized." }, 401);

  const admin = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: userData, error: userError } = await admin.auth.getUser(token);
  if (userError || !userData?.user) return json({ error: "Unauthorized." }, 401);

  const { data: profile } = await admin
    .from("user_profiles")
    .select("role")
    .eq("id", userData.user.id)
    .maybeSingle();
  if (profile?.role !== "hq_admin") return json({ error: "Forbidden." }, 403);

  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return json({ error: "Invalid JSON body." }, 400);
  }

  const body = raw as { user_id?: unknown; is_active?: unknown };
  const userId = typeof body.user_id === "string" ? body.user_id : "";
  const isActive = body.is_active === true;

  if (!userId) return json({ error: "user_id is required." }, 400);

  const { error } = await admin.rpc("set_staff_active", {
    p_user_id: userId,
    p_is_active: isActive,
    p_actor_id: userData.user.id,
  });

  if (error) {
    console.error("[staff-set-active] rpc failed:", error.message);
    return json({ error: error.message ?? "Could not update the staff member." }, 400);
  }

  return json({ ok: true });
});