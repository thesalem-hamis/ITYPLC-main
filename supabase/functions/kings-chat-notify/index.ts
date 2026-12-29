
import { createClient } from "npm:@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const KINGSPASS_EVENT_TOKEN = Deno.env.get("KINGSPASS_EVENT_TOKEN")!;
const KINGSPASS_BASE_URL =
  Deno.env.get("KINGSPASS_BASE_URL") || "https://kingspass.org";
const SITE_URL = Deno.env.get("SITE_URL");

const supabase = createClient(
  SUPABASE_URL,
  SUPABASE_SERVICE_ROLE_KEY,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  },
);

const corsHeaders = {
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
};

const TICKET_MAP: Record<string, number> = {
  "Zonal Manager": 2640,
  "Teens Church Pastor": 2641,
  "Teens Church Coordinator": 2642,
  "TeeVo Club President": 2643,
  "Royalties Fellowship Leader": 2644,
  "Cell Leader": 2645,
  "Nominated Delegates & Others": 2646,
  "Group Pastor": 2670,
  "Youth Church Pastor": 2671,
  "Youth Church Coordinator": 2672,
  "Loveworld Graduate Network Coordinator/Leader": 2673,
  "Inner City Missions for Youth Coordinator/Leader": 2674,
  "International Delegate TeeVo Club President": 2675,
  "TeeVo Club Leader/Executive": 2676,
  "International Delegate TeeVo Club Leader/Executive": 2677,
  "International Delegate Royalties Fellowship Leader": 2678,
  "International Delegate Cell Leader": 2679,
  "International Delegate Nominee": 2680,
};

type Registration = {
  id: string;
  first_name: string;
  surname: string;
  title: string | null;
  country: string | null;
  kingschat_username: string | null;
  designation: string | null;
  zone_id: string;
  payment_status: string;
  kingspass_status: string;
  kingspass_ticket_category: string | null;
  kingspass_ticket_id: string | null;
  kingspass_colour_scheme: unknown;
  kingspass_eligible: boolean;
  zones?: {
    name: string;
  } | null;
};

type NotificationRecord = {
  id: string;
  registration_id: string;
  ticket_id: string | null;
  kcusername: string;
  status: string;
  attempt_number: number;
};

function jsonResponse(
  body: unknown,
  status = 200,
  origin?: string | null,
) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
      ...(origin ? { "Access-Control-Allow-Origin": origin } : {}),
    },
  });
}

function buildColourMessage(
  designation: string,
  colourScheme: unknown,
) {
  const colours = Array.isArray(colourScheme)
    ? colourScheme.filter((item) => typeof item === "string")
    : typeof colourScheme === "string"
    ? [colourScheme]
    : [];

  const colourText = colours.length
    ? colours.join(", ")
    : "your assigned colour category";

  return [
    "INTERNATIONAL TEENS/YOUTH PASTORS AND LEADERS CONFERENCE 2027",
    "",
    "Dear Delegate,",
    "",
    "Your King's Pass registration has been processed successfully.",
    "",
    `Designation: ${designation}`,
    `Assigned Colour Scheme: ${colourText}`,
    "",
    "Please retain this notification as a reference for your conference registration and assigned colour category.",
    "",
    "We look forward to welcoming you to ITYPLC 2027.",
    "",
    "Thank you.",
  ].join("\n");
}

async function kingspassRequest(
  endpoint: string,
  body: Record<string, unknown>,
) {
  const response = await fetch(
    `${KINGSPASS_BASE_URL}${endpoint}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-EVENT-TOKEN": KINGSPASS_EVENT_TOKEN,
        "Accept": "application/json",
      },
      body: JSON.stringify(body),
    },
  );

  const responseText = await response.text();

  let data: unknown;

  try {
    data = responseText ? JSON.parse(responseText) : {};
  } catch {
    data = { raw_response: responseText };
  }

  return {
    ok: response.ok,
    status: response.status,
    data,
  };
}

function isSuccessfulApiResponse(result: {
  ok: boolean;
  data: unknown;
}) {
  if (!result.ok) return false;

  if (
    result.data &&
    typeof result.data === "object" &&
    "success" in result.data
  ) {
    return (result.data as { success: unknown }).success === true;
  }

  return true;
}

Deno.serve(async (req) => {
  const origin = req.headers.get("origin");

  const isAllowedOrigin = !SITE_URL || !origin || origin === SITE_URL || /^https?:\/\/localhost(:\d+)?$/.test(origin);

  if (req.method === "OPTIONS") {
    if (!isAllowedOrigin) {
      return new Response("Forbidden origin", { status: 403 });
    }

    return new Response("ok", {
      headers: {
        ...corsHeaders,
        ...(origin ? { "Access-Control-Allow-Origin": origin } : {}),
      },
    });
  }

  if (req.method !== "POST") {
    return jsonResponse(
      { success: false, message: "Method not allowed." },
      405,
      origin,
    );
  }

  if (!isAllowedOrigin) {
    return jsonResponse(
      { success: false, message: "Origin not allowed." },
      403,
      origin,
    );
  }

  if (
    !SUPABASE_URL ||
    !SUPABASE_SERVICE_ROLE_KEY ||
    !KINGSPASS_EVENT_TOKEN
  ) {
    return jsonResponse(
      { success: false, message: "Required server configuration is missing." },
      500,
      origin,
    );
  }

  try {
    const authorization = req.headers.get("Authorization");

    if (!authorization) {
      return jsonResponse(
        { success: false, message: "Authentication required." },
        401,
        origin,
      );
    }

    const userClient = createClient(
      SUPABASE_URL,
      Deno.env.get("SUPABASE_ANON_KEY") || "",
      {
        global: {
          headers: { Authorization: authorization },
        },
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      },
    );

    const {
      data: { user },
      error: authError,
    } = await userClient.auth.getUser();

    if (authError || !user) {
      return jsonResponse(
        { success: false, message: "Invalid or expired session." },
        401,
        origin,
      );
    }

    const { data: profile, error: profileError } = await supabase
      .from("user_profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (
      profileError ||
      profile?.role !== "hq_admin"
    ) {
      return jsonResponse(
        { success: false, message: "HQ administrator access required." },
        403,
        origin,
      );
    }

    const requestBody = await req.json();

    const registrationIds: string[] = Array.isArray(
      requestBody.registrationIds,
    )
      ? [...new Set(
          requestBody.registrationIds.filter(
            (id: unknown) =>
              typeof id === "string" &&
              id.trim().length > 0,
          ),
        )]
      : [];

    if (!registrationIds.length) {
      return jsonResponse(
        {
          success: false,
          message: "Provide at least one registration ID.",
        },
        400,
        origin,
      );
    }

    const { data: registrations, error: registrationError } =
      await supabase
        .from("registrations")
        .select(`
          id,
          first_name,
          surname,
          title,
          country,
          kingschat_username,
          designation,
          zone_id,
          payment_status,
          kingspass_status,
          kingspass_ticket_category,
          kingspass_ticket_id,
          kingspass_colour_scheme,
          kingspass_eligible,
          zones:zone_id (
            name
          )
        `)
        .in("id", registrationIds)
        .eq("payment_status", "paid")
        .eq("kingspass_eligible", true);

    if (registrationError) {
      throw new Error(
        `Could not load registrations: ${registrationError.message}`,
      );
    }

    const selected = (registrations || []) as Registration[];

    if (!selected.length) {
      return jsonResponse(
        {
          success: true,
          total: 0,
          message: "No selected registrations are both paid and King's Pass eligible.",
          results: [],
        },
        200,
        origin,
      );
    }

    const results: Record<string, unknown>[] = [];
    const notificationGroups = new Map<
      string,
      {
        ticketId: number;
        message: string;
        registrationIds: string[];
        usernames: string[];
      }
    >();

    let registered = 0;
    let failed = 0;
    let skipped = 0;

    for (const registration of selected) {
      let username: string | null = null
      let status: 'attendee_registered' | 'skipped' | 'failed' | 'unknown' = 'skipped'
      let reason: string | null = null
      let ticketIdValue: number | undefined

      try {
        username = registration.kingschat_username?.trim() || null
        const category = registration.kingspass_ticket_category?.trim() || null
        ticketIdValue = category ? TICKET_MAP[category] : undefined

        if (
          !username ||
          !category ||
          !ticketIdValue ||
          !registration.first_name ||
          !registration.surname ||
          !registration.zones?.name
        ) {
          skipped++
          status = 'skipped'
          reason = 'Missing username, designation, ticket mapping, or zone name.'
        } else {
          const { data: previousRecords, error: historyError } =
            await supabase
              .from('kings_chat_notifications')
              .select('id, registration_id, ticket_id, kcusername, status, attempt_number')
              .eq('registration_id', registration.id)
              .order('created_at', { ascending: false })
              .limit(1)

          if (historyError) {
            skipped++
            status = 'skipped'
            reason = `History check failed: ${historyError.message}`
          } else {
            const previous = previousRecords?.[0] as
              | NotificationRecord
              | undefined

            if (
              previous &&
              [
                'accepted',
                'delivered',
                'sending',
                'pending',
                'unknown',
              ].includes(previous.status)
            ) {
              skipped++
              status = 'skipped'
              reason = `Previous attempt is ${previous.status}.`
            } else {
              const { data: history, error: insertError } =
                await supabase
                  .from('kings_chat_notifications')
                  .insert({
                    registration_id: registration.id,
                    ticket_id: String(ticketIdValue),
                    kcusername: username,
                    message: buildColourMessage(
                      category,
                      registration.kingspass_colour_scheme,
                    ),
                    status: 'pending',
                    attempt_number: (previous?.attempt_number || 0) + 1,
                  })
                  .select('id')
                  .single()

              if (insertError || !history) {
                skipped++
                status = 'skipped'
                reason = `Could not create notification history: ${insertError?.message || 'Unknown error'}`
              } else {
                try {
                  const attendeeResult = await kingspassRequest(
                    '/api/public/attendeewithkcusername',
                    {
                      title: registration.title || '',
                      firstname: registration.first_name,
                      lastname: registration.surname,
                      kcusername: username,
                      country: registration.country || '',
                      zone: registration.zones.name,
                      church: '',
                      ticket_id: ticketIdValue,
                    },
                  )

                  if (!isSuccessfulApiResponse(attendeeResult)) {
                    await supabase
                      .from('kings_chat_notifications')
                      .update({
                        status: attendeeResult.status >= 500 ? 'unknown' : 'failed',
                        error_message: "King's Pass attendee registration was not confirmed.",
                        error_code: String(attendeeResult.status),
                        api_response: attendeeResult.data,
                        updated_at: new Date().toISOString(),
                      })
                      .eq('id', history.id)

                    failed++
                    status = 'failed'
                    reason = "King's Pass attendee registration was not confirmed."
                  } else {
                    registered++
                    status = 'attendee_registered'
                    reason = null

                    const groupKey = String(ticketIdValue)
                    const existingGroup = notificationGroups.get(groupKey)

                    if (existingGroup) {
                      existingGroup.registrationIds.push(registration.id)
                      existingGroup.usernames.push(username!)
                    } else {
                      notificationGroups.set(groupKey, {
                        ticketId: ticketIdValue,
                        message: buildColourMessage(
                          category,
                          registration.kingspass_colour_scheme,
                        ),
                        registrationIds: [registration.id],
                        usernames: [username!],
                      })
                    }

                    await supabase
                      .from('kings_chat_notifications')
                      .update({
                        status: 'attendee_registered',
                        api_response: attendeeResult.data,
                        updated_at: new Date().toISOString(),
                      })
                      .eq('id', history.id)
                  }
                } catch (error) {
                  const message = error instanceof Error
                    ? error.message
                    : 'Unknown request error'

                  await supabase
                    .from('kings_chat_notifications')
                    .update({
                      status: 'unknown',
                      error_message: message,
                      updated_at: new Date().toISOString(),
                    })
                    .eq('id', history.id)

                  failed++
                  status = 'unknown'
                  reason = message
                }
              }
            }
          }
        }
      } catch (error) {
        skipped++
        status = 'skipped'
        reason = error instanceof Error ? error.message : 'Unexpected error'
      }

      results.push({
        registration_id: registration.id,
        username,
        status,
        ticket_id: ticketIdValue,
        reason,
        first_name: registration.first_name,
        surname: registration.surname,
        designation: registration.designation,
        zone_name: registration.zones?.name || null,
      })
    }

    let notificationsAccepted = 0;
    let notificationFailures = 0;

    for (const group of notificationGroups.values()) {
      const linkedRecords = await supabase
        .from("kings_chat_notifications")
        .select("id, registration_id")
        .in("registration_id", group.registrationIds)
        .eq("status", "attendee_registered");

      if (linkedRecords.error) {
        notificationFailures += group.registrationIds.length;
        continue;
      }

      try {
        const notificationResult = await kingspassRequest(
          "/api/public/notifications",
          {
            message: group.message,
            ticket_id: group.ticketId,
          },
        );

        const accepted = isSuccessfulApiResponse(notificationResult);

        if (accepted) {
          notificationsAccepted += group.registrationIds.length;

          await supabase
            .from("kings_chat_notifications")
            .update({
              status: "accepted",
              sent_at: new Date().toISOString(),
              api_response: notificationResult.data,
              error_message: null,
              error_code: null,
              updated_at: new Date().toISOString(),
            })
            .in(
              "id",
              (linkedRecords.data || []).map((record) => record.id),
            );
        } else {
          notificationFailures += group.registrationIds.length;

          await supabase
            .from("kings_chat_notifications")
            .update({
              status: notificationResult.status >= 500
                ? "unknown"
                : "failed",
              error_message: "King's Pass did not confirm notification acceptance.",
              error_code: String(notificationResult.status),
              api_response: notificationResult.data,
              updated_at: new Date().toISOString(),
            })
            .in(
              "id",
              (linkedRecords.data || []).map((record) => record.id),
            );
        }
      } catch (error) {
        notificationFailures += group.registrationIds.length;

        await supabase
          .from("kings_chat_notifications")
          .update({
            status: "unknown",
            error_message: error instanceof Error
              ? error.message
              : "Notification request outcome is unknown.",
            updated_at: new Date().toISOString(),
          })
          .in(
            "id",
            (linkedRecords.data || []).map((record) => record.id),
          );
      }
    }

    return jsonResponse(
      {
        success: true,
        total: selected.length,
        registered,
        failed,
        skipped,
        custom_notifications_accepted: notificationsAccepted,
        custom_notification_failures: notificationFailures,
        results,
        message:
          "Processing completed. Accepted means King's Pass accepted the API request; it does not independently confirm delivery to a delegate's device.",
      },
      200,
      origin,
    );
  } catch (error) {
    console.error("King's Pass processing error:", error);

    return jsonResponse(
      {
        success: false,
        message: error instanceof Error
          ? error.message
          : "An unexpected error occurred.",
      },
      500,
      origin,
    );
  }
});
