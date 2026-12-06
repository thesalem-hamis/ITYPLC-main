// POST /functions/v1/staff-invite
//
// HQ only (verify_jwt = true). Creates a single-use, expiring invitation for an
// individual staff member of an already-activated zone. The raw code is returned
// once; only its hash is stored.
//
// Body: { zone_id, email, display_name, expires_in_hours? }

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

  const body = raw as {
    zone_id?: unknown;
    email?: unknown;
    display_name?: unknown;
    expires_in_hours?: unknown;
  };

  const zoneId = typeof body.zone_id === "string" ? body.zone_id : "";
  const email = typeof body.email === "string" ? body.email.trim() : "";
  const displayName = typeof body.display_name === "string" ? body.display_name.trim() : "";
  const hours = typeof body.expires_in_hours === "number" && body.expires_in_hours > 0
    ? Math.min(body.expires_in_hours, 720)
    : 168;

  if (!zoneId || !email) return json({ error: "Zone and email are required." }, 400);

  const expiresAt = new Date(Date.now() + hours * 60 * 60 * 1000).toISOString();

  const { data, error } = await admin.rpc("invite_zone_staff", {
    p_zone_id: zoneId,
    p_email: email,
    p_display_name: displayName,
    p_expires_at: expiresAt,
    p_actor_id: userData.user.id,
  });

  if (error || !data) {
    console.error("[staff-invite] rpc failed:", error?.message);
    return json({ error: error?.message ?? "Could not create the invitation." }, 400);
  }

  return json({ ok: true, code: data, email, expiresAt }, 201);
});