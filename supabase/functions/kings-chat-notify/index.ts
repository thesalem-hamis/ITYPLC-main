// POST /functions/v1/kings-chat-notify
//
// Sends personalised King's Chat colour notifications to eligible paid delegates.
// Uses the King's Pass API notification endpoint.
//
// Authentication: X-EVENT-TOKEN stored as server-side secret.
// Role: hq_admin only.
//
// Body: { registrationIds: string[] } or { sendAll: boolean }

import { createClient } from "npm:@supabase/supabase-js@2";

const SITE_URL = Deno.env.get("SITE_URL")?.trim().replace(/\/+$/, "");
const EVENT_TOKEN = Deno.env.get("KINGSPASS_EVENT_TOKEN")?.trim();
const KINGSPASS_BASE = (Deno.env.get("KINGSPASS_BASE_URL")?.trim().replace(/\/+$/, "")) ?? "https://kingspass.org";

const ALLOWED_HEADERS = "authorization, x-client-info, apikey, content-type";
const ALLOWED_METHODS = "POST, OPTIONS";

function corsOrigin(req: Request): string {
  const origin = req.headers.get("Origin");
  if (!origin) return SITE_URL || "*";
  if (origin.startsWith("http://localhost:") || origin.startsWith("http://127.0.0.1:")) return origin;
  return SITE_URL || "*";
}

function corsHeaders(req: Request): Record<string, string> {
  return {
    "Access-Control-Allow-Origin": corsOrigin(req),
    "Access-Control-Allow-Headers": ALLOWED_HEADERS,
    "Access-Control-Allow-Methods": ALLOWED_METHODS,
    "Vary": "Origin",
  };
}

function json(body: unknown, status = 200, req?: Request): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders(req ?? new Request("http://localhost")), "Content-Type": "application/json" },
  });
}

async function kingspassRequest(
  path: string,
  method: "GET" | "POST",
  body?: unknown,
  token?: string,
): Promise<{ ok: boolean; status: number; data?: unknown; error?: string }> {
  try {
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (token) headers["X-EVENT-TOKEN"] = token;

    const res = await fetch(`${KINGSPASS_BASE}${path}`, {
      method,
      headers,
      ...(body ? { body: JSON.stringify(body) } : {}),
    });

    let data: unknown;
    try { data = await res.json() } catch { data = await res.text() }

    return { ok: res.ok, status: res.status, data, ...(!res.ok ? { error: JSON.stringify(data) } : {}) };
  } catch (err) {
    return { ok: false, status: 0, error: err instanceof Error ? err.message : "Network error" };
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders(req) });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405, req);

  if (!EVENT_TOKEN) return json({ error: "Server misconfigured: KINGSPASS_EVENT_TOKEN not set." }, 500, req);

  const auth = req.headers.get("Authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  const url = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !serviceKey) return json({ error: "Server misconfigured." }, 500, req);
  if (!auth) return json({ error: "Authentication required." }, 401, req);

  const admin = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: userData, error: userErr } = await admin.auth.getUser(auth);
  if (userErr || !userData?.user) return json({ error: "Unauthorized." }, 401, req);

  const { data: profile } = await admin
    .from("user_profiles")
    .select("role")
    .eq("id", userData.user.id)
    .maybeSingle();

  if (!profile || profile.role !== "hq_admin") return json({ error: "Forbidden: HQ admin required." }, 403, req);

  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const registrationIds: string[] = Array.isArray(body.registrationIds)
    ? body.registrationIds.filter((id: unknown) => typeof id === "string")
    : [];
  const sendAll = body.sendAll === true;

  if (registrationIds.length === 0 && !sendAll) return json({ error: "No delegates selected." }, 400, req);

  let query = admin
    .from("registrations")
    .select("id, first_name, surname, kingschat_username, designation, zone_id, kingspass_ticket_category, kingspass_ticket_id, kingspass_colour_scheme, kingspass_eligible")
    .eq("payment_status", "paid")
    .not("kingschat_username", "is", null)
    .neq("kingschat_username", "");

  if (!sendAll && registrationIds.length > 0) query = query.in("id", registrationIds);

  const { data: delegates, error: delegatesErr } = await query;
  if (delegatesErr) return json({ error: "Could not load delegates." }, 500, req);
  if (!delegates || delegates.length === 0) return json({ ok: true, total: 0, accepted: 0, failed: 0, unmapped: 0, results: [] }, 200, req);

  const now = new Date().toISOString();

  // Insert pending notification records
  const notificationRows = delegates.map((d) => ({
    registration_id: d.id,
    kcusername: ((d.kingschat_username as string | null) ?? "").trim(),
    message: "",
    status: "pending" as const,
    attempt_number: 1,
    created_at: now,
    updated_at: now,
  }));

  const { data: insertedNotifications, error: insertErr } = await admin
    .from("kings_chat_notifications")
    .insert(notificationRows)
    .select("id, registration_id");

  if (insertErr) {
    return json({ error: `Could not create notification records: ${insertErr.message}` }, 500, req);
  }

  const notifByReg = new Map(
    (insertedNotifications ?? []).map((n: { id: string; registration_id: string }) => [n.registration_id, n.id]),
  );

  const results: Array<{ registration_id: string; status: string; error?: string }> = [];
  const unmapped: string[] = [];

  for (const d of delegates) {
    const regId = d.id as string;
    const kcTrimmed = ((d.kingschat_username as string | null) ?? "").trim();
    const ticketId = (d.kingspass_ticket_id as string | null) ?? null;
    const colourScheme = Array.isArray(d.kingspass_colour_scheme) ? (d.kingspass_colour_scheme as string[]) : [];
    const ticketCategory = (d.kingspass_ticket_category as string | null) ?? null;
    const notifId = notifByReg.get(regId);

    if (!kcTrimmed || !ticketId || !ticketCategory || colourScheme.length === 0) {
      unmapped.push(regId);
      if (notifId) {
        await admin.from("kings_chat_notifications").update({
          status: "failed",
          error_message: "No King's Pass ticket category, ticket ID or colour scheme assigned.",
          error_code: "NO_MAPPING",
          updated_at: now,
        }).eq("id", notifId);
      }
      results.push({ registration_id: regId, status: "failed", error: "No mapping" });
      continue;
    }

    const colourText = colourScheme.length === 1
      ? colourScheme[0]
      : colourScheme.slice(0, -1).join(", ") + " and " + colourScheme[colourScheme.length - 1];

    const message = `Hello ${d.first_name} ${d.surname},\n\nYour ITYPLC 2027 delegate identification details are ready.\n\nDesignation: ${ticketCategory}\nAssigned Colour Scheme: ${colourText}\n\nPlease take note of your assigned colour scheme, as it determines your delegate identification and access arrangements during the programme.\n\nThank you.\n\nITYPLC 2027 Organising Team.`;

    if (notifId) {
      await admin.from("kings_chat_notifications").update({ status: "sending", updated_at: now }).eq("id", notifId);
    }

    const notifResult = await kingspassRequest("/api/public/notifications", "POST", { message, ticket_id: ticketId }, EVENT_TOKEN);

    if (notifResult.ok) {
      if (notifId) {
        await admin.from("kings_chat_notifications").update({
          status: "accepted",
          message,
          ticket_id: ticketId,
          api_response: notifResult.data,
          updated_at: now,
          sent_at: now,
        }).eq("id", notifId);
      }
      results.push({ registration_id: regId, status: "accepted" });
    } else {
      const errMsg = typeof notifResult.error === "string" ? notifResult.error : String(notifResult.error);
      if (notifId) {
        await admin.from("kings_chat_notifications").update({
          status: "failed",
          message,
          ticket_id: ticketId,
          error_message: errMsg,
          error_code: String(notifResult.status),
          api_response: notifResult.data,
          updated_at: now,
        }).eq("id", notifId);
      }
      results.push({ registration_id: regId, status: "failed", error: errMsg });
    }
  }

  const accepted = results.filter((r) => r.status === "accepted").length;
  const failed = results.filter((r) => r.status === "failed").length;

  return json({ ok: true, total: delegates.length, accepted, failed, unmapped: unmapped.length, results }, 200, req);
});
