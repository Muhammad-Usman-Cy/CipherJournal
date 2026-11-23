import { AlertTriangle, CheckCircle2, CloudCog, FlaskConical, Play, ShieldX, Timer, XCircle } from 'lucide-react'
import { useEffect, useState } from 'react'
import { argon2id } from 'hash-wasm'

import { base64ToBytes, bytesToBase64 } from '../crypto/encoding'
import { decryptEntry, encryptEntry, tokenFor } from '../crypto/sse'
import { useAuth } from '../context/AuthContext'
import { api } from '../services/api'
import type { EncryptedEntry, PlainEntry } from '../types'

type Outcome = { name: string; passed: boolean; detail: string }

const sample: PlainEntry = { id: '00000000-0000-4000-8000-000000000001', title: 'Controlled lab record', body: 'authentication test fixture', tags: ['lab'], category: 'Research', entryDate: '2026-01-01' }

export function SecurityLab() {
  const { keys } = useAuth()
  const [outcomes, setOutcomes] = useState<Outcome[]>([])
  const [running, setRunning] = useState('')
  const [frequency, setFrequency] = useState<any>({ token_frequencies: [], recent_access_patterns: [] })
  const [compromise, setCompromise] = useState<any>(null)
  const [benchmarks, setBenchmarks] = useState<{ memory: number; ms: number }[]>([])
  useEffect(() => { void api.leakage().then(setFrequency).catch(() => undefined) }, [])

  async function runIntegrityExperiments() {
    if (!keys) return
    setRunning('integrity'); setOutcomes([])
    const encrypted = await encryptEntry(sample, keys)
    const record = { ...encrypted, ciphertext_bytes: encrypted.ciphertext.length, created_at: '', updated_at: '' } as EncryptedEntry
    const next: Outcome[] = []
    const tampered = base64ToBytes(record.ciphertext); tampered[0] ^= 1
    try { await decryptEntry({ ...record, ciphertext: bytesToBase64(tampered) }, keys.encryptionKey); next.push({ name: 'Ciphertext tampering', passed: false, detail: 'Unexpected plaintext returned' }) } catch { next.push({ name: 'Ciphertext tampering', passed: true, detail: 'AES-GCM rejected the modified ciphertext' }) }
    const wrongKey = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['decrypt'])
    try { await decryptEntry(record, wrongKey); next.push({ name: 'Wrong key', passed: false, detail: 'Unexpected plaintext returned' }) } catch { next.push({ name: 'Wrong key', passed: true, detail: 'Authentication failed with independent key material' }) }
    const nonce = base64ToBytes(record.nonce); nonce[0] ^= 1
    try { await decryptEntry({ ...record, nonce: bytesToBase64(nonce) }, keys.encryptionKey); next.push({ name: 'Wrong nonce', passed: false, detail: 'Unexpected plaintext returned' }) } catch { next.push({ name: 'Wrong nonce', passed: true, detail: 'Authentication failed with a changed nonce' }) }
    const tagChanged = base64ToBytes(record.ciphertext); tagChanged[tagChanged.length - 1] ^= 1
    try { await decryptEntry({ ...record, ciphertext: bytesToBase64(tagChanged) }, keys.encryptionKey); next.push({ name: 'Corrupted authentication tag', passed: false, detail: 'Unexpected plaintext returned' }) } catch { next.push({ name: 'Corrupted authentication tag', passed: true, detail: 'Authentication tag verification failed closed' }) }
    setOutcomes(next); setRunning('')
  }

  async function runEquality() {
    if (!keys) return
    setRunning('equality')
    const a = await tokenFor('  Security! ', keys.searchKey)
    const b = await tokenFor('security', keys.searchKey)
    setOutcomes([{ name: 'Search pattern equality', passed: a === b, detail: `${a.slice(0, 20)}… appears in both normalized runs` }])
    setRunning('')
  }

  async function runKdfBenchmark() {
    setRunning('kdf'); setBenchmarks([])
    const salt = crypto.getRandomValues(new Uint8Array(16))
    const results = []
    for (const memory of [8192, 16384, 32768]) {
      const start = performance.now()
      await argon2id({ password: 'demo-weak-password', salt, parallelism: 1, iterations: 2, memorySize: memory, hashLength: 32, outputType: 'hex' })
      results.push({ memory, ms: performance.now() - start })
      setBenchmarks([...results])
    }
    setRunning('')
  }

  async function loadCompromise() {
    setRunning('server'); setCompromise(await api.compromiseView()); setRunning('')
  }

  return (
    <div className="page lab-page">
      <header className="page-header"><div><span className="eyebrow"><FlaskConical size={15} /> Reproducible local experiments</span><h1>Security research laboratory</h1><p>Experiments use real application primitives. Synthetic fixtures are labeled and never uploaded unless stated.</p></div></header>
      <section className="lab-grid">
        <article className="panel lab-card"><div className="lab-icon red"><ShieldX /></div><h2>Integrity and unauthorized key tests</h2><p>Encrypt a synthetic in-memory record, then alter its ciphertext, nonce, tag, and key. Every decryption attempt must fail without returning partial plaintext.</p><button className="button secondary" onClick={() => void runIntegrityExperiments()} disabled={!!running}><Play size={16} /> Run four experiments</button></article>
        <article className="panel lab-card"><div className="lab-icon violet"><AlertTriangle /></div><h2>Search equality leakage</h2><p>Generate tokens for differently formatted inputs that normalize to the same keyword. The matching token demonstrates linkability.</p><button className="button secondary" onClick={() => void runEquality()} disabled={!!running}><Play size={16} /> Run equality experiment</button></article>
        <article className="panel lab-card"><div className="lab-icon cyan"><Timer /></div><h2>Argon2id cost experiment</h2><p>Measure three memory settings against a deliberately weak demonstration password. Timings describe this browser only.</p><button className="button secondary" onClick={() => void runKdfBenchmark()} disabled={!!running}><Play size={16} /> Run controlled benchmark</button></article>
        <article className="panel lab-card"><div className="lab-icon blue"><CloudCog /></div><h2>Compromised server view</h2><p>Request exactly what an authenticated storage administrator could inspect: ciphertext, nonces, token prefixes, identifiers, and sizes.</p><button className="button secondary" onClick={() => void loadCompromise()} disabled={!!running}><Play size={16} /> Inspect server-visible data</button></article>
      </section>
      {outcomes.length > 0 && <section className="panel experiment-results"><div className="panel-title"><div><h2>Experiment outcomes</h2><p>Generated during this browser session</p></div></div>{outcomes.map((outcome) => <div className="outcome" key={outcome.name}>{outcome.passed ? <CheckCircle2 className="pass" /> : <XCircle className="fail" />}<div><strong>{outcome.name}</strong><p>{outcome.detail}</p></div><b>{outcome.passed ? 'EXPECTED' : 'FAILED'}</b></div>)}</section>}
      {benchmarks.length > 0 && <section className="panel benchmark-results"><div className="panel-title"><div><h2>Argon2id browser timings</h2><p>2 iterations · parallelism 1 · synthetic weak password</p></div></div>{benchmarks.map((item) => <div className="benchmark-row" key={item.memory}><span>{item.memory / 1024} MiB</span><div><i style={{ width: `${Math.max(6, item.ms / Math.max(...benchmarks.map((point) => point.ms)) * 100)}%` }} /></div><strong>{item.ms.toFixed(1)} ms</strong></div>)}<small>Higher memory cost raises the work per password guess. These measurements are not universal and do not estimate a distributed attacker precisely.</small></section>}
      <section className="panel frequency-panel"><div className="panel-title"><div><h2>Observed token frequency</h2><p>Actual search observations stored by the server for this account</p></div><button className="button ghost" onClick={() => void api.leakage().then(setFrequency)}>Refresh</button></div>{frequency.token_frequencies?.length ? <div className="frequency-bars">{frequency.token_frequencies.map((item: any) => <div key={item.token_prefix}><code>{item.token_prefix}…</code><div><i style={{ width: `${Math.min(100, item.frequency * 16)}%` }} /></div><strong>{item.frequency}×</strong><span>avg {item.average_results} results</span></div>)}</div> : <div className="empty-state">Run several encrypted searches to produce observable equality data.</div>}<p className="research-note">Inference requires auxiliary knowledge. Frequency alone does not reveal every keyword, but it can rank hypotheses when an attacker knows likely query distributions.</p></section>
      {compromise && <section className="panel compromise-view"><div className="panel-title"><div><h2>Server compromise snapshot</h2><p>Real opaque metadata for this account</p></div></div><div className="compromise-columns"><div><h3>Stored encrypted records</h3><pre>{JSON.stringify(compromise.stored_entries, null, 2)}</pre></div><div><h3>Opaque index labels</h3><pre>{JSON.stringify(compromise.index_tokens, null, 2)}</pre></div></div><div className="protected-list"><strong>Still unavailable to the server</strong>{compromise.server_does_not_have.map((item: string) => <span key={item}><CheckCircle2 /> {item}</span>)}</div></section>}
    </div>
  )
}

