// POST /functions/v1/zone-lookup
//
// Public (verify_jwt = false). Given a permanent Zone ID (e.g. ITY-Z001) it
// reports whether the zone exists and whether it has been activated. It never
// reveals the zone's private admin email: knowing a Zone ID alone must not be
// enough to activate a zone.
//
// Body: { "zone_id_code": "ITY-Z001" }

import { createClient } from "npm:@supabase/supabase-js@2";

const SITE_URL = Deno.env.get("SITE_URL")?.trim();
const CORS_ORIGINS = [
  SITE_URL?.replace(/\/+$/, ""),
  "http://localhost:5173",
  "http://127.0.0.1:5173",
].filter((origin): origin is string => Boolean(origin));

function corsHeaders(origin: string | null): Record<string, string> {
  const allowedOrigin = origin && CORS_ORIGINS.includes(origin) ? origin : undefined;
  return {
    ...(allowedOrigin ? { "Access-Control-Allow-Origin": allowedOrigin } : {}),
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
}

function json(body: unknown, status = 200, origin: string | null = null): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders(origin), "Content-Type": "application/json" },
  });
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin");
  const respond = (body: unknown, status = 200) => json(body, status, origin);

  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders(origin) });
  if (req.method !== "POST") return respond({ error: "Method not allowed." }, 405);

  const url = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !serviceKey) return respond({ error: "Server misconfigured." }, 500);

  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return respond({ error: "Invalid JSON body." }, 400);
  }

  const code = (raw as { zone_id_code?: unknown })?.zone_id_code;
  if (typeof code !== "string" || code.trim().length === 0) {
    return respond({ error: "Zone ID is required." }, 400);
  }

  const admin = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: zone, error } = await admin
    .from("zones")
    .select("id, name, zone_id_code, is_activated, activated_at")
    .eq("zone_id_code", code.trim().toUpperCase())
    .maybeSingle();

  if (error) {
    console.error("[zone-lookup] query failed:", error.message);
    return respond({ error: "Lookup failed." }, 500);
  }
  if (!zone) return respond({ exists: false });

  let hasPendingActivation = false;
  if (!zone.is_activated) {
    const { data: pending } = await admin
      .from("zone_activation_codes")
      .select("id")
      .eq("zone_id", zone.id)
      .eq("kind", "zone_activation")
      .is("used_at", null)
      .gt("expires_at", new Date().toISOString())
      .maybeSingle();
    hasPendingActivation = Boolean(pending);
  }

  return respond({
    exists: true,
    zoneId: zone.id,
    zoneName: zone.name,
    zoneIdCode: zone.zone_id_code,
    activated: zone.is_activated,
    activatedAt: zone.activated_at,
    hasPendingActivation,
  });
});