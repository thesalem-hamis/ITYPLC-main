// POST /functions/v1/participant-book
//
// Generates a Participant Registration Book PDF, scoped by the caller's role:
//   * hq_admin   -> all zones, or a single selected zone
//   * zone_admin -> their own zone only (any client-supplied zone is ignored)
//
// Requires a logged-in admin (verify_jwt = true). The PDF is written to the
// PRIVATE `publications` bucket and returned as a short-lived signed URL.
// History is recorded in public.export_batches.

import { createClient } from "npm:@supabase/supabase-js@2";
import { PDFDocument, StandardFonts, rgb } from "npm:pdf-lib@1.17.1";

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

interface RegRow {
  id: string;
  first_name: string;
  surname: string;
  kingschat_username: string | null;
  designation: string | null;
  title: string | null;
  age_group: string | null;
  zone_id: string;
  registration_status: string;
  payment_status: string;
  created_at: string;
}

async function buildPdf(
  rows: RegRow[],
  zoneName: (id: string) => string,
  scopeLabel: string,
): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const ink = rgb(0.08, 0.09, 0.17);
  const muted = rgb(0.34, 0.36, 0.47);
  const accent = rgb(0.2, 0.25, 0.96);

  const W = 595.28;
  const H = 841.89;
  const margin = 48;

  // Cover page.
  const cover = doc.addPage([W, H]);
  cover.drawRectangle({ x: 0, y: H - 160, width: W, height: 160, color: accent });
  cover.drawText("ITPLC 2027", {
    x: margin,
    y: H - 90,
    size: 30,
    font: bold,
    color: rgb(1, 1, 1),
  });
  cover.drawText("Participant Registration Book", {
    x: margin,
    y: H - 125,
    size: 16,
    font: font,
    color: rgb(1, 1, 1),
  });
  cover.drawText(scopeLabel, { x: margin, y: H - 220, size: 20, font: bold, color: ink });
  cover.drawText(
    `Generated ${new Date().toISOString().slice(0, 10)}`,
    { x: margin, y: H - 246, size: 11, font: font, color: muted },
  );
  cover.drawText(`Total participants: ${rows.length}`, {
    x: margin,
    y: H - 280,
    size: 13,
    font: bold,
    color: ink,
  });
  cover.drawText(
    "The International Teens, Youth, Pastors and Leaders Conference",
    { x: margin, y: margin, size: 10, font: font, color: muted },
  );

  // Directory pages.
  const cols = [
    { label: "#", x: margin, w: 24 },
    { label: "Name", x: margin + 28, w: 120 },
    { label: "Zone", x: margin + 152, w: 90 },
    { label: "Designation", x: margin + 246, w: 110 },
    { label: "Age", x: margin + 360, w: 60 },
    { label: "Status", x: margin + 424, w: 70 },
    { label: "Payment", x: margin + 498, w: 60 },
  ];

  const rowH = 18;
  let page = doc.addPage([W, H]);
  let y = H - margin;

  const header = () => {
    page.drawText("ITPLC 2027 — Participant Registration Book", {
      x: margin,
      y,
      size: 11,
      font: bold,
      color: ink,
    });
    y -= 16;
    for (const c of cols) {
      page.drawText(c.label, { x: c.x, y, size: 9, font: bold, color: muted });
    }
    y -= 6;
    page.drawLine({
      start: { x: margin, y },
      end: { x: W - margin, y },
      thickness: 0.6,
      color: muted,
    });
    y -= rowH;
  };
  header();

  const clip = (s: string, max: number): string => {
    if (s.length <= max) return s;
    return s.slice(0, max - 1) + "…";
  };

  rows.forEach((r, i) => {
    if (y < margin + rowH) {
      page = doc.addPage([W, H]);
      y = H - margin;
      header();
    }
    const values = [
      String(i + 1),
      clip(`${r.first_name} ${r.surname}`, 22),
      clip(zoneName(r.zone_id), 16),
      clip(r.designation ?? "—", 20),
      clip(r.age_group ?? "—", 8),
      clip(r.registration_status, 10),
      clip(r.payment_status, 8),
    ];
    cols.forEach((c, idx) => {
      page.drawText(values[idx], { x: c.x, y, size: 9, font: font, color: ink });
    });
    y -= rowH;
  });

  return doc.save();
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

  // Resolve scope (server-side; never trust the client for zone admins).
  let scopeZoneId: string | null = null;
  let scopeLabel = "All Zones (National)";
  if (profile.role === "zone_admin") {
    scopeZoneId = profile.zone_id;
  } else if (typeof body.zoneId === "string" && UUID_RE.test(body.zoneId)) {
    scopeZoneId = body.zoneId;
  }

  // Zone name map for labels.
  const { data: zones } = await admin
    .from("zones")
    .select("id, name, zone_id_code");
  const zoneName = (id: string): string => {
    const z = (zones ?? []).find((x) => x.id === id);
    return z ? z.name : id.slice(0, 8);
  };
  if (scopeZoneId) scopeLabel = zoneName(scopeZoneId);

  // Build query (scoped).
  let query = admin
    .from("registrations")
    .select(
      "id, first_name, surname, kingschat_username, designation, title, age_group, zone_id, registration_status, payment_status, created_at",
    )
    .order("created_at", { ascending: true });
  if (scopeZoneId) query = query.eq("zone_id", scopeZoneId);
  if (typeof body.status === "string" && body.status) {
    query = query.eq("registration_status", body.status);
  }
  if (typeof body.paymentStatus === "string" && body.paymentStatus) {
    query = query.eq("payment_status", body.paymentStatus);
  }
  const { data: rows, error: rowsErr } = await query;
  if (rowsErr) {
    console.error("[participant-book] query failed:", rowsErr.message);
    return json({ error: "Could not load participants." }, 500);
  }

  const pdfBytes = await buildPdf((rows ?? []) as RegRow[], zoneName, scopeLabel);
  const path = `exports/participant-book-${crypto.randomUUID()}.pdf`;

  const { error: upErr } = await admin.storage
    .from(BUCKET)
    .upload(path, pdfBytes, { contentType: "application/pdf", upsert: false });
  if (upErr) {
    console.error("[participant-book] upload failed:", upErr.message);
    return json({ error: "Could not store the document." }, 500);
  }

  const total = (rows ?? []).length;
  await admin.from("export_batches").insert({
    export_type: "registrations",
    zone_id: scopeZoneId,
    actor_id: uid,
    status: "completed",
    total_rows: total,
    exported_rows: total,
    file_name: path,
    completed_at: new Date().toISOString(),
  });

  const { data: signed } = await admin.storage
    .from(BUCKET)
    .createSignedUrl(path, 120);

  return json({ url: signed?.signedUrl ?? null, total, scope: scopeLabel });
});