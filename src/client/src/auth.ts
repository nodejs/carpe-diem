import publicKey from '../../shared/public-key.pem?raw'
import { verifyToken } from '../../shared/token.ts'
import { config } from './data.ts'

const storageKey = 'carpe-diem.token'

export async function authenticate () {
  const incoming = new URLSearchParams(window.location.hash.slice(1)).get('token')
  if (incoming !== null) {
    // Remove credentials from the URL before loading any remote availability files.
    window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}#/`)
    sessionStorage.removeItem(storageKey)
  }
  const token = incoming ?? sessionStorage.getItem(storageKey)
  if (!token) {
    return null
  }
  if (!publicKey.trim()) {
    throw new Error('No public key configured. Run pnpm keys before generating an invite.')
  }

  try {
    const memberId = await verifyToken(token, publicKey)
    if (!config.users.some(user => user.id === memberId)) {
      throw new Error('This invite does not belong to a configured member.')
    }
    sessionStorage.setItem(storageKey, token)
    return memberId
  } catch {
    sessionStorage.removeItem(storageKey)
    throw new Error('Your invite is invalid or has expired. Ask for a new login link.')
  }
}

export function clearAuthentication () {
  sessionStorage.removeItem(storageKey)
}
