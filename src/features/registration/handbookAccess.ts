// Participant handbook access.
//
// Participants have no account. On successful registration the `register`
// Edge Function returns a short-lived, HMAC-signed handbook token. We keep it
// in this browser and exchange it (server-side) for a short-lived signed URL
// to the PRIVATE handbook PDF. The PDF is never served from a public URL.

const TOKEN_KEY = 'itplc:handbookToken'

export function getHandbookToken(): string | null {
  try {
    return window.localStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

export function setHandbookToken(token: string): void {
  try {
    window.localStorage.setItem(TOKEN_KEY, token)
  } catch {
    // storage unavailable (private mode etc.)
  }
}

export function hasHandbookAccess(): boolean {
  return Boolean(getHandbookToken())
}