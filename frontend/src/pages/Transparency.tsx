import { Binary, Braces, Fingerprint, KeyRound, LockKeyhole, RefreshCw, ShieldCheck } from 'lucide-react'
import { useState } from 'react'

import { tokenFor } from '../crypto/sse'
import { useAuth } from '../context/AuthContext'

export function Transparency() {
  const { keys } = useAuth()
  const [word, setWord] = useState('security')
  const [tokens, setTokens] = useState<string[]>([])
  async function generate() {
    if (!keys) return
    const token = await tokenFor(word, keys.searchKey)
    setTokens((current) => [...current, token].slice(-4))
  }
  return (
    <div className="page">
      <header className="page-header"><div><span className="eyebrow"><Braces size={15} /> Safe metadata only</span><h1>Cryptographic transparency</h1><p>Inspect algorithms and public parameters without exposing key material.</p></div></header>
      <section className="crypto-grid">
        <article className="panel crypto-card"><LockKeyhole /><span>Entry protection</span><h2>AES-256-GCM</h2><p>Authenticated encryption with a new random 96-bit nonce for every save and record-bound additional authenticated data.</p><dl><div><dt>Tag</dt><dd>128 bit</dd></div><div><dt>Key export</dt><dd>Disabled</dd></div></dl></article>
        <article className="panel crypto-card"><Fingerprint /><span>Search labels</span><h2>HMAC-SHA-256</h2><p>Normalized keywords map to deterministic 256-bit labels. Keyed tokens resist offline dictionary checks without the search key.</p><dl><div><dt>Output</dt><dd>64 hex chars</dd></div><div><dt>Leakage</dt><dd>Equality</dd></div></dl></article>
        <article className="panel crypto-card"><KeyRound /><span>Password hardening</span><h2>Argon2id</h2><p>A per-account salt and memory-hard derivation produce a root that HKDF separates by purpose.</p><dl><div><dt>Memory</dt><dd>64 MiB</dd></div><div><dt>Iterations</dt><dd>3</dd></div></dl></article>
      </section>
      <section className="panel hierarchy"><div className="panel-title"><div><h2>Key hierarchy</h2><p>Raw keys are non-exportable Web Crypto objects after derivation.</p></div></div><div className="key-tree"><div className="root-key">Master password + account salt<small>Argon2id</small></div><div className="tree-line" /><div className="derived-keys"><div><LockKeyhole /> Entry encryption key<small>HKDF info: entry-encryption</small></div><div><Fingerprint /> Search token key<small>HKDF info: search-token</small></div><div><ShieldCheck /> Authentication verifier<small>HKDF info: authentication-verifier</small></div></div></div></section>
      <section className="panel determinism-demo"><div><span className="eyebrow"><Binary size={15} /> Equality experiment</span><h2>Repeat a token generation</h2><p>The result remains identical for the same normalized word and active search key. Nothing is transmitted by this demonstration.</p></div><div className="demo-controls"><input value={word} onChange={(event) => { setWord(event.target.value); setTokens([]) }} /><button className="button primary" onClick={() => void generate()}><RefreshCw size={16} /> Generate token</button></div><div className="token-stack">{tokens.map((token, index) => <div key={`${token}-${index}`}><span>Run {index + 1}</span><code>{token}</code>{index > 0 && token === tokens[0] && <b>IDENTICAL</b>}</div>)}</div></section>
    </div>
  )
}

