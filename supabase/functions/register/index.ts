
import { createClient } from "npm:@supabase/supabase-js@2";

async function sendBrevo(
  to: { email: string; name?: string }[],
  subject: string,
  html: string,
  text: string,
): Promise<{ ok: boolean; error?: string }> {
  const apiKey = Deno.env.get("BREVO_API_KEY")?.trim();
  const senderEmail = Deno.env.get("BREVO_SENDER_EMAIL")?.trim();
  const senderName = Deno.env.get("BREVO_SENDER_NAME")?.trim() || "ITPLC 2027";

  if (!apiKey || !senderEmail) {
    const missing = [!apiKey && "BREVO_API_KEY", !senderEmail && "BREVO_SENDER_EMAIL"]
      .filter(Boolean)
      .join(", ");
    console.error(`[brevo] Missing ${missing}`);
    return { ok: false, error: `Email service not configured (missing ${missing}).` };
  }

  try {
    const response = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        "api-key": apiKey,
        "Content-Type": "application/json",
        "Accept": "application/json",
      },
      body: JSON.stringify({
        sender: { email: senderEmail, name: senderName },
        to,
        subject,
        htmlContent: html,
        textContent: text,
        replyTo: { email: senderEmail, name: senderName },
        tags: ["itplc-2027", "registration-confirmation"],
      }),
    });

    if (!response.ok) {
      const detail = await response.text().catch(() => "");
      let message = detail.slice(0, 300);

      try {
        const parsed = JSON.parse(detail) as { message?: string; code?: string };
        message = parsed.message || parsed.code || message;
      } catch {
        // Keep the bounded response body for diagnostics.
      }

      console.error(`[brevo] Failed (${response.status}): ${detail.slice(0, 400)}`);
      return { ok: false, error: `Brevo ${response.status}: ${message}` };
    }

    return { ok: true };
  } catch (error) {
    console.error("[brevo] Network error:", error);
    return { ok: false, error: "Could not reach the email service." };
  }
}

// ------------------------------------------------------------------
// Config
// ------------------------------------------------------------------

const SITE_URL = Deno.env.get("SITE_URL")?.trim();

const CORS_ORIGINS = [
  SITE_URL?.replace(/\/+$/, ""),
  "http://localhost:5173",
  "http://127.0.0.1:5173",
].filter((origin): origin is string => Boolean(origin));

const MAX_BODY_BYTES = 16_000;

const DESIGNATIONS = [
  "Zonal Manager",
  "Group Pastor",
  "Teens Church Pastor",
  "Youth Church Pastor",
  "Love World Graduate Network Coordinator/Leader",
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

// ------------------------------------------------------------------
// Validation
// ------------------------------------------------------------------

interface RegistrationInput {
  first_name: string;
  surname: string;
  email: string;
  phone: string;
  kingschat_username: string;
  country: string;
  zone_id: string;
  designation: string;
  title: string;
  age_range: string;
  guardian_email: string | null;
  guardian_phone: string | null;
  consent_acknowledged: boolean;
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

function validateRegistration(
  raw: unknown,
): { ok: true; value: RegistrationInput } | { ok: false; errors: string[] } {
  const errors: string[] = [];
  const body = (raw ?? {}) as Record<string, unknown>;

  const first_name = str(body.first_name);
  const surname = str(body.surname);
  const email = str(body.email);
  const phone = str(body.phone);
  const kingschat_username = str(body.kingschat_username).replace(/^@+/, "");
  const country = str(body.country);
  const zone_id = str(body.zone_id);
  const designation = str(body.designation);
  const title = str(body.title);
  const age_range = str(body.age_range);
  const guardian_email = str(body.guardian_email);
  const guardian_phone = str(body.guardian_phone);
  const consent_acknowledged = body.consent_acknowledged === true;

  if (!first_name || first_name.length > 60) {
    errors.push("Name is required.");
  }

  if (!surname || surname.length > 60) {
    errors.push("Surname is required.");
  }

  if (!isValidEmail(email)) {
    errors.push("A valid email address is required.");
  }

  if (!isValidPhone(phone)) {
    errors.push("A valid phone number is required.");
  }

  if (!kingschat_username || kingschat_username.length > 51) {
    errors.push("A valid KingsChat username is required.");
  }

  if (!country || country.length > 80) {
    errors.push("Country is required.");
  }

  if (!UUID_RE.test(zone_id)) {
    errors.push("A valid zone is required.");
  }

  if (!(DESIGNATIONS as readonly string[]).includes(designation)) {
    errors.push("A valid designation is required.");
  }

  if (!(TITLES as readonly string[]).includes(title)) {
    errors.push("A valid title is required.");
  }

  if (!(AGE_RANGES as readonly string[]).includes(age_range)) {
    errors.push("A valid age range is required.");
  }

  if (isMinor(age_range)) {
    if (!isValidEmail(guardian_email)) {
      errors.push("A parent or guardian email is required.");
    }

    if (!isValidPhone(guardian_phone)) {
      errors.push("A parent or guardian phone number is required.");
    }

    if (!consent_acknowledged) {
      errors.push("Parent or guardian consent is required.");
    }
  }

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    value: {
      first_name,
      surname,
      email,
      phone,
      kingschat_username,
      country,
      zone_id,
      designation,
      title,
      age_range,
      guardian_email: guardian_email || null,
      guardian_phone: guardian_phone || null,
      consent_acknowledged: isMinor(age_range)
        ? true
        : consent_acknowledged,
    },
  };
}

// ------------------------------------------------------------------
// Brevo email helpers
// ------------------------------------------------------------------

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// ------------------------------------------------------------------
// Registration confirmation email
// ------------------------------------------------------------------

function registrationConfirmationEmail(data: {
  firstName: string;
  surname: string;
  title: string;
  zoneName: string;
  handbookUrl: string;
}) {
  const title = escapeHtml(data.title || "Esteemed");
  const name = escapeHtml(
    `${data.firstName} ${data.surname}`.trim(),
  );

  const homeLink = SITE_URL
    ? `${SITE_URL.replace(/\/+$/, "")}/`
    : "";

  // Use the confirmed public logo URL.
  // This avoids depending on SITE_URL or a redirect from the root domain.
  const logoUrl = "https://www.ityplc.org/logo.png";

  const registerLink = SITE_URL
    ? `${SITE_URL.replace(/\/+$/, "")}/register`
    : "";

  const handbookUrl = data.handbookUrl;

  const subject =
    "Congratulations! Your ITPLC 2027 registration has been received";

  const text = [
    `Dear Esteemed ${data.title || "Esteemed"} ${data.firstName} ${data.surname}`.trim(),
    "",
    "Congratulations! Your registration for the International Teens Pastors and Leaders Conference (ITPLC) 2027 has been successfully received!",
    "",
    "We are excited to have you join this special gathering of young leaders from across the Loveworld Nation as we come together for a remarkable time of divine instruction, impartation, fellowship and strategic empowerment for greater impact in the new ministry year.",
    "",
    "Under the leadership and vision of our dear Man of God, Rev. Dr. Chris Oyakhilome DSc. DSc. DD, we anticipate an extraordinary experience that will usher us into greater dimensions of grace, effectiveness and accomplishments in the work of the ministry.",
    "",
    "CONFERENCE DETAILS",
    "Date: 7th – 10th January, 2027",
    "Venue: Loveworld City, Asese.",
    "",
    "IMPORTANT REGISTRATION INFORMATION",
    "Please note that payment for your conference registration will be made through your Zone. Kindly liaise with your Zonal Manager for payment details and further instructions.",
    "This email confirms receipt of your registration only; it does not confirm payment or issue a QR code. Your QR code will be sent after the Super Admin verifies and confirms the payment submitted by your Zone.",
    "",
    "We encourage you to begin preparing your heart through prayer and high expectations for all that the Spirit of God has in store for us.",
    "",
    "Get ready for a glorious time of refreshing, impartation and divine direction as we receive extraordinary strategies to advance the work of the Teens & Youth Ministry and impact more lives with the Gospel!",
    "",
    "ITPLC 10th Edition– Equipping Teenagers and Youth for the End-Time Harvest!",
    "",
    "We look forward to welcoming you to Loveworld City, Asese, for an unforgettable conference experience.",
    "",
    "With love and anticipation,",
    "ITPLC 2027 Organising Team",
    "",
    homeLink ? `Website: ${homeLink}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  const html = `<!doctype html>
<html>
  <head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>ITPLC 2027 Registration Confirmation</title>
  </head>

  <body style="margin:0;padding:0;background-color:#f4f6fb;font-family:Arial,Helvetica,sans-serif;color:#14172b;">

    <table
      role="presentation"
      width="100%"
      cellpadding="0"
      cellspacing="0"
      border="0"
      style="background-color:#f4f6fb;padding:32px 12px;"
    >
      <tr>
        <td align="center">

          <table
            role="presentation"
            width="100%"
            cellpadding="0"
            cellspacing="0"
            border="0"
            style="max-width:560px;background-color:#ffffff;border-radius:16px;overflow:hidden;border:1px solid rgba(20,23,43,0.1);"
          >

            <!-- Email Header -->
            <tr>
              <td
                style="background-color:#3340f5;padding:24px 32px;"
                bgcolor="#3340f5"
              >
                <table
                  role="presentation"
                  cellpadding="0"
                  cellspacing="0"
                  border="0"
                >
                  <tr>

                    <td
                      valign="middle"
                      align="center"
                      style="padding:0 18px 0 0;"
                    >
                      <img
                        src="${logoUrl}"
                        alt="ITPLC 2027 Logo"
                        width="88"
                        border="0"
                        style="display:block;width:88px;max-width:88px;height:auto;border:0;outline:none;text-decoration:none;-ms-interpolation-mode:bicubic;"
                      />
                    </td>

                    <td valign="middle">
                      <p
                        style="margin:0;color:#ffffff;font-size:26px;line-height:1.2;font-weight:bold;letter-spacing:-0.02em;"
                      >
                        ITPLC 2027
                      </p>
                    </td>

                  </tr>
                </table>
              </td>
            </tr>

            <!-- Email Body -->
            <tr>
              <td style="padding:32px;">

                <p style="margin:0 0 16px;font-size:16px;line-height:1.6;">
                  Dear Esteemed ${title} ${name},
                </p>

                <p style="margin:0 0 16px;font-size:16px;line-height:1.6;">
                  <strong>
                    Congratulations! Your registration for the International Teens Pastors and Leaders Conference (ITPLC) 2027 has been successfully received!
                  </strong>
                </p>

                <p style="margin:0 0 16px;font-size:16px;line-height:1.6;">
                  We are excited to have you join this special gathering of young leaders from across the Loveworld Nation as we come together for a remarkable time of divine instruction, impartation, fellowship and strategic empowerment for greater impact in the new ministry year.
                </p>

                <p style="margin:0 0 16px;font-size:16px;line-height:1.6;">
                  Under the leadership and vision of our dear Man of God,
                  <strong>Rev. Dr. Chris Oyakhilome DSc. DSc. DD</strong>,
                  we anticipate an extraordinary experience that will usher us into greater dimensions of grace, effectiveness and accomplishments in the work of the ministry.
                </p>

                <!-- Conference Details -->
                <table
                  role="presentation"
                  width="100%"
                  cellpadding="0"
                  cellspacing="0"
                  border="0"
                  style="margin:0 0 20px;"
                >
                  <tr>
                    <td style="padding:16px 18px;background-color:#f1f3f9;border-radius:12px;">

                      <p style="margin:0 0 8px;font-size:13px;color:#565b78;text-transform:uppercase;letter-spacing:0.06em;font-weight:bold;">
                        Conference Details
                      </p>

                      <p style="margin:0 0 4px;font-size:15px;line-height:1.5;">
                        <strong>Date:</strong> 7th – 10th January, 2027
                      </p>

                      <p style="margin:0;font-size:15px;line-height:1.5;">
                        <strong>Venue:</strong> Loveworld City, Asese.
                      </p>

                    </td>
                  </tr>
                </table>

                <p style="margin:0 0 8px;font-size:13px;color:#565b78;text-transform:uppercase;letter-spacing:0.06em;font-weight:bold;">
                  Important Registration Information
                </p>

                <p style="margin:0 0 16px;font-size:16px;line-height:1.6;">
                  Please note that payment for your conference registration will be made through your Zone. Kindly liaise with your Zonal Manager for payment details and further instructions.
                </p>

                <p style="margin:0 0 16px;font-size:16px;line-height:1.6;">
                  <strong>This email confirms receipt of your registration only.</strong>
                  It does not confirm payment or issue a QR code. Your QR code will be sent after the Super Admin verifies and confirms the payment submitted by your Zone.
                </p>

                <p style="margin:0 0 16px;font-size:16px;line-height:1.6;">
                  We encourage you to begin preparing your heart through prayer and high expectations for all that the Spirit of God has in store for us.
                </p>

                <p style="margin:0 0 16px;font-size:16px;line-height:1.6;">
                  Get ready for a glorious time of refreshing, impartation and divine direction as we receive extraordinary strategies to advance the work of the Teens &amp; Youth Ministry and impact more lives with the Gospel!
                </p>

                <p style="margin:0 0 16px;font-size:16px;line-height:1.6;">
                  <strong>
                    ITPLC 10th Edition– Equipping Teenagers and Youth for the End-Time Harvest!
                  </strong>
                </p>

                <p style="margin:0 0 24px;font-size:16px;line-height:1.6;">
                  We look forward to welcoming you to Loveworld City, Asese, for an unforgettable conference experience.
                </p>

                <p style="margin:0 0 4px;font-size:16px;line-height:1.6;">
                  With love and anticipation,
                </p>

                <p style="margin:0 0 24px;font-size:16px;line-height:1.6;">
                  <strong>ITPLC 2027 Organising Team</strong>
                </p>

                <!-- Handbook and Registration Buttons -->
                ${
                  handbookUrl
                    ? `<a
                        href="${handbookUrl}"
                        style="display:inline-block;background-color:#3340f5;color:#ffffff;text-decoration:none;font-size:15px;font-weight:bold;padding:14px 24px;border-radius:999px;margin:0 8px 8px 0;"
                      >Download your Delegate Handbook</a>`
                    : ""
                }

                ${
                  registerLink
                    ? `<a
                        href="${registerLink}"
                        style="display:inline-block;background-color:#ffffff;color:#3340f5;text-decoration:none;font-size:15px;font-weight:bold;padding:14px 24px;border-radius:999px;border:1px solid #3340f5;"
                      >Register another person</a>`
                    : ""
                }

              </td>
            </tr>

            <!-- Footer -->
            <tr>
              <td style="padding:20px 32px;border-top:1px solid rgba(20,23,43,0.1);">
                <p style="margin:0;font-size:12px;color:#565b78;">
                  © ITPLC 2027. All rights reserved.
                </p>
              </td>
            </tr>

          </table>

        </td>
      </tr>
    </table>

  </body>
</html>`;

  return { subject, text, html };
}

// ------------------------------------------------------------------
// Handler
// ------------------------------------------------------------------

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin");

  const respond = (body: unknown, status = 200) =>
    jsonResponse(body, status, origin);

  if (req.method === "OPTIONS") {
    return preflightResponse(origin);
  }

  if (req.method !== "POST") {
    return respond({ error: "Method not allowed." }, 405);
  }

  // Read body (bounded).
  let raw: unknown;

  try {
    const text = await req.text();

    if (text.length > MAX_BODY_BYTES) {
      return respond({ error: "Request too large." }, 413);
    }

    raw = JSON.parse(text);
  } catch {
    return respond({ error: "Invalid JSON body." }, 400);
  }

  const body = (raw ?? {}) as Record<string, unknown>;

  // Honeypot: pretend success, save nothing.
  if (typeof body.website === "string" && body.website.trim() !== "") {
    return respond({ ok: true, emailSent: false });
  }

  // Validate.
  const validation = validateRegistration(body);

  if (!validation.ok) {
    return respond(
      { error: "validation_failed", errors: validation.errors },
      422,
    );
  }

  const input = validation.value;

  // Admin client (service role; RLS bypassed, DB constraints still enforced).
  const url = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

  if (!url || !serviceKey) {
    console.error(
      "[register] Missing SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY",
    );
    return respond({ error: "insert_failed" }, 500);
  }

  const admin = createClient(url, serviceKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  // Resolve the zone (must exist and be active).
  const { data: zone } = await admin
    .from("zones")
    .select("id, name")
    .eq("id", input.zone_id)
    .eq("is_active", true)
    .maybeSingle();

  if (!zone) {
    return respond(
      {
        error: "validation_failed",
        errors: ["Unknown or inactive zone."],
      },
      422,
    );
  }

  // Insert registration.
  const { data: inserted, error: insertError } = await admin
    .from("registrations")
    .insert({
      first_name: input.first_name,
      surname: input.surname,
      email: input.email,
      phone: input.phone,
      kingschat_username: input.kingschat_username,
      country: input.country,
      zone_id: input.zone_id,
      designation: input.designation,
      title: input.title,
      age_group: input.age_range,
      guardian_email: input.guardian_email,
      guardian_phone: input.guardian_phone,
      consent_acknowledged: input.consent_acknowledged,
      registration_source: "public",
      payment_status: "unpaid",
    })
    .select("id")
    .single();

  if (insertError || !inserted) {
    console.error(
      "[register] insert failed:",
      insertError?.code,
      insertError?.message,
    );

    const code = insertError?.code;

    if (code === "23505") {
      return respond(
        {
          error: "duplicate",
          message:
            "A registration with this email address or KingsChat handle already exists.",
        },
        422,
      );
    }

    if (
      code === "23503" ||
      code === "23514" ||
      code === "23502" ||
      code === "22P02"
    ) {
      return respond(
        {
          error: "validation_failed",
          errors: ["Some details were not accepted."],
        },
        422,
      );
    }

    return respond({ error: "insert_failed" }, 500);
  }

  // Confirmation email (best-effort) + handbook access token.
  const handbookToken = await issueHandbookToken(inserted.id);

  let emailSent = false;
  let emailError: string | undefined;

  if (input.email) {
    const handbookUrl =
      handbookToken && SITE_URL
        ? `${SITE_URL.replace(/\/+$/, "")}/about?handbookToken=${handbookToken}`
        : "";

    const tpl = registrationConfirmationEmail({
      firstName: input.first_name,
      surname: input.surname,
      title: input.title,
      zoneName: zone.name,
      handbookUrl,
    });

    const result = await sendBrevo(
      [
        {
          email: input.email,
          name: `${input.first_name} ${input.surname}`.trim(),
        },
      ],
      tpl.subject,
      tpl.html,
      tpl.text,
    );

    emailSent = result.ok;
    emailError = result.error;

    if (
      result.ok &&
      input.guardian_email &&
      input.guardian_email !== input.email
    ) {
      await sendBrevo(
        [{ email: input.guardian_email }],
        tpl.subject,
        tpl.html,
        tpl.text,
      );
    }
  }

  return respond(
    {
      ok: true,
      id: inserted.id,
      emailSent,
      emailError,
      handbookToken,
    },
    201,
  );
});
