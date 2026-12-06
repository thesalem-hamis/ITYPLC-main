// POST /functions/v1/handbook-download
//
// Verifies a participant's handbook access token (issued by `register`),
// confirms the registration is still valid, and returns a short-lived signed
// URL to the PRIVATE handbook PDF. The PDF is never served from a public URL.
//
// Public (verify_jwt = false): participants have no account; the signed token
// is the credential. Body: { "token": "<payload>.<sig>" }.

import { createClient } from "npm:@supabase/supabase-js@2";

const SITE_URL = Deno.env.get("SITE_URL")?.trim().replace(/\/+$/, "");
const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": SITE_URL && SITE_URL.length > 0 ? SITE_URL : "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
};

const BUCKET = "publications";
const MAX_BODY_BYTES = 4_000;

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
  });
}

function b64urlDecode(input: string): Uint8Array {
  const b64 = input.replace(/-/g, "+").replace(/_/g, "/");
  const pad = b64.length % 4 ? "=".repeat(4 - (b64.length % 4)) : "";
  const bin = atob(b64 + pad);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

function b64urlEncode(bytes: Uint8Array): string {
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function hmacSign(secret: string, data: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(data));
  return b64urlEncode(new Uint8Array(sig));
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS_HEADERS });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);

  const secret = Deno.env.get("HANDBOOK_TOKEN_SECRET")?.trim();
  if (!secret) {
    console.error("[handbook-download] HANDBOOK_TOKEN_SECRET not set");
    return json({ error: "Handbook is temporarily unavailable." }, 503);
  }

  let raw: unknown;
  try {
    const text = await req.text();
    if (text.length > MAX_BODY_BYTES) return json({ error: "Request too large." }, 413);
    raw = JSON.parse(text);
  } catch {
    return json({ error: "Invalid JSON body." }, 400);
  }

  const token = (raw as { token?: unknown })?.token;
  if (typeof token !== "string" || token.length === 0 || token.length > 4_000) {
    return json({ error: "A valid access token is required." }, 401);
  }

  const [payload, sig] = token.split(".");
  if (!payload || !sig) return json({ error: "Malformed token." }, 401);

  const expected = await hmacSign(secret, payload);
  if (!timingSafeEqual(sig, expected)) {
    return json({ error: "Invalid or tampered token." }, 401);
  }

  let claims: { rid?: string; exp?: number };
  try {
    claims = JSON.parse(new TextDecoder().decode(b64urlDecode(payload)));
  } catch {
    return json({ error: "Malformed token." }, 401);
  }

  if (!claims.rid || typeof claims.exp !== "number" || claims.exp < Date.now() / 1000) {
    return json({ error: "This access link has expired. Please register again." }, 401);
  }

  const url = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !serviceKey) return json({ error: "Server misconfigured." }, 500);

  const admin = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // Confirm the registration is still eligible.
  const { data: reg } = await admin
    .from("registrations")
    .select("id, registration_status")
    .eq("id", claims.rid)
    .maybeSingle();

  if (!reg || reg.registration_status !== "registered") {
    return json({ error: "Registration not eligible for the handbook." }, 403);
  }

  // The uploaded object may use either spelling (ITYPLC vs ITPLC) or a
  // sub-folder. Try the known names, then fall back to the first PDF found.
  const candidates = [
    Deno.env.get("HANDBOOK_OBJECT_PATH")?.trim(),
    "ITPLC_2027_Delegate_Handbook.pdf",
    "ITYPLC_2027_Delegate_Handbook.pdf",
    "handbook/ITPLC_2027_Delegate_Handbook.pdf",
    "handbook/ITYPLC_2027_Delegate_Handbook.pdf",
  ].filter((path): path is string => Boolean(path && path.length > 0));

  let signed: { signedUrl: string } | null = null;
  let lastError: string | null = null;
  for (const path of candidates) {
    const { data, error } = await admin.storage
      .from(BUCKET)
      .createSignedUrl(path, 60, { download: "ITYPLC_2027_Delegate_Handbook.pdf" });
    if (!error && data?.signedUrl) {
      signed = data;
      break;
    }
    lastError = error?.message ?? "object not found";
    console.error(`[handbook-download] sign failed for ${path}:`, lastError);
  }

  if (!signed?.signedUrl) {
    const { data: listing } = await admin.storage.from(BUCKET).list("", { limit: 100 });
    const pdf = (listing ?? []).find((item) => item.name?.toLowerCase().endsWith(".pdf"));
    if (pdf?.name) {
      const { data, error } = await admin.storage
        .from(BUCKET)
        .createSignedUrl(pdf.name, 60, { download: "ITYPLC_2027_Delegate_Handbook.pdf" });
      if (!error && data?.signedUrl) signed = data;
      else lastError = error?.message ?? lastError;
      console.error("[handbook-download] fallback PDF:", pdf.name, "error:", lastError);
    }
  }

  if (!signed?.signedUrl) {
    console.error("[handbook-download] no handbook object found in bucket", BUCKET, "last error:", lastError);
    return json({ error: "Could not prepare the download." }, 500);
  }

  // A direct navigation to this URL downloads the PDF without requiring the
  // browser to fetch a cross-origin blob or open a popup.
  return json({ url: signed.signedUrl });
});