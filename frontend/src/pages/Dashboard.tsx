import { Activity, BookLock, Clock3, Database, FileKey2, Search, ShieldCheck } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

import { useAuth } from '../context/AuthContext'
import { useEntries } from '../hooks/useEntries'
import { api } from '../services/api'

export function Dashboard() {
  const { keys } = useAuth()
  const { entries, encrypted, loading, error } = useEntries(keys)
  const [metrics, setMetrics] = useState<Record<string, number>>({})
  useEffect(() => { void api.metrics().then(setMetrics).catch(() => setMetrics({})) }, [entries.length])
  const recent = useMemo(() => entries.slice(0, 4), [entries])

  return (
    <div className="page dashboard-page">
      <header className="page-header"><div><span className="eyebrow"><ShieldCheck size={15} /> Vault unlocked locally</span><h1>Security overview</h1><p>Only this browser holds the active journal keys.</p></div><Link className="button primary" to="/app/journal/new">New encrypted entry</Link></header>
      {error && <div className="error-message">{error}</div>}
      <section className="metrics-grid">
        <article><div className="metric-icon cyan"><BookLock /></div><span>Encrypted entries</span><strong>{metrics.entry_count ?? encrypted.length}</strong><small>ciphertext records on server</small></article>
        <article><div className="metric-icon violet"><FileKey2 /></div><span>Unique token rows</span><strong>{metrics.token_count ?? 0}</strong><small>opaque HMAC index labels</small></article>
        <article><div className="metric-icon blue"><Search /></div><span>Searches observed</span><strong>{metrics.search_count ?? 0}</strong><small>server-visible query events</small></article>
        <article><div className="metric-icon green"><Database /></div><span>Ciphertext storage</span><strong>{formatBytes(metrics.storage_bytes ?? 0)}</strong><small>authenticated encrypted payloads</small></article>
      </section>
      <section className="dashboard-grid">
        <article className="panel recent-panel"><div className="panel-title"><div><h2>Recent private entries</h2><p>Decrypted in memory for this view</p></div><Link to="/app/journal">View journal</Link></div>{loading ? <div className="empty-state">Opening encrypted records…</div> : recent.length ? <div className="entry-list">{recent.map((entry) => <Link to={`/app/journal/${entry.id}`} key={entry.id} className="entry-row"><span className="entry-lock"><BookLock size={18} /></span><div><strong>{entry.title}</strong><p>{entry.body.slice(0, 90)}{entry.body.length > 90 ? '…' : ''}</p></div><time>{entry.entryDate}</time></Link>)}</div> : <div className="empty-state"><BookLock size={32} /><h3>No encrypted entries yet</h3><p>Create an entry to generate your first ciphertext and searchable index tokens.</p></div>}</article>
        <aside className="panel security-panel"><div className="panel-title"><div><h2>Security posture</h2><p>Current application state</p></div></div><ul><li><span className="check"><ShieldCheck /></span><div><strong>Key separation active</strong><small>Independent AES, HMAC, and auth material</small></div></li><li><span className="check"><Activity /></span><div><strong>AEAD integrity enabled</strong><small>Modified records fail closed</small></div></li><li><span className="warning"><Clock3 /></span><div><strong>Pattern leakage present</strong><small>Deterministic SSE exposes equality</small></div></li></ul><Link className="button secondary wide" to="/app/lab">Open security laboratory</Link></aside>
      </section>
      <section className="panel trust-strip"><div><span className="status-dot" /><strong>Trusted browser</strong><small>plaintext · master password · keys · decryption</small></div><div className="boundary-line"><span>HTTPS boundary</span></div><div><span className="server-dot" /><strong>Untrusted cloud</strong><small>ciphertext · tokens · opaque IDs · access patterns</small></div></section>
    </div>
  )
}

function formatBytes(value: number) {
  if (value < 1024) return `${value} B`
  return `${(value / 1024).toFixed(1)} KB`
}

