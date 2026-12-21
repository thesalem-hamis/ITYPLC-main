import { createClient } from 'npm:@supabase/supabase-js@2'
import QRCode from 'npm:qrcode@1.5.4'

async function sendBrevo(
  to: { email: string; name?: string }[],
  subject: string,
  html: string,
  text: string,
  attachments?: { name: string; content: string; contentId?: string }[],
  tags: string[] = ['itplc-2027', 'registration-confirmation'],
): Promise<{ ok: boolean; error?: string }> {
  const apiKey = Deno.env.get('BREVO_API_KEY')?.trim()
  const senderEmail = Deno.env.get('BREVO_SENDER_EMAIL')?.trim()
  const senderName = Deno.env.get('BREVO_SENDER_NAME')?.trim() || 'ITPLC 2027'

  if (!apiKey || !senderEmail) {
    const missing = [!apiKey && 'BREVO_API_KEY', !senderEmail && 'BREVO_SENDER_EMAIL'].filter(Boolean).join(', ')
    console.error(`[brevo] Missing ${missing}`)
    return { ok: false, error: `Email service not configured (missing ${missing}).` }
  }

  try {
    const response = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'api-key': apiKey,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        sender: { email: senderEmail, name: senderName },
        to,
        subject,
        htmlContent: html,
        textContent: text,
        replyTo: { email: senderEmail, name: senderName },
        tags,
        ...(attachments?.length ? { attachment: attachments } : {}),
      }),
    })

    if (!response.ok) {
      const detail = await response.text().catch(() => '')
      let message = detail.slice(0, 300)
      try {
        const parsed = JSON.parse(detail) as { message?: string; code?: string }
        message = parsed.message || parsed.code || message
      } catch {
        // Keep the bounded response body for diagnostics when Brevo returns non-JSON.
      }
      console.error(`[brevo] Failed (${response.status}): ${detail.slice(0, 400)}`)
      return { ok: false, error: `Brevo ${response.status}: ${message}` }
    }

    return { ok: true }
  } catch (error) {
    console.error('[brevo] Network error:', error)
    return { ok: false, error: 'Could not reach the email service.' }
  }
}

const SITE_URL = Deno.env.get('SITE_URL')?.trim().replace(/\/+$/, '')
const CORS_ORIGINS = [SITE_URL, 'http://localhost:5173', 'http://127.0.0.1:5173'].filter(
  (value): value is string => Boolean(value),
)
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const MAX_BODY_BYTES = 24_000

interface Ticket {
  registration_id: string
  ticket_token: string
  email: string | null
  first_name: string
  surname: string
  title: string | null
  zone_name: string
}

function headers(origin: string | null): Record<string, string> {
  const allowed = origin && CORS_ORIGINS.includes(origin) ? origin : null
  return {
    ...(allowed ? { 'Access-Control-Allow-Origin': allowed } : {}),
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  }
}

function respond(body: unknown, status: number, origin: string | null): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...headers(origin), 'Content-Type': 'application/json' },
  })
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function getAdminClient() {
  const url = Deno.env.get('SUPABASE_URL')
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (!url || !key) throw new Error('Payment workflow is not configured.')
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
}

async function getActor(req: Request) {
  const url = Deno.env.get('SUPABASE_URL')
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY')
  const authorization = req.headers.get('authorization')
  if (!url || !anonKey || !authorization) throw new Error('Sign in to continue.')

  const client = createClient(url, anonKey, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  })
  const { data, error } = await client.auth.getUser()
  if (error || !data.user) throw new Error('Your session is invalid or expired.')
  return data.user
}

function checkedString(value: unknown, name: string, maxLength: number): string {
  if (typeof value !== 'string' || value.trim().length === 0 || value.length > maxLength) {
    throw new Error(`A valid ${name} is required.`)
  }
  return value.trim()
}

async function confirmTicketEmail(admin: ReturnType<typeof getAdminClient>, ticket: Ticket) {
  const name = `${ticket.first_name} ${ticket.surname}`.trim()
  const url = SITE_URL ? `${SITE_URL}/ticket/${encodeURIComponent(ticket.ticket_token)}` : null
  if (!ticket.email) return { ok: false, error: 'No participant email address is recorded.' }
  if (!url) return { ok: false, error: 'SITE_URL is not configured; ticket verification link is unavailable.' }

  const ticketUrl = escapeHtml(url)
  const qrDataUrl = await QRCode.toDataURL(url, { errorCorrectionLevel: 'M', margin: 1, width: 360 })
  const content = qrDataUrl.split(',')[1]
  if (!content) throw new Error('QR image could not be generated.')
  const result = await sendBrevo(
    [{ email: ticket.email, name }],
    'Congratulations! Your Payment Has Been Confirmed!',
    `<!doctype html><html><body style="font-family:Arial,sans-serif;color:#14172b"><h1>Congratulations! Your Payment Has Been Confirmed!</h1><p>Your registration payment for <strong>ITYPLC 2027</strong> has been successfully received. Thank you for completing your registration!</p><p>Get ready for an extraordinary experience of divine instruction, spiritual impartation, fellowship and increased capacity for greater impact.</p><h2>Conference Details</h2><p><strong>Date:</strong> 7th – 10th January, 2027<br /><strong>Venue:</strong> Loveworld City, Asese.</p><p><em>Your KingsPass Ticket:</em> Your KingsPass ticket will be sent to you ahead of the conference. Kindly keep an eye on your email for further communication. Meanwhile, start preparing with great expectations for all that the Spirit of God has in store for us.</p><p>We look forward to welcoming you!</p><p>Your registration QR code is attached. You can also view your ticket at <a href="${ticketUrl}">your secure ticket page</a>.</p><p>ITYPLC 2027 Organising Team</p></body></html>`,
    `Congratulations! Your Payment Has Been Confirmed!\n\nYour registration payment for ITYPLC 2027 has been successfully received. Thank you for completing your registration!\n\nGet ready for an extraordinary experience of divine instruction, spiritual impartation, fellowship and increased capacity for greater impact.\n\nConference Details\nDate: 7th – 10th January, 2027\nVenue: Loveworld City, Asese.\n\nYour KingsPass Ticket: Your KingsPass ticket will be sent to you ahead of the conference. Kindly keep an eye on your email for further communication. Meanwhile, start preparing with great expectations for all that the Spirit of God has in store for us.\n\nWe look forward to welcoming you!\n\nYour registration QR code is attached. Ticket verification page: ${url}\n\nITYPLC 2027 Organising Team`,
    [{ name: 'ITPLC-2027-ticket-QR.png', content, contentId: 'itplc-ticket-qr' }],
    ['itplc-2027', 'payment-confirmed', 'ticket-issued'],
  )

  if (result.ok) {
    const { error } = await admin.from('registration_tickets').update({ email_sent_at: new Date().toISOString(), email_error: null }).eq('registration_id', ticket.registration_id)
    if (error) return { ok: false, error: 'Email sent but ticket delivery status could not be recorded.' }
  } else {
    const { error } = await admin.from('registration_tickets').update({ email_error: result.error ?? 'Email delivery failed.' }).eq('registration_id', ticket.registration_id)
    if (error) console.error('[payment-workflow] Could not record ticket email failure:', error.message)
  }

  return result
}

async function trackConfirmationEmail(
  admin: ReturnType<typeof getAdminClient>,
  submissionId: string,
  ticket: Ticket,
  result: { ok: boolean; error?: string },
) {
  const { error } = await admin
    .from('payment_submission_participants')
    .update({
      confirmed_email_sent_at: result.ok ? new Date().toISOString() : null,
      confirmed_email_error: result.ok ? null : result.error ?? 'Email delivery failed.',
    })
    .eq('submission_id', submissionId)
    .eq('registration_id', ticket.registration_id)
  if (error) {
    console.error('[payment-workflow] Could not record participant email status:', error.message)
    return false
  }
  return true
}

async function sendPendingEmails(
  admin: ReturnType<typeof getAdminClient>,
  submissionId: string,
  retryOnly = false,
): Promise<number> {
  let itemsQuery = admin
    .from('payment_submission_participants')
    .select('registration_id')
    .eq('submission_id', submissionId)
    .eq('is_active', true)
  if (retryOnly) itemsQuery = itemsQuery.or('submitted_email_error.not.is.null,submitted_email_sent_at.is.null')
  const { data: items, error: itemError } = await itemsQuery
  if (itemError) throw itemError

  const failures: string[] = []
  for (const item of items) {
    const { data: participant, error } = await admin
      .from('registrations')
      .select('id, first_name, surname, email, guardian_email')
      .eq('id', item.registration_id)
      .maybeSingle()
    if (error) throw error

    let result: { ok: boolean; error?: string }
    if (!participant?.email && !participant?.guardian_email) {
      result = { ok: false, error: 'No participant or guardian email address is recorded.' }
    } else {
      const name = `${participant.first_name} ${participant.surname}`.trim()
      const recipients = [participant.email, participant.guardian_email]
        .filter((email, index, list): email is string => Boolean(email) && list.indexOf(email) === index)
        .map((email) => ({ email, name }))
      result = await sendBrevo(
        recipients,
        'Your ITYPLC 2027 Payment Has Been Received',
        `<!doctype html><html><body style="font-family:Arial,sans-serif;color:#14172b"><p>Dear Esteemed Delegate,</p><p>Warm Greetings!</p><p>We are pleased to confirm that your payment for <strong>ITYPLC 2027</strong> has been successfully received. Thank you for completing your registration!</p><p>Your KingsPass ticket will be sent to you shortly. In the meantime, kindly log in to your <strong>KingsPass account</strong> and ensure that your account is verified and your details are correct, to ensure a seamless ticket delivery and access experience - www.kingspass.org</p><p>Should you have any questions or experience any challenges, please reach out to your Zonal Registration/Resolution Representative or contact <strong>@ityplcreg on KingsChat</strong> for assistance.</p><p>We look forward to welcoming you to ITYPLC 2027!</p><p>Warm regards,<br/><em>ITYPLC 2027 Registration Team</em></p></body></html>`,
        `Dear Esteemed Delegate,\n\nWarm Greetings!\n\nWe are pleased to confirm that your payment for ITYPLC 2027 has been successfully received. Thank you for completing your registration!\n\nYour KingsPass ticket will be sent to you shortly. In the meantime, kindly log in to your KingsPass account and ensure that your account is verified and your details are correct, to ensure a seamless ticket delivery and access experience - www.kingspass.org\n\nShould you have any questions or experience any challenges, please reach out to your Zonal Registration/Resolution Representative or contact @ityplcreg on KingsChat for assistance.\n\nWe look forward to welcoming you to ITYPLC 2027!\n\nWarm regards,\nITYPLC 2027 Registration Team`,
        undefined,
        ['itplc-2027', 'payment-submitted'],
      )
    }

    const { error: updateError } = await admin
      .from('payment_submission_participants')
      .update({
        submitted_email_sent_at: result.ok ? new Date().toISOString() : null,
        submitted_email_error: result.ok ? null : result.error ?? 'Email delivery failed.',
      })
      .eq('submission_id', submissionId)
      .eq('registration_id', item.registration_id)
    if (updateError) {
      console.error('[payment-workflow] Could not record submitted email status:', updateError.message)
      failures.push(item.registration_id)
    } else if (!result.ok) {
      failures.push(item.registration_id)
    }
  }

  return failures.length
}

async function sendConfirmedEmails(
  admin: ReturnType<typeof getAdminClient>,
  submissionId: string,
  tickets: Ticket[],
): Promise<number> {
  const failures: string[] = []
  for (const ticket of tickets) {
    let result: { ok: boolean; error?: string }
    try {
      result = await confirmTicketEmail(admin, ticket)
    } catch (error) {
      result = { ok: false, error: error instanceof Error ? error.message : 'Ticket email generation failed.' }
      const { error: ticketError } = await admin
        .from('registration_tickets')
        .update({ email_error: result.error })
        .eq('registration_id', ticket.registration_id)
      if (ticketError) console.error('[payment-workflow] Could not record QR email error:', ticketError.message)
    }
    const tracked = await trackConfirmationEmail(admin, submissionId, ticket, result)
    if (!result.ok || !tracked) failures.push(ticket.registration_id)
  }
  return failures.length
}

async function handleSubmit(admin: ReturnType<typeof getAdminClient>, actorId: string, body: Record<string, unknown>) {
  const { data: profile, error: profileError } = await admin
    .from('user_profiles')
    .select('zone_id')
    .eq('id', actorId)
    .eq('role', 'zone_admin')
    .eq('is_active', true)
    .maybeSingle()
  if (profileError) throw profileError
  if (!profile?.zone_id) throw new Error('Only an active Zone Manager can submit a payment.')

  const evidencePathRaw = body.evidencePath
  let evidencePath: string | null = null
  if (typeof evidencePathRaw === 'string' && evidencePathRaw.trim().length > 0) {
    evidencePath = checkedString(evidencePathRaw, 'payment evidence path', 500)
    const expectedPrefix = `${profile.zone_id}/`
    const paths = evidencePath.startsWith('[') ? JSON.parse(evidencePath) : [evidencePath]
    if (!Array.isArray(paths) || paths.length === 0) {
      throw new Error('A valid payment evidence path is required.')
    }
    for (const p of paths) {
      if (typeof p !== 'string' || !p.startsWith(expectedPrefix) || p.split('/').some((part) => part === '..')) {
        throw new Error('The payment evidence does not belong to your zone.')
      }
    }
  }

  let persisted = false
  try {
    if (!Array.isArray(body.registrationIds) || body.registrationIds.length === 0 || body.registrationIds.length > 500) {
      throw new Error('Select between 1 and 500 participants.')
    }
    const registrationIds = body.registrationIds.map((id) => {
      if (typeof id !== 'string' || !UUID_RE.test(id)) throw new Error('The participant selection is invalid.')
      return id
    })
    const amountReceived = Number(body.amountReceived)
    if (!Number.isFinite(amountReceived) || amountReceived < 0 || amountReceived > 9999999999.99) {
      throw new Error('Enter a valid payment amount.')
    }

    if (evidencePath) {
      const paths = evidencePath.startsWith('[') ? JSON.parse(evidencePath) : [evidencePath]
      for (const p of paths) {
        const separator = p.lastIndexOf('/')
        const folder = p.slice(0, separator)
        const fileName = p.slice(separator + 1)
        const { data: evidence, error: evidenceError } = await admin.storage
          .from('payment-evidence')
          .list(folder, { search: fileName, limit: 10 })
        if (evidenceError) throw evidenceError
        const file = evidence.find((item) => item.name === fileName)
        const fileSize = Number(file?.metadata?.size)
        if (!file || !['application/pdf', 'image/jpeg', 'image/png'].includes(String(file.metadata?.mimetype ?? '')) || !Number.isFinite(fileSize) || fileSize <= 0 || fileSize > 10 * 1024 * 1024) {
          throw new Error('The uploaded proof is missing or is not a supported file.')
        }
      }
    }

    if (body.submissionId !== null && body.submissionId !== undefined && (typeof body.submissionId !== 'string' || !UUID_RE.test(body.submissionId))) {
      throw new Error('The correction submission ID is invalid.')
    }
    const submissionId = typeof body.submissionId === 'string' ? body.submissionId : null
    const reference = body.reference === null || body.reference === undefined ? null : checkedString(body.reference, 'payment reference', 200)
    const { data, error } = await admin.rpc('submit_zone_payment_batch', {
      p_actor_id: actorId,
      p_registration_ids: registrationIds,
      p_amount_received: amountReceived,
      p_reference: reference,
      p_evidence_path: evidencePath,
      p_submission_id: submissionId,
    })
    if (error) throw error
    persisted = true
    const result = data?.[0]
    if (!result) throw new Error('Payment submission returned no result.')
    let emailFailures = 0
    try {
      emailFailures = await sendPendingEmails(admin, result.submission_id)
    } catch (error) {
      console.error('[payment-workflow] Submission saved but participant notices could not be processed:', error)
      const { error: trackingError } = await admin
        .from('payment_submission_participants')
        .update({ submitted_email_error: 'Participant notification processing failed; retry required.' })
        .eq('submission_id', result.submission_id)
        .eq('is_active', true)
      if (trackingError) console.error('[payment-workflow] Could not record pending participant notices:', trackingError.message)
      emailFailures = result.participant_count
    }

    // Auto-confirm: zone submissions are verified immediately without manual HQ review.
    let confirmFailures = 0
    try {
      const confirmed = await handleConfirm(admin, actorId, result.submission_id, true)
      confirmFailures = confirmed.emailFailures
    } catch (confirmError) {
      console.error('[payment-workflow] Auto-confirm failed:', confirmError)
    }

    return {
      ok: true,
      submissionId: result.submission_id,
      expectedAmount: result.expected_amount,
      participantCount: result.participant_count,
      emailFailures: emailFailures + confirmFailures,
    }
  } catch (error) {
    if (!persisted) {
      if (evidencePath) {
        const paths = evidencePath.startsWith('[') ? JSON.parse(evidencePath) : [evidencePath]
        const { error: cleanupError } = await admin.storage.from('payment-evidence').remove(paths)
        if (cleanupError) console.error('[payment-workflow] Could not remove rejected evidence:', cleanupError.message)
      }
    }
    throw error
  }
}

async function handleConfirm(admin: ReturnType<typeof getAdminClient>, actorId: string, submissionId: string, evidenceVerified: boolean) {
  const { data, error } = await admin.rpc('confirm_payment_submission', {
    p_actor_id: actorId,
    p_submission_id: submissionId,
    p_evidence_verified: evidenceVerified,
  })
  if (error) throw error
  const tickets = (data ?? []) as Ticket[]
  const emailFailures = await sendConfirmedEmails(admin, submissionId, tickets)
  return { ok: true, submissionId, participantCount: tickets.length, emailFailures }
}

async function handleRetry(admin: ReturnType<typeof getAdminClient>, submissionId: string) {
  const { data: submission, error } = await admin
    .from('payment_submissions')
    .select('id, status')
    .eq('id', submissionId)
    .maybeSingle()
  if (error) throw error
  if (!submission) throw new Error('Payment submission not found.')

  if (submission.status === 'pending') {
    const emailFailures = await sendPendingEmails(admin, submissionId, true)
    return { ok: true, submissionId, emailFailures }
  }

  const { data: failedParticipants, error: failedError } = await admin
    .from('payment_submission_participants')
    .select('registration_id')
    .eq('submission_id', submissionId)
    .or('confirmed_email_error.not.is.null,confirmed_email_sent_at.is.null')
  if (failedError) throw failedError
  if (!failedParticipants.length) return { ok: true, submissionId, emailFailures: 0 }

  const { data: rows, error: rowsError } = await admin
    .from('registration_tickets')
    .select('registration_id, ticket_token')
    .in('registration_id', failedParticipants.map((row) => row.registration_id))
  if (rowsError) throw rowsError
  if (!rows.length) return { ok: true, submissionId, emailFailures: 0 }

  const tickets: Ticket[] = []
  for (const row of rows) {
    const { data: registration, error: registrationError } = await admin
      .from('registrations')
      .select('id, email, first_name, surname, title, zone_id')
      .eq('id', row.registration_id)
      .maybeSingle()
    if (registrationError) throw registrationError
    if (!registration) continue
    const { data: zone, error: zoneError } = await admin.from('zones').select('name').eq('id', registration.zone_id).maybeSingle()
    if (zoneError) throw zoneError
    tickets.push({
      registration_id: registration.id,
      ticket_token: row.ticket_token,
      email: registration.email,
      first_name: registration.first_name,
      surname: registration.surname,
      title: registration.title,
      zone_name: zone?.name ?? '',
    })
  }

  const emailFailures = await sendConfirmedEmails(admin, submissionId, tickets)
  return { ok: true, submissionId, emailFailures }
}

async function verifyTicket(admin: ReturnType<typeof getAdminClient>, rawToken: unknown, origin: string | null) {
  if (typeof rawToken !== 'string' || !/^[0-9a-f]{64}$/i.test(rawToken)) {
    return respond({ ok: true, valid: false }, 200, origin)
  }
  const { data: ticket, error } = await admin
    .from('registration_tickets')
    .select('registration_id, issued_at')
    .eq('ticket_token', rawToken)
    .maybeSingle()
  if (error) throw error
  if (!ticket) return respond({ ok: true, valid: false }, 200, origin)

  const { data: registration, error: registrationError } = await admin
    .from('registrations')
    .select('first_name, surname, zone_id, payment_status, payment_confirmed_at')
    .eq('id', ticket.registration_id)
    .maybeSingle()
  if (registrationError) throw registrationError
  if (!registration || registration.payment_status !== 'paid' || !registration.payment_confirmed_at) {
    return respond({ ok: true, valid: false }, 200, origin)
  }
  const { data: zone, error: zoneError } = await admin
    .from('zones')
    .select('name')
    .eq('id', registration.zone_id)
    .maybeSingle()
  if (zoneError) throw zoneError
  return respond({
    ok: true,
    valid: true,
    name: `${registration.first_name} ${registration.surname}`.trim(),
    zone: zone?.name ?? '',
    issuedAt: ticket.issued_at,
  }, 200, origin)
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get('origin')
  if (req.method === 'OPTIONS') return new Response('ok', { headers: headers(origin) })
  if (req.method !== 'POST') return respond({ ok: false, message: 'Method not allowed.' }, 405, origin)

  let body: Record<string, unknown>
  try {
    const raw = await req.text()
    if (raw.length > MAX_BODY_BYTES) return respond({ ok: false, message: 'Request is too large.' }, 413, origin)
    const parsed: unknown = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('Invalid request body.')
    body = parsed as Record<string, unknown>
  } catch {
    return respond({ ok: false, message: 'Invalid request body.' }, 400, origin)
  }

  const action = body.action
  try {
    const admin = getAdminClient()
    if (action === 'verify-ticket') return await verifyTicket(admin, body.token, origin)
    const actor = await getActor(req)
    const { data: profile, error: profileError } = await admin
      .from('user_profiles')
      .select('role, is_active')
      .eq('id', actor.id)
      .maybeSingle()
    if (profileError) throw profileError
    if (!profile?.is_active) throw new Error('Your account is inactive.')

    if (action === 'submit') {
      if (profile.role !== 'zone_admin') throw new Error('Only a Zone Manager can submit payment.')
      return respond(await handleSubmit(admin, actor.id, body), 200, origin)
    }

    if (profile.role !== 'hq_admin') throw new Error('Only the Super Admin can review payment submissions.')

    if (action === 'confirm') {
      const submissionId = checkedString(body.submissionId, 'submission ID', 36)
      if (!UUID_RE.test(submissionId)) throw new Error('The payment submission ID is invalid.')
      if (body.evidenceVerified !== true) throw new Error('Independently verify the payment evidence before confirming.')
      return respond(await handleConfirm(admin, actor.id, submissionId, body.evidenceVerified), 200, origin)
    }

    if (action === 'request-correction') {
      const submissionId = checkedString(body.submissionId, 'submission ID', 36)
      if (!UUID_RE.test(submissionId)) throw new Error('The payment submission ID is invalid.')
      const reason = checkedString(body.reason, 'correction reason', 500)
      const { error } = await admin.rpc('request_payment_correction', {
        p_actor_id: actor.id,
        p_submission_id: submissionId,
        p_reason: reason,
      })
      if (error) throw error

      const { data: submission, error: submissionError } = await admin
        .from('payment_submissions')
        .select('submitted_by')
        .eq('id', submissionId)
        .maybeSingle()
      if (submissionError) throw submissionError
      let emailFailures = 0
      if (submission?.submitted_by) {
        const { data: user, error: userError } = await admin.auth.admin.getUserById(submission.submitted_by)
        if (userError) {
          console.error('[payment-workflow] Could not load the submitting zone manager:', userError.message)
          emailFailures = 1
        }
        if (!userError && user.user?.email) {
          const result = await sendBrevo(
            [{ email: user.user.email }],
            'Action required: ITPLC payment submission',
            `<p>The Super Admin has requested a correction to your payment submission.</p><p><strong>Required action:</strong> ${escapeHtml(reason)}</p><p>Please sign in to the zone dashboard and revise the submission.</p>`,
            `The Super Admin has requested a correction to your payment submission.\n\nRequired action: ${reason}\n\nPlease sign in to the zone dashboard and revise the submission.`,
            undefined,
            ['itplc-2027', 'payment-correction'],
          )
          emailFailures = result.ok ? 0 : 1
        } else if (!userError) emailFailures = 1
      }
      return respond({ ok: true, emailFailures }, 200, origin)
    }

    if (action === 'retry-emails') {
      const submissionId = checkedString(body.submissionId, 'submission ID', 36)
      if (!UUID_RE.test(submissionId)) throw new Error('The payment submission ID is invalid.')
      return respond(await handleRetry(admin, submissionId), 200, origin)
    }

    return respond({ ok: false, message: 'Unknown payment action.' }, 400, origin)
  } catch (error) {
    console.error('[payment-workflow]', error)
    const message = error instanceof Error ? error.message : 'Payment workflow request failed.'
    const status = /sign in|session|inactive|Only the|Only an|Only a/.test(message) ? 403 : 400
    return respond({ ok: false, message }, status, origin)
  }
})
