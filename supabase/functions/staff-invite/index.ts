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

async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

async function createInvitationDirect(
  admin: ReturnType<typeof createClient>,
  zoneId: string,
  email: string,
  displayName: string,
  expiresAt: string,
  actorId: string,
): Promise<string> {
  const { data: zone, error: zoneError } = await admin
    .from("zones")
    .select("id")
    .eq("id", zoneId)
    .eq("is_active", true)
    .eq("is_activated", true)
    .maybeSingle();
  if (zoneError) throw zoneError;
  if (!zone) throw new Error("Zone does not exist, is inactive, or is not activated yet");

  const { error: invalidateError } = await admin
    .from("zone_activation_codes")
    .update({ used_at: new Date().toISOString() })
    .eq("zone_id", zoneId)
    .eq("kind", "staff_invitation")
    .eq("email", email.toLowerCase())
    .is("used_at", null);
  if (invalidateError) throw invalidateError;

  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  const code = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  const codeHash = await sha256Hex(code);

  const { error: insertError } = await admin.from("zone_activation_codes").insert({
    zone_id: zoneId,
    email: email.toLowerCase(),
    display_name: displayName || null,
    kind: "staff_invitation",
    code_hash: codeHash,
    expires_at: expiresAt,
  });
  if (insertError) throw insertError;

  const { error: auditError } = await admin.from("audit_logs").insert({
    actor_id: actorId,
    action: "staff.invited",
    entity_type: "zone",
    entity_id: zoneId,
    metadata: { email: email.toLowerCase() },
  });
  if (auditError) throw auditError;

  return code;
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

  let code = data;
  let rpcError = error;

  if (rpcError && /gen_random_bytes/.test(rpcError.message)) {
    try {
      code = await createInvitationDirect(
        admin,
        zoneId,
        email,
        displayName,
        expiresAt,
        userData.user.id,
      );
      rpcError = null;
    } catch (directError) {
      rpcError = directError as Error;
    }
  }

  if (rpcError || !code) {
    console.error("[staff-invite] rpc failed:", rpcError?.message);
    return json({ error: rpcError?.message ?? "Could not create the invitation." }, 400);
  }

  return json({ ok: true, code, email, expiresAt }, 201);
});