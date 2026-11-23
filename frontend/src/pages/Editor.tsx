import { ArrowLeft, CheckCircle2, LoaderCircle, LockKeyhole, Save, Trash2 } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'

import { decryptEntry, encryptEntry } from '../crypto/sse'
import { useAuth } from '../context/AuthContext'
import { api } from '../services/api'
import type { PlainEntry } from '../types'

const blank = (): PlainEntry => ({ id: crypto.randomUUID(), title: '', body: '', tags: [], category: 'Personal', entryDate: new Date().toISOString().slice(0, 10) })

export function Editor() {
  const { id } = useParams()
  const isNew = !id
  const { keys } = useAuth()
  const [entry, setEntry] = useState<PlainEntry>(blank)
  const [tags, setTags] = useState('')
  const [status, setStatus] = useState<'idle' | 'loading' | 'encrypting' | 'saved' | 'error'>('idle')
  const [message, setMessage] = useState('')
  const navigate = useNavigate()

  useEffect(() => {
    if (!id || !keys) return
    setStatus('loading')
    void api.listEntries().then(async (records) => {
      const record = records.find((item) => item.id === id)
      if (!record) throw new Error('Entry not found')
      const plain = await decryptEntry(record, keys.encryptionKey)
      setEntry(plain); setTags(plain.tags.join(', ')); setStatus('idle')
    }).catch((reason) => { setMessage(reason instanceof Error ? reason.message : 'Could not open entry'); setStatus('error') })
  }, [id, keys])

  async function save(event: FormEvent) {
    event.preventDefault()
    if (!keys) return
    setStatus('encrypting'); setMessage('Encrypting payload and generating index tokens locally…')
    try {
      const complete = { ...entry, tags: tags.split(',').map((tag) => tag.trim()).filter(Boolean) }
      const encrypted = await encryptEntry(complete, keys)
      if (isNew) await api.createEntry(encrypted)
      else await api.updateEntry(encrypted)
      setStatus('saved'); setMessage('Ciphertext and opaque tokens committed. No plaintext was sent.')
      if (isNew) window.history.replaceState({}, '', `/app/journal/${entry.id}`)
    } catch (reason) {
      setStatus('error'); setMessage(reason instanceof Error ? reason.message : 'Save failed')
    }
  }

  async function remove() {
    if (!id || !window.confirm('Delete this encrypted entry and all of its index references?')) return
    await api.deleteEntry(id)
    navigate('/app/journal')
  }

  return (
    <div className="page editor-page">
      <header className="editor-header"><Link to="/app/journal" className="button ghost"><ArrowLeft size={17} /> Journal</Link><div className={`save-indicator ${status}`}><span>{status === 'encrypting' ? <LoaderCircle className="spin" /> : status === 'saved' ? <CheckCircle2 /> : <LockKeyhole />}</span><div><strong>{status === 'encrypting' ? 'Encrypting locally' : status === 'saved' ? 'Encrypted and indexed' : 'Client-side encryption ready'}</strong><small>{message || 'Plaintext remains inside this browser session'}</small></div></div></header>
      <form className="editor-layout" onSubmit={(event) => void save(event)}>
        <section className="editor-canvas"><input className="title-input" aria-label="Entry title" required value={entry.title} onChange={(event) => setEntry({ ...entry, title: event.target.value })} placeholder="Untitled private thought" /><textarea aria-label="Entry body" required value={entry.body} onChange={(event) => setEntry({ ...entry, body: event.target.value })} placeholder="Write freely. Encryption happens before this leaves your device…" /></section>
        <aside className="editor-meta panel"><h2>Entry details</h2><label>Date<input type="date" value={entry.entryDate} onChange={(event) => setEntry({ ...entry, entryDate: event.target.value })} /></label><label>Category<select value={entry.category} onChange={(event) => setEntry({ ...entry, category: event.target.value })}><option>Personal</option><option>University</option><option>Research</option><option>Project</option><option>Reflection</option></select></label><label>Tags<input value={tags} onChange={(event) => setTags(event.target.value)} placeholder="security, research" /><small>Comma-separated. Tags are encrypted with the entry, while their HMAC tokens join the index.</small></label><div className="crypto-summary"><LockKeyhole /><div><strong>AES-256-GCM</strong><small>Fresh 96-bit nonce and record-bound AAD</small></div></div><button className="button primary wide" disabled={status === 'encrypting'}><Save size={17} /> Encrypt and save</button>{!isNew && <button type="button" className="button danger-button wide" onClick={() => void remove()}><Trash2 size={16} /> Delete encrypted record</button>}</aside>
      </form>
    </div>
  )
}

