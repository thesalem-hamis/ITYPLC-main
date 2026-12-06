// POST /functions/v1/kings-pass-export
//
// KingsPass-compatible export. Only participants whose payment is confirmed
// (payment_status = 'paid') are included. Scoped by role:
//   * hq_admin   -> all zones, or a single selected zone
//   * zone_admin -> their own zone only (client zone ignored)
//
// Requires a logged-in admin (verify_jwt = true). Writes a CSV to the PRIVATE
// `publications` bucket, records history in public.export_batches, and returns
// a short-lived signed URL.

import { createClient } from "npm:@supabase/supabase-js@2";

const SITE_URL = Deno.env.get("SITE_URL")?.trim().replace(/\/+$/, "");
const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": SITE_URL && SITE_URL.length > 0 ? SITE_URL : "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
};

const BUCKET = "publications";
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
  });
}

function csvCell(value: unknown): string {
  const s = value == null ? "" : String(value);
  return `"${s.replace(/"/g, '""')}"`;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS_HEADERS });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);

  const auth = req.headers.get("Authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  const url = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !serviceKey) return json({ error: "Server misconfigured." }, 500);
  if (!auth) return json({ error: "Authentication required." }, 401);

  const admin = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: userData, error: userErr } = await admin.auth.getUser(auth);
  if (userErr || !userData?.user) return json({ error: "Unauthorized." }, 401);
  const uid = userData.user.id;

  const { data: profile } = await admin
    .from("user_profiles")
    .select("role, zone_id")
    .eq("id", uid)
    .maybeSingle();

  if (!profile || (profile.role !== "hq_admin" && profile.role !== "zone_admin")) {
    return json({ error: "Forbidden." }, 403);
  }

  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;

  let scopeZoneId: string | null = null;
  if (profile.role === "zone_admin") {
    scopeZoneId = profile.zone_id;
  } else if (typeof body.zoneId === "string" && UUID_RE.test(body.zoneId)) {
    scopeZoneId = body.zoneId;
  }

  const { data: zones } = await admin.from("zones").select("id, name, zone_id_code");
  const zoneById = new Map<string, { name: string; code: string | null }>(
    (zones ?? []).map((z) => [z.id, { name: z.name, code: z.zone_id_code }]),
  );

  let query = admin
    .from("registrations")
    .select(
      "id, first_name, surname, kingschat_username, designation, title, age_group, zone_id, payment_status, kingspass_status, email, phone, created_at",
    )
    .eq("payment_status", "paid")
    .order("created_at", { ascending: true });
  if (scopeZoneId) query = query.eq("zone_id", scopeZoneId);

  const { data: rows, error: rowsErr } = await query;
  if (rowsErr) {
    console.error("[kings-pass-export] query failed:", rowsErr.message);
    return json({ error: "Could not load participants." }, 500);
  }

  const header = [
    "registration_id",
    "first_name",
    "surname",
    "phone",
    "email",
    "kingschat_username",
    "designation",
    "title",
    "age_group",
    "zone_code",
    "zone_name",
    "payment_status",
    "kingspass_status",
    "registration_date",
  ];
  const lines = [header.map(csvCell).join(",")];
  for (const r of rows ?? []) {
    const z = zoneById.get(r.zone_id);
    lines.push(
      [
        r.id,
        r.first_name,
        r.surname,
        r.phone,
        r.email,
        r.kingschat_username,
        r.designation,
        r.title,
        r.age_group,
        z?.code ?? "",
        z?.name ?? "",
        r.payment_status,
        r.kingspass_status ?? "not_exported",
        r.created_at,
      ]
        .map(csvCell)
        .join(","),
    );
  }
  const csv = lines.join("\r\n");
  const total = (rows ?? []).length;
  const path = `exports/kingspass-${crypto.randomUUID()}.csv`;

  const { error: upErr } = await admin.storage
    .from(BUCKET)
    .upload(path, new TextEncoder().encode(csv), {
      contentType: "text/csv",
      upsert: false,
    });
  if (upErr) {
    console.error("[kings-pass-export] upload failed:", upErr.message);
    return json({ error: "Could not store the export." }, 500);
  }

  const { data: batch } = await admin
    .from("export_batches")
    .insert({
      export_type: "kingspass",
      zone_id: scopeZoneId,
      actor_id: uid,
      status: "completed",
      total_rows: total,
      exported_rows: total,
      file_name: path,
      completed_at: new Date().toISOString(),
    })
    .select("id")
    .single();
  const batchId = batch?.id ?? null;

  // Only after a successful upload: mark included delegates as PENDING and
  // record per-delegate history. Never auto-mark SUCCESS.
  const exportedIds = (rows ?? []).map((r) => r.id);
  if (exportedIds.length > 0) {
    const { data: changed } = await admin
      .from("registrations")
      .update({ kingspass_status: "pending", kingspass_exported_at: new Date().toISOString() })
      .in("id", exportedIds)
      .eq("kingspass_status", "not_exported")
      .eq("payment_status", "paid")
      .select("id");
    for (const row of changed ?? []) {
      await admin.from("kingspass_status_history").insert({
        registration_id: row.id,
        previous_status: "not_exported",
        new_status: "pending",
        note: "Included in KingsPass CSV export",
        actor_id: uid,
      });
    }
    if (batchId) {
      await admin.from("export_rows").insert(
        (rows ?? []).map((r, i) => ({
          batch_id: batchId,
          row_number: i + 1,
          first_name: r.first_name,
          surname: r.surname,
          kingschat_username: r.kingschat_username,
          designation: r.designation,
          title: r.title,
          age_group: r.age_group,
          zone_id: r.zone_id,
          payment_status: r.payment_status,
          registration_source: "public",
          registration_id: r.id,
        })),
      );
    }
  }

  const { data: signed } = await admin.storage.from(BUCKET).createSignedUrl(path, 120);

  return json({ url: signed?.signedUrl ?? null, total });
});