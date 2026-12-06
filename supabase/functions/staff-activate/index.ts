// POST /functions/v1/staff-activate
//
// Public (verify_jwt = false): an invited individual staff member sets their
// password. Creates the Supabase Auth identity for the invited email, then
// atomically links it to the zone (claim_staff_invitation). The auth user is
// removed if the claim fails.
//
// Body: { code, password, display_name? }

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

  const body = raw as { code?: unknown; password?: unknown; display_name?: unknown };
  const code = typeof body.code === "string" ? body.code.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";
  const displayName = typeof body.display_name === "string" ? body.display_name.trim() : "";

  if (!code) return json({ error: "Invitation code is required." }, 400);
  if (password.length < MIN_PASSWORD) {
    return json({ error: `Password must be at least ${MIN_PASSWORD} characters.` }, 400);
  }

  const admin = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const codeHash = await sha256Hex(code);
  const { data: codeRow } = await admin
    .from("zone_activation_codes")
    .select("id, email, expires_at, used_at")
    .eq("kind", "staff_invitation")
    .eq("code_hash", codeHash)
    .maybeSingle();

  if (!codeRow || codeRow.used_at || new Date(codeRow.expires_at).getTime() <= Date.now()) {
    return json({ error: "Invalid or expired invitation." }, 400);
  }

  const email = codeRow.email;
  const { data: created, error: createError } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });

  if (createError || !created?.user) {
    console.error("[staff-activate] createUser failed:", createError?.message);
    return json({ error: "Could not create the sign-in account. The email may already be registered." }, 400);
  }

  const uid = created.user.id;
  const { data: claim, error: claimError } = await admin.rpc("claim_staff_invitation", {
    p_code: code,
    p_auth_user_id: uid,
    p_display_name: displayName || null,
  });

  const result = claim?.[0];
  if (claimError || !result?.success) {
    console.error("[staff-activate] claim failed:", claimError?.message, result?.error);
    await admin.auth.admin.deleteUser(uid);
    return json({ error: result?.error ?? "Activation failed. Please try again." }, 400);
  }

  return json({ ok: true, email, zoneId: result.zone_id }, 201);
});

async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}