import { CheckCircle2, Clock3, Eye, FileLock2, Search as SearchIcon } from 'lucide-react'
import { useState, type FormEvent } from 'react'

import { ProtocolFlow } from '../components/ProtocolFlow'
import { decryptEntry, tokenFor } from '../crypto/sse'
import { useAuth } from '../context/AuthContext'
import { api } from '../services/api'
import type { PlainEntry } from '../types'

type SearchResult = { entry: PlainEntry; verified: boolean }

export function EncryptedSearch() {
  const { keys } = useAuth()
  const [query, setQuery] = useState('')
  const [token, setToken] = useState('')
  const [results, setResults] = useState<SearchResult[]>([])
  const [timing, setTiming] = useState({ total: 0, server: 0 })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [history, setHistory] = useState<{ token: string; count: number; ms: number }[]>([])

  async function search(event: FormEvent) {
    event.preventDefault()
    if (!keys) return
    setBusy(true); setError('')
    const start = performance.now()
    try {
      const nextToken = await tokenFor(query, keys.searchKey)
      setToken(nextToken)
      const response = await api.search(nextToken)
      const opened = await Promise.all(response.entries.map(async (entry) => ({ entry: await decryptEntry(entry, keys.encryptionKey), verified: true })))
      const total = performance.now() - start
      setResults(opened)
      setTiming({ total, server: response.server_time_ms })
      setHistory((current) => [{ token: nextToken.slice(0, 16), count: response.result_count, ms: total }, ...current].slice(0, 6))
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Search failed')
    } finally { setBusy(false) }
  }

  return (
    <div className="page search-page">
      <header className="page-header"><div><span className="eyebrow"><SearchIcon size={15} /> Deterministic SSE workspace</span><h1>Encrypted keyword search</h1><p>The request body contains one HMAC token. It never contains this input value.</p></div></header>
      <section className="search-console panel"><form onSubmit={(event) => void search(event)}><label><SearchIcon /><input aria-label="Encrypted search keyword" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search one keyword" autoComplete="off" /><button className="button primary" disabled={busy || !query.trim()}>{busy ? 'Searching…' : 'Generate token and search'}</button></label></form>{token && <div className="token-inspector"><span>Token sent to server</span><code>{token}</code><small>HMAC-SHA-256 · identical keyword and key produce identical token</small></div>}</section>
      <section className="panel protocol-panel"><div className="panel-title"><div><h2>Live protocol trace</h2><p>{token ? 'Every stage completed for the latest query' : 'Run a search to activate the trace'}</p></div></div><ProtocolFlow active={token ? 6 : 0} /></section>
      {error && <div className="error-message">{error}</div>}
      {token && <section className="results-section"><div className="results-heading"><div><h2>{results.length} encrypted {results.length === 1 ? 'record' : 'records'} matched</h2><p>Each result passed AES-GCM authentication before display.</p></div><div className="timing"><span><Clock3 /> {timing.total.toFixed(2)} ms total</span><span>{timing.server.toFixed(2)} ms server lookup</span></div></div>{results.length ? <div className="journal-grid">{results.map(({ entry }) => <article className="journal-card" key={entry.id}><div className="journal-card-top"><span>{entry.category}</span><span className="verified"><CheckCircle2 /> Authenticated</span></div><h2>{entry.title}</h2><p>{entry.body.slice(0, 170)}{entry.body.length > 170 ? '…' : ''}</p><footer><FileLock2 size={14} /> decrypted locally</footer></article>)}</div> : <div className="panel empty-state"><FileLock2 size={34} /><h2>No token matches</h2><p>The server returned no ciphertext records for this opaque label.</p></div>}</section>}
      {history.length > 0 && <section className="panel history-panel"><div className="panel-title"><div><h2>Private session history</h2><p>Token prefixes only. This list stays in memory and clears on refresh.</p></div><button className="button ghost" onClick={() => setHistory([])}>Clear</button></div><div className="history-table">{history.map((item, index) => <div key={`${item.token}-${index}`}><code>{item.token}…</code><span>{item.count} results</span><span>{item.ms.toFixed(1)} ms</span><span title="The server can correlate this token"><Eye size={15} /></span></div>)}</div></section>}
    </div>
  )
}

