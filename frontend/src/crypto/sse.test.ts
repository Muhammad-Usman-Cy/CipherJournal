import { describe, expect, it } from 'vitest'

import { base64ToBytes, bytesToBase64 } from './encoding'
import { decryptEntry, encryptEntry, tokenFor } from './sse'
import type { EncryptedEntry, KeyRing, PlainEntry } from '../types'

async function keyRing(): Promise<KeyRing> {
  const encryptionKey = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])
  const searchKey = await crypto.subtle.importKey('raw', crypto.getRandomValues(new Uint8Array(32)), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  return { encryptionKey, searchKey, authVerifier: 'test', version: 1 }
}

const plain: PlainEntry = { id: '11111111-1111-4111-8111-111111111111', title: 'University project', body: 'Security research', tags: ['crypto'], category: 'Research', entryDate: '2026-11-23' }

function stored(value: Awaited<ReturnType<typeof encryptEntry>>): EncryptedEntry {
  return { ...value, ciphertext_bytes: value.ciphertext.length, created_at: '', updated_at: '' }
}

describe('client cryptography', () => {
  it('round trips authenticated entries', async () => {
    const keys = await keyRing()
    const encrypted = await encryptEntry(plain, keys)
    await expect(decryptEntry(stored(encrypted), keys.encryptionKey)).resolves.toEqual(plain)
  })

  it('uses a fresh nonce and ciphertext on every encryption', async () => {
    const keys = await keyRing()
    const first = await encryptEntry(plain, keys)
    const second = await encryptEntry(plain, keys)
    expect(first.nonce).not.toBe(second.nonce)
    expect(first.ciphertext).not.toBe(second.ciphertext)
  })

  it('rejects tampering and a wrong key', async () => {
    const keys = await keyRing()
    const encrypted = stored(await encryptEntry(plain, keys))
    const bytes = base64ToBytes(encrypted.ciphertext)
    bytes[0] ^= 1
    await expect(decryptEntry({ ...encrypted, ciphertext: bytesToBase64(bytes) }, keys.encryptionKey)).rejects.toThrow('Authentication failed')
    const wrong = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['decrypt'])
    await expect(decryptEntry(encrypted, wrong)).rejects.toThrow('Authentication failed')
  })

  it('creates equal tokens for equal normalized words and separates keys', async () => {
    const first = await keyRing()
    const second = await keyRing()
    expect(await tokenFor(' Security! ', first.searchKey)).toBe(await tokenFor('security', first.searchKey))
    expect(await tokenFor('security', first.searchKey)).not.toBe(await tokenFor('security', second.searchKey))
  })

  it('rejects an empty normalized keyword', async () => {
    const keys = await keyRing()
    await expect(tokenFor(' !!! ', keys.searchKey)).rejects.toThrow('required')
  })
})

