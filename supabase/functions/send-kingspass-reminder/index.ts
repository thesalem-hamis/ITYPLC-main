// POST /functions/v1/send-kingspass-reminder
//
// Sends reminder emails to registered delegates (excluding Zonal Managers).
// Authentication: HQ admin only.
// Body: { sendAll: boolean } or { registrationIds: string[] }

import { createClient } from "npm:@supabase/supabase-js@2";

const SITE_URL = Deno.env.get("SITE_URL")?.trim().replace(/\/+$/, "");
const BREVO_API_KEY = Deno.env.get("BREVO_API_KEY")?.trim();
const BREVO_SENDER_EMAIL = Deno.env.get("BREVO_SENDER_EMAIL")?.trim() || "noreply@ityplc.org";
const BREVO_SENDER_NAME = Deno.env.get("BREVO_SENDER_NAME")?.trim() || "ITYPLC 2027 Registration Team";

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

async function sendBrevoEmail(to: { email: string; name: string }, subject: string, html: string): Promise<boolean> {
  if (!BREVO_API_KEY) return false;
  try {
    const res = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: { "accept": "application/json", "content-type": "application/json", "api-key": BREVO_API_KEY },
      body: JSON.stringify({
        sender: { name: BREVO_SENDER_NAME, email: BREVO_SENDER_EMAIL },
        to: [{ email: to.email, name: to.name }],
        subject,
        htmlContent: html,
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

function buildReminderHtml(_firstName: string, _surname: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f4f6fb;font-family:Arial,Helvetica,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f6fb;padding:32px 0;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 2px 16px rgba(0,0,0,0.07);">

        <!-- Header -->
        <tr>
          <td style="background:linear-gradient(135deg,#1e3a8a 0%,#1d4ed8 100%);padding:32px 36px;text-align:center;">
            <p style="margin:0;color:#bfdbfe;font-size:13px;letter-spacing:1px;text-transform:uppercase;font-weight:600;">International Teens &amp; Youth Pastors and Leaders Conference</p>
            <h1 style="margin:8px 0 0;color:#ffffff;font-size:28px;font-weight:800;letter-spacing:-0.5px;">ITYPLC 2027</h1>
          </td>
        </tr>

        <!-- Body -->
        <tr>
          <td style="padding:36px 36px 28px;">
            <p style="margin:0 0 18px;font-size:15px;color:#1e293b;line-height:1.7;">Dear Esteemed Pastor/Leader,</p>
            <p style="margin:0 0 18px;font-size:15px;color:#1e293b;line-height:1.7;">
              Congratulations once again on your successful registration for the
              <strong>International Teens &amp; Youth Pastors and Leaders Conference (ITYPLC) 2027!</strong>
            </p>
            <p style="margin:0 0 24px;font-size:15px;color:#1e293b;line-height:1.7;">
              As we prepare for this extraordinary gathering, we would like to remind you of the important steps required to ensure seamless ticket access at the conference.
            </p>

            <!-- Section title -->
            <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:24px;">
              <tr>
                <td style="background:#eff6ff;border-left:4px solid #1d4ed8;border-radius:0 8px 8px 0;padding:14px 18px;">
                  <p style="margin:0;font-size:16px;font-weight:700;color:#1e3a8a;letter-spacing:0.3px;">🎟️ YOUR ITYPLC 2027 TICKET ACCESS</p>
                  <p style="margin:6px 0 0;font-size:13px;color:#3b82f6;">Complete these important steps to avoid last-minute challenges</p>
                </td>
              </tr>
            </table>

            <!-- Step 1 -->
            <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:16px;">
              <tr>
                <td style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:18px 20px;">
                  <p style="margin:0 0 6px;font-size:14px;font-weight:700;color:#1e293b;">✅ 1. MAKE PAYMENT</p>
                  <p style="margin:0;font-size:14px;color:#475569;line-height:1.65;">
                    Complete your required conference registration payment through your Zone. Kindly liaise with your Zonal Manager for payment details and further instructions.
                  </p>
                </td>
              </tr>
            </table>

            <!-- Step 2 -->
            <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:16px;">
              <tr>
                <td style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:18px 20px;">
                  <p style="margin:0 0 6px;font-size:14px;font-weight:700;color:#1e293b;">✅ 2. VERIFY YOUR KINGSPASS ACCOUNT</p>
                  <p style="margin:0 0 10px;font-size:14px;color:#475569;line-height:1.65;">
                    Visit <a href="https://www.kingspass.org/" style="color:#1d4ed8;font-weight:600;">kingspass.org</a> to log in to or create your KingsPass account. Complete your profile and fulfil the required Know Your Customer (KYC) verification process.
                  </p>
                  <p style="margin:0;font-size:14px;color:#475569;line-height:1.65;">
                    Ensure that your KingsPass details correspond with the information provided during your ITYPLC registration.
                  </p>
                </td>
              </tr>
            </table>

            <!-- Step 3 -->
            <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:28px;">
              <tr>
                <td style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:18px 20px;">
                  <p style="margin:0 0 6px;font-size:14px;font-weight:700;color:#1e293b;">✅ 3. DOWNLOAD THE KINGSPASS APP</p>
                  <p style="margin:0;font-size:14px;color:#475569;line-height:1.65;">
                    Download and install the KingsPass app via <a href="https://lwappstore.com/" style="color:#1d4ed8;font-weight:600;">lwappstore.com</a> for convenient access to your conference ticket.
                  </p>
                </td>
              </tr>
            </table>

            <!-- Conference details -->
            <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:28px;">
              <tr>
                <td style="background:linear-gradient(135deg,#1e3a8a 0%,#1d4ed8 100%);border-radius:10px;padding:20px 24px;">
                  <p style="margin:0 0 10px;font-size:14px;font-weight:700;color:#bfdbfe;letter-spacing:0.5px;text-transform:uppercase;">Conference Details</p>
                  <p style="margin:0 0 6px;font-size:15px;color:#ffffff;"><strong>Date:</strong> 7th – 10th January, 2027</p>
                  <p style="margin:0;font-size:15px;color:#ffffff;"><strong>Venue:</strong> Loveworld City, Asese.</p>
                </td>
              </tr>
            </table>

            <p style="margin:0 0 18px;font-size:15px;color:#1e293b;line-height:1.7;">
              We look forward to welcoming you to an extraordinary time of divine instruction, impartation, fellowship and strategic empowerment!
            </p>
            <p style="margin:0;font-size:15px;color:#1e293b;line-height:1.7;">Warm Regards,<br><strong>ITYPLC 2027 Registration Team</strong></p>
          </td>
        </tr>

        <!-- Footer -->
        <tr>
          <td style="background:#f1f5f9;padding:20px 36px;text-align:center;border-top:1px solid #e2e8f0;">
            <p style="margin:0;font-size:12px;color:#94a3b8;line-height:1.6;">
              This email was sent to you because you are a registered delegate for ITYPLC 2027.<br>
              &copy; 2027 ITYPLC Registration Team. All rights reserved.
            </p>
          </td>
        </tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders(req) });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405, req);

  if (!BREVO_API_KEY) return json({ error: "Server misconfigured: BREVO_API_KEY not set." }, 500, req);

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
    .select("id, first_name, surname, email, designation")
    .neq("designation", "Zonal Manager");

  if (!sendAll && registrationIds.length > 0) {
    query = query.in("id", registrationIds);
  }

  const { data: delegates, error: delegatesErr } = await query;
  if (delegatesErr) return json({ error: `Could not load delegates: ${delegatesErr.message}`, details: delegatesErr }, 500, req);
  if (!delegates || delegates.length === 0) return json({ ok: true, total: 0, sent: 0, failed: 0, results: [] }, 200, req);

  let sent = 0;
  let failed = 0;
  const results: Array<{ registration_id: string; status: string; error?: string }> = [];

  for (const d of delegates) {
    const email = (d.email as string | null)?.trim();
    if (!email) {
      failed++;
      results.push({ registration_id: d.id, status: "failed", error: "No email address" });
      continue;
    }

    const html = buildReminderHtml(d.first_name as string, d.surname as string);
    const ok = await sendBrevoEmail(
      { email, name: `${d.first_name} ${d.surname}` },
      "Action Required: Complete Your ITYPLC 2027 Registration Steps",
      html,
    );

    if (ok) { sent++; results.push({ registration_id: d.id, status: "sent" }); }
    else { failed++; results.push({ registration_id: d.id, status: "failed", error: "Email send failed" }); }
  }

  return json({ ok: true, total: delegates.length, sent, failed, results }, 200, req);
});
