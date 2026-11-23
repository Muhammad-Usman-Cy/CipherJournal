export type KdfMetadata = {
  salt: string
  memory_kib: number
  iterations: number
  parallelism: number
  key_version: number
  algorithm: string
}

export type KeyRing = {
  encryptionKey: CryptoKey
  searchKey: CryptoKey
  authVerifier: string
  version: number
}

export type PlainEntry = {
  id: string
  title: string
  body: string
  tags: string[]
  category: string
  entryDate: string
}

export type EncryptedEntry = {
  id: string
  ciphertext: string
  nonce: string
  algorithm: 'AES-256-GCM'
  crypto_version: number
  key_version: number
  ciphertext_bytes: number
  created_at: string
  updated_at: string
}

export type EntryWrite = Omit<EncryptedEntry, 'ciphertext_bytes' | 'created_at' | 'updated_at'> & {
  index_tokens: string[]
}

