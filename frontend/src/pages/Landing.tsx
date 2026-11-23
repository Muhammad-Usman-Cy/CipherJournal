import { ArrowRight, Binary, Eye, FileKey2, Fingerprint, LockKeyhole, Server } from 'lucide-react'
import { Link } from 'react-router-dom'

import { Logo } from '../components/Logo'
import { ProtocolFlow } from '../components/ProtocolFlow'

export function Landing() {
  return (
    <div className="landing">
      <header className="landing-nav">
        <Logo />
        <nav><a href="#protocol">Protocol</a><a href="#leakage">Leakage</a><Link className="button secondary" to="/auth">Open app</Link></nav>
      </header>
      <main>
        <section className="hero">
          <div className="hero-copy">
            <div className="eyebrow"><span className="status-dot" /> Client-side searchable encryption</div>
            <h1>Your thoughts.<br /><span>Your keys.</span> Your privacy.</h1>
            <p>CipherJournal encrypts every entry before upload and searches the cloud with deterministic cryptographic tokens. The storage server sees ciphertext and access patterns, never journal plaintext.</p>
            <div className="hero-actions"><Link className="button primary" to="/auth">Start a secure journal <ArrowRight size={17} /></Link><a className="button ghost" href="#protocol">Inspect the protocol</a></div>
            <div className="trust-row"><span><LockKeyhole size={16} /> AES-256-GCM</span><span><Fingerprint size={16} /> HMAC-SHA-256</span><span><FileKey2 size={16} /> Argon2id + HKDF</span></div>
          </div>
          <div className="hero-visual" aria-label="Encrypted record visualization">
            <div className="orbit orbit-one" /><div className="orbit orbit-two" />
            <div className="cipher-card main-cipher"><div className="card-top"><FileKey2 size={19} /><span>ENTRY / 8f2c…</span><b>SEALED</b></div><pre>7F A2 19 C4 0B E8 5D 91{`\n`}3A 7C 88 D2 F0 16 42 AA{`\n`}AEAD TAG VERIFIED</pre></div>
            <div className="cipher-card token-card"><small>SEARCH TOKEN</small><strong>9c41d6…e82a</strong><span>HMAC deterministic</span></div>
            <div className="server-node"><Server size={24} /><span>Untrusted cloud</span></div>
          </div>
        </section>

        <section className="comparison">
          <div><span className="comparison-label danger">Ordinary cloud search</span><h2>The server reads the query and the documents</h2><div className="plain-query">project <ArrowRight size={18} /> readable records</div></div>
          <div><span className="comparison-label safe">CipherJournal search</span><h2>The server compares opaque deterministic tokens</h2><div className="token-query">9c41d6…e82a <ArrowRight size={18} /> encrypted records</div></div>
        </section>

        <section id="protocol" className="section-block">
          <div className="section-heading"><div><span className="eyebrow">Actual data path</span><h2>Search without sending the keyword</h2></div><p>The browser performs normalization, token generation, and decryption. The API performs an indexed equality lookup over an opaque token.</p></div>
          <ProtocolFlow />
        </section>

        <section id="leakage" className="leakage-section">
          <div><span className="eyebrow"><Eye size={15} /> Honest security claims</span><h2>Encryption protects content. Determinism still leaks patterns.</h2><p>The same keyword under the same search key produces the same token. A server observer can correlate repeated searches, result sizes, timing, and matching record identifiers. CipherJournal makes this leakage visible instead of hiding it behind marketing claims.</p></div>
          <div className="leak-grid">
            <article><Binary /><h3>Search equality</h3><p>Repeated tokens reveal repeated queries.</p></article>
            <article><Eye /><h3>Access pattern</h3><p>Record identifiers reveal overlapping result sets.</p></article>
            <article><Server /><h3>Result size</h3><p>The server observes how many records match.</p></article>
          </div>
        </section>
      </main>
      <footer><Logo /><span>CS-3002 Information Security · Topic 14 Searchable Encryption</span></footer>
    </div>
  )
}

