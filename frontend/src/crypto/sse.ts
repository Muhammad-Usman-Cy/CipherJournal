import type { EncryptedEntry, KeyRing, PlainEntry } from '../types'
import { base64ToBytes, bytesToBase64, bytesToHex, decoder, encoder, toArrayBuffer } from './encoding'
import { extractKeywords, normalizeKeyword } from './normalize'

function aadFor(id: string): Uint8Array {
  return encoder.encode(`cipherjournal|entry|v1|${id}`)
}

export async function tokenFor(keyword: string, searchKey: CryptoKey): Promise<string> {
  const normalized = normalizeKeyword(keyword)
  if (!normalized) throw new Error('A keyword is required')
  return bytesToHex(new Uint8Array(await crypto.subtle.sign('HMAC', searchKey, toArrayBuffer(encoder.encode(normalized)))))
}

export async function tokensForEntry(entry: PlainEntry, searchKey: CryptoKey): Promise<string[]> {
  return Promise.all(extractKeywords(entry).map((keyword) => tokenFor(keyword, searchKey)))
}

export async function encryptEntry(entry: PlainEntry, keys: KeyRing) {
  const nonce = crypto.getRandomValues(new Uint8Array(12))
  const plaintext = encoder.encode(JSON.stringify(entry))
  const ciphertext = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: toArrayBuffer(nonce), additionalData: toArrayBuffer(aadFor(entry.id)), tagLength: 128 },
    keys.encryptionKey,
    toArrayBuffer(plaintext),
  )
  return {
    id: entry.id,
    ciphertext: bytesToBase64(new Uint8Array(ciphertext)),
    nonce: bytesToBase64(nonce),
    algorithm: 'AES-256-GCM' as const,
    crypto_version: 1,
    key_version: keys.version,
    index_tokens: await tokensForEntry(entry, keys.searchKey),
  }
}

export async function decryptEntry(entry: EncryptedEntry, key: CryptoKey): Promise<PlainEntry> {
  try {
    const plaintext = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: toArrayBuffer(base64ToBytes(entry.nonce)), additionalData: toArrayBuffer(aadFor(entry.id)), tagLength: 128 },
      key,
      toArrayBuffer(base64ToBytes(entry.ciphertext)),
    )
    const value = JSON.parse(decoder.decode(plaintext)) as PlainEntry
    if (value.id !== entry.id) throw new Error('Record binding mismatch')
    return value
  } catch {
    throw new Error('Authentication failed. The ciphertext, nonce, associated data, or key is invalid.')
  }
}

