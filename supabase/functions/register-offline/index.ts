// Registration for delegates without KingsChat / KingsPass: no email, no KingsChat
// username. No confirmation email is sent to the delegate.
import { createClient } from "npm:@supabase/supabase-js@2";

const SITE_URL = Deno.env.get("SITE_URL")?.trim();

const PRODUCTION_ORIGINS = [
  "https://www.ityplc.org",
  "https://ityplc.org",
];

const CORS_ORIGINS = [
  SITE_URL?.replace(/\/+$/, ""),
  ...PRODUCTION_ORIGINS,
  "http://localhost:5173",
  "http://127.0.0.1:5173",
].filter((origin): origin is string => Boolean(origin));

const MAX_BODY_BYTES = 16_000;

const DESIGNATIONS = [
  "Zonal Manager",
  "Group Pastor",
  "Teens Church Pastor",
  "Youth Church Pastor",
  "Loveworld Graduate Regional Coordinator",
  "Loveworld Graduate Zonal Coordinator",
  "Loveworld Graduate Group Coordinator",
  "Loveworld Graduate Church Coordinator",
  "Loveworld Graduate Network Leader",
  "Inner City Missions for Youth Coordinator/Leader",
  "Teens Church Coordinator",
  "Youth Church Coordinator",
  "TeeVo Club President",
  "TeeVo Club Leader/Executive",
  "Royalties Fellowship Leader",
  "Cell Leader",
  "Nominated Delegate",
] as const;

const TITLES = ["Brother", "Sister", "Pastor", "Deacon", "Deaconess"] as const;
const AGE_RANGES = ["13–18", "19–25", "26–35", "36–above"] as const;

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^\+?[0-9 ()\-.]+$/;

// ------------------------------------------------------------------
// HTTP helpers
// ------------------------------------------------------------------

function corsHeaders(origin: string | null): Record<string, string> {
  const allowedOrigin =
    origin && CORS_ORIGINS.includes(origin) ? origin : undefined;

  return {
    ...(allowedOrigin ? { "Access-Control-Allow-Origin": allowedOrigin } : {}),
    "Access-Control-Allow-Headers":
      "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
}

function preflightResponse(origin: string | null): Response {
  return new Response("ok", { headers: corsHeaders(origin) });
}

function jsonResponse(
  body: unknown,
  status = 200,
  origin: string | null = null,
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders(origin), "Content-Type": "application/json" },
  });
}

// ------------------------------------------------------------------
// Handbook access token
// ------------------------------------------------------------------

function b64url(bytes: Uint8Array): string {
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);

  return btoa(bin)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

async function hmacSign(secret: string, data: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );

  const sig = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(data),
  );

  return b64url(new Uint8Array(sig));
}

async function issueHandbookToken(
  registrationId: string,
): Promise<string | null> {
  const secret = Deno.env.get("HANDBOOK_TOKEN_SECRET")?.trim();

  if (!secret) {
    console.error(
      "[register] HANDBOOK_TOKEN_SECRET not set; skipping handbook token",
    );
    return null;
  }

  const exp = Math.floor(Date.now() / 1000) + 7 * 24 * 60 * 60;

  const payload = b64url(
    new TextEncoder().encode(JSON.stringify({ rid: registrationId, exp })),
  );

  const sig = await hmacSign(secret, payload);

  return `${payload}.${sig}`;
}

function str(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function isValidEmail(value: string): boolean {
  return value.length > 0 && value.length <= 254 && EMAIL_RE.test(value);
}

function isValidPhone(value: string): boolean {
  if (value.length === 0 || value.length > 25 || !PHONE_RE.test(value)) {
    return false;
  }

  const digits = value.replace(/\D/g, "").length;

  return digits >= 7 && digits <= 15;
}

function isMinor(ageRange: string): boolean {
  return /13\s*[–—-]?\s*18/.test(ageRange.replace(/[–—]/g, "-"));
}

function validate(body: Record<string, unknown>) {
  const value = {
    first_name: str(body.first_name),
    surname: str(body.surname),
    phone: str(body.phone),
    country: str(body.country),
    zone_id: str(body.zone_id),
    designation: str(body.designation),
    title: str(body.title),
    age_group: str(body.age_range),
    guardian_email: str(body.guardian_email) || null,
    guardian_phone: str(body.guardian_phone) || null,
    consent_acknowledged: body.consent_acknowledged === true,
  };
  const errors: string[] = [];

  if (!value.first_name || value.first_name.length > 60) errors.push("Name is required.");
  if (!value.surname || value.surname.length > 60) errors.push("Surname is required.");
  if (!isValidPhone(value.phone)) errors.push("A valid phone number is required.");
  if (!value.country || value.country.length > 80) errors.push("Country is required.");
  if (!UUID_RE.test(value.zone_id)) errors.push("A valid zone is required.");
  if (!(DESIGNATIONS as readonly string[]).includes(value.designation)) errors.push("A valid designation is required.");
  if (!(TITLES as readonly string[]).includes(value.title)) errors.push("A valid title is required.");
  if (!(AGE_RANGES as readonly string[]).includes(value.age_group)) errors.push("A valid age range is required.");

  if (isMinor(value.age_group)) {
    if (!isValidEmail(value.guardian_email ?? "")) errors.push("A parent or guardian email is required.");
    if (!isValidPhone(value.guardian_phone ?? "")) errors.push("A parent or guardian phone number is required.");
    if (!value.consent_acknowledged) errors.push("Parent or guardian consent is required.");
  }

  return { value, errors };
}

const DUPLICATE_MESSAGE =
  "This person is already registered with this name and phone number.";

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin");
  const respond = (body: unknown, status = 200) => jsonResponse(body, status, origin);

  if (req.method === "OPTIONS") return preflightResponse(origin);
  if (req.method !== "POST") return respond({ error: "Method not allowed." }, 405);

  let body: Record<string, unknown>;
  try {
    const text = await req.text();
    if (text.length > MAX_BODY_BYTES) return respond({ error: "Request too large." }, 413);
    body = (JSON.parse(text) ?? {}) as Record<string, unknown>;
  } catch {
    return respond({ error: "Invalid JSON body." }, 400);
  }

  // Honeypot: pretend success, save nothing.
  if (str(body.website)) return respond({ ok: true });

  const { value, errors } = validate(body);
  if (errors.length > 0) return respond({ error: "validation_failed", message: errors.join(" ") }, 422);

  const url = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !serviceKey) return respond({ error: "insert_failed" }, 500);

  const admin = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: zone } = await admin
    .from("zones").select("id").eq("id", value.zone_id).eq("is_active", true).maybeSingle();
  if (!zone) return respond({ error: "validation_failed", message: "Unknown or inactive zone." }, 422);

  // Also catch people who already registered through the online form.
  const exact = (name: string) => name.replace(/[\\%_]/g, "\\$&");
  const { data: sameName, error: lookupError } = await admin
    .from("registrations")
    .select("phone")
    .ilike("first_name", exact(value.first_name))
    .ilike("surname", exact(value.surname));
  if (lookupError) return respond({ error: "insert_failed" }, 500);

  const digits = (phone: string | null) => (phone ?? "").replace(/\D/g, "");
  if (sameName?.some((row: { phone: string | null }) => digits(row.phone) === digits(value.phone))) {
    return respond({ error: "duplicate", message: DUPLICATE_MESSAGE }, 422);
  }

  const { data: inserted, error: insertError } = await admin
    .from("registrations")
    .insert({
      ...value,
      consent_acknowledged: isMinor(value.age_group) || value.consent_acknowledged,
      is_offline: true,
      registration_source: "public",
      payment_status: "unpaid",
    })
    .select("id")
    .single();

  if (insertError || !inserted) {
    console.error("[register-offline] insert failed:", insertError?.code, insertError?.message);
    if (insertError?.code === "23505") {
      return respond({ error: "duplicate", message: DUPLICATE_MESSAGE }, 422);
    }
    return respond({ error: "insert_failed" }, 500);
  }

  await admin.rpc("classify_kingspass_registration", { p_registration_id: inserted.id });

  return respond({ ok: true, handbookToken: await issueHandbookToken(inserted.id) }, 201);
});
