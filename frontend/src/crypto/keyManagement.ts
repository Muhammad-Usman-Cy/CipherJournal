import { argon2id } from 'hash-wasm'

import type { KdfMetadata, KeyRing } from '../types'
import { base64ToBytes, bytesToBase64, encoder, toArrayBuffer } from './encoding'

export const DEFAULT_KDF = {
  memory_kib: 65536,
  iterations: 3,
  parallelism: 1,
  key_version: 1,
  algorithm: 'Argon2id',
} as const

async function derivePurposeKey(root: Uint8Array, salt: Uint8Array, purpose: string): Promise<Uint8Array> {
  const imported = await crypto.subtle.importKey('raw', toArrayBuffer(root), 'HKDF', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits(
    { name: 'HKDF', hash: 'SHA-256', salt: toArrayBuffer(salt), info: toArrayBuffer(encoder.encode(`cipherjournal/v1/${purpose}`)) },
    imported,
    256,
  )
  return new Uint8Array(bits)
}

export async function deriveKeyRing(password: string, metadata: KdfMetadata): Promise<KeyRing> {
  const salt = base64ToBytes(metadata.salt)
  const rootHex = await argon2id({
    password,
    salt,
    parallelism: metadata.parallelism,
    iterations: metadata.iterations,
    memorySize: metadata.memory_kib,
    hashLength: 32,
    outputType: 'hex',
  })
  const root = Uint8Array.from(rootHex.match(/.{2}/g) ?? [], (value) => Number.parseInt(value, 16))
  const encryptionBytes = await derivePurposeKey(root, salt, 'entry-encryption')
  const searchBytes = await derivePurposeKey(root, salt, 'search-token')
  const authBytes = await derivePurposeKey(root, salt, 'authentication-verifier')
  root.fill(0)
  const encryptionKey = await crypto.subtle.importKey('raw', toArrayBuffer(encryptionBytes), { name: 'AES-GCM' }, false, ['encrypt', 'decrypt'])
  const searchKey = await crypto.subtle.importKey('raw', toArrayBuffer(searchBytes), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  encryptionBytes.fill(0)
  searchBytes.fill(0)
  return { encryptionKey, searchKey, authVerifier: bytesToBase64(authBytes), version: metadata.key_version }
}

export function createKdfMetadata(): KdfMetadata {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  return { salt: bytesToBase64(salt), ...DEFAULT_KDF }
}

