// Look-up and 12-hour attendance confirmation for delegates without KingsChat.
// Public endpoint: a delegate is returned only when name, phone and zone all match,
// and only paid delegates can be confirmed.
import { createClient } from "npm:@supabase/supabase-js@2";

const SITE_URL = Deno.env.get("SITE_URL")?.trim().replace(/\/+$/, "");
const PRODUCTION_ORIGINS = [
  "https://www.ityplc.org",
  "https://ityplc.org",
];
const ORIGINS = [
  SITE_URL,
  ...PRODUCTION_ORIGINS,
  "http://localhost:5173",
  "http://127.0.0.1:5173",
].filter((origin): origin is string => Boolean(origin));
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const NOT_PAID_MESSAGE =
  "Sorry, you haven’t yet been paid for. Kindly contact your Zonal Manager! Thank you!";

const str = (value: unknown) => (typeof value === "string" ? value.trim() : "");

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin");
  const headers: Record<string, string> = {
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
    "Content-Type": "application/json",
  };
  if (origin && ORIGINS.includes(origin)) headers["Access-Control-Allow-Origin"] = origin;
  const respond = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers });

  if (req.method === "OPTIONS") return new Response("ok", { headers });
  if (req.method !== "POST") return respond({ message: "Method not allowed." }, 405);

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) ?? {};
  } catch {
    return respond({ message: "Invalid request." }, 400);
  }

  const action = str(body.action);
  const name = str(body.fullName).slice(0, 130);
  const phone = str(body.phone).slice(0, 25);
  const zoneId = str(body.zoneId);
  if ((action !== "find" && action !== "confirm") || !name || !phone || !UUID_RE.test(zoneId)) {
    return respond({ message: "Enter your full name, phone number and zone." }, 422);
  }

  const url = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !serviceKey) {
    console.error("[offline-confirmation] missing configuration");
    return respond({ message: "Offline confirmation is not set up yet." }, 500);
  }
  const admin = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data, error } = await admin.rpc("find_offline_delegate", {
    p_name: name,
    p_phone: phone,
    p_zone_id: zoneId,
  });
  if (error) {
    console.error("[offline-confirmation] find:", error.message);
    return respond({ message: "Search failed. Please try again." }, 500);
  }
  const results = (data ?? []) as { id: string }[];
  if (action === "find") return respond({ results });

  // Confirming requires the same name, phone and zone, not just a record ID.
  const id = str(body.registrationId);
  if (!results.some((row) => row.id === id)) {
    return respond({ message: "Could not confirm. Search again and retry." }, 422);
  }
  const confirmation = await admin.rpc("confirm_offline_delegate", { p_registration_id: id });
  if (confirmation.error) {
    if (confirmation.error.message.includes("NOT_PAID")) {
      return respond({ message: NOT_PAID_MESSAGE }, 422);
    }
    console.error("[offline-confirmation] confirm:", confirmation.error.message);
    return respond({ message: "Could not confirm. Search again and retry." }, 422);
  }
  return respond({ expiresAt: confirmation.data });
});
