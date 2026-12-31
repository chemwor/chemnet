// Password-protected posts. The post body is stored as an AES-GCM ciphertext
// keyed by PBKDF2(password), so the anon client only ever sees the envelope:
//   enc:v1:<salt b64>:<iv b64>:<ciphertext b64>
// The same format is produced by scripts/add-locked-post.mjs (Node webcrypto).

export const LOCK_PREFIX = 'enc:v1:'
const ITERATIONS = 250000

export const isLocked = (text) => typeof text === 'string' && text.startsWith(LOCK_PREFIX)

const fromB64 = (s) => Uint8Array.from(atob(s), c => c.charCodeAt(0))

async function deriveKey(password, salt) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey'])
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: ITERATIONS, hash: 'SHA-256' },
    base, { name: 'AES-GCM', length: 256 }, false, ['decrypt'],
  )
}

// Resolves to the plaintext, or null when the password is wrong.
export async function unlock(envelope, password) {
  try {
    const [salt, iv, ct] = envelope.slice(LOCK_PREFIX.length).split(':').map(fromB64)
    const key = await deriveKey(password, salt)
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, ct)
    return new TextDecoder().decode(plain)
  } catch {
    return null
  }
}
