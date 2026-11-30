// POST /functions/v1/zone-activate
//
// Public (verify_jwt = false): first-time zone activation.
// The zone representative enters their permanent Zone ID, an email and a
// password. This function creates the Supabase Auth identity, then atomically
// links it to the zone (claim_zone). If the claim fails the new auth user is
// removed, so a failed attempt never leaves an orphan account.
//
// Body: { zone_id_code, email, password, display_name? }

import { createClient } from "npm:@supabase/supabase-js@2";

const SITE_URL = Deno.env.get("SITE_URL")?.trim();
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

const MIN_PASSWORD = 8;

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS_HEADERS });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);

  const url = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !serviceKey) return json({ error: "Server misconfigured." }, 500);

  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return json({ error: "Invalid JSON body." }, 400);
  }

  const body = raw as {
    zone_id_code?: unknown;
    email?: unknown;
    password?: unknown;
    display_name?: unknown;
  };

  const zoneCode = typeof body.zone_id_code === "string" ? body.zone_id_code.trim().toUpperCase() : "";
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";
  const displayName = typeof body.display_name === "string" ? body.display_name.trim() : "";

  if (!zoneCode) return json({ error: "Zone ID is required." }, 400);
  if (email.length < 5 || !email.includes("@")) return json({ error: "A valid email is required." }, 400);
  if (password.length < MIN_PASSWORD) {
    return json({ error: `Password must be at least ${MIN_PASSWORD} characters.` }, 400);
  }

  const admin = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: zone } = await admin
    .from("zones")
    .select("id, is_activated")
    .eq("zone_id_code", zoneCode)
    .maybeSingle();

  if (!zone) return json({ error: "Invalid Zone ID" }, 404);
  if (zone.is_activated) {
    return json({ error: "This zone is already activated. Use individual staff sign-in." }, 409);
  }

  const { data: created, error: createError } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });

  if (createError || !created?.user) {
    console.error("[zone-activate] createUser failed:", createError?.message);
    return json({ error: "Could not create the sign-in account. The email may already be registered." }, 400);
  }

  const uid = created.user.id;
  const { data: claim, error: claimError } = await admin.rpc("claim_zone", {
    p_zone_id: zone.id,
    p_auth_user_id: uid,
    p_email: email,
    p_display_name: displayName || null,
  });

  const result = claim?.[0];
  if (claimError || !result?.success) {
    console.error("[zone-activate] claim failed:", claimError?.message, result?.error);
    await admin.auth.admin.deleteUser(uid);
    return json({ error: result?.error ?? "Activation failed. Please try again." }, 400);
  }

  return json({ ok: true, email, zoneId: result.zone_id }, 201);
});