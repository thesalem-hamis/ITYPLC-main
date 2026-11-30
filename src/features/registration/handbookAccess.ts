export const HANDBOOK_URL = '/ITYPLC_2027_Delegates_Handbook.pdf'
export const HANDBOOK_FILENAME = 'ITYPLC_2027_Delegates_Handbook.pdf'

const REGISTERED_KEY = 'itYplc:registered'

/**
 * TEMPORARY check. For now it only reads a flag saved in this browser.
 * Replace the body with a real check once registration is wired up
 * (for example, an API call that confirms this person has a registration).
 */
export function hasRegistered(): boolean {
  try {
    return window.localStorage.getItem(REGISTERED_KEY) === 'true'
  } catch {
    return false
  }
}

/** Call this after a registration succeeds so the download unlocks on this device. */
export function markRegistered(): void {
  try {
    window.localStorage.setItem(REGISTERED_KEY, 'true')
  } catch {
    // storage unavailable (private mode etc.), nothing to do
  }
}