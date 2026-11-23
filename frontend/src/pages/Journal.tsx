import { BookLock, CalendarDays, Plus, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

import { useAuth } from '../context/AuthContext'
import { useEntries } from '../hooks/useEntries'

export function Journal() {
  const { keys } = useAuth()
  const { entries, loading, error } = useEntries(keys)
  const [filter, setFilter] = useState('')
  const visible = useMemo(() => entries.filter((entry) => entry.title.toLowerCase().includes(filter.toLowerCase()) || entry.category.toLowerCase().includes(filter.toLowerCase())), [entries, filter])
  return (
    <div className="page">
      <header className="page-header"><div><span className="eyebrow"><BookLock size={15} /> Local plaintext view</span><h1>Encrypted journal</h1><p>Titles and previews below were decrypted in this browser.</p></div><Link className="button primary" to="/app/journal/new"><Plus size={17} /> New entry</Link></header>
      <div className="toolbar"><label className="search-field"><Search size={17} /><input aria-label="Filter decrypted entries" value={filter} onChange={(event) => setFilter(event.target.value)} placeholder="Filter this decrypted view" /></label><span>{visible.length} entries</span></div>
      {error && <div className="error-message">{error}</div>}
      {loading ? <div className="panel empty-state">Decrypting journal…</div> : <div className="journal-grid">{visible.map((entry) => <Link to={`/app/journal/${entry.id}`} className="journal-card" key={entry.id}><div className="journal-card-top"><span>{entry.category || 'General'}</span><BookLock size={17} /></div><h2>{entry.title}</h2><p>{entry.body.slice(0, 150)}{entry.body.length > 150 ? '…' : ''}</p><div className="tag-row">{entry.tags.slice(0, 4).map((tag) => <span key={tag}>#{tag}</span>)}</div><footer><CalendarDays size={14} /> {entry.entryDate}</footer></Link>)}</div>}
      {!loading && visible.length === 0 && <div className="panel empty-state"><BookLock size={34} /><h2>{entries.length ? 'No matching local entries' : 'Your encrypted journal is empty'}</h2><p>Ordinary filtering here operates only over already decrypted local data. Use encrypted search for server-side token lookup.</p></div>}
    </div>
  )
}

