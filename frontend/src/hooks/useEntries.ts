import { useCallback, useEffect, useState } from 'react'

import { decryptEntry } from '../crypto/sse'
import { api } from '../services/api'
import type { EncryptedEntry, KeyRing, PlainEntry } from '../types'

export function useEntries(keys: KeyRing | null) {
  const [encrypted, setEncrypted] = useState<EncryptedEntry[]>([])
  const [entries, setEntries] = useState<PlainEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const refresh = useCallback(async () => {
    if (!keys) return
    setLoading(true)
    setError('')
    try {
      const records = await api.listEntries()
      const plaintext = await Promise.all(records.map((record) => decryptEntry(record, keys.encryptionKey)))
      setEncrypted(records)
      setEntries(plaintext)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Entries could not be opened')
    } finally {
      setLoading(false)
    }
  }, [keys])

  useEffect(() => { void refresh() }, [refresh])
  return { encrypted, entries, loading, error, refresh }
}

