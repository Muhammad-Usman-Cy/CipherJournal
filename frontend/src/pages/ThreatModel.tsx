import { Bug, Cloud, Eye, Laptop, Shield, TriangleAlert } from 'lucide-react'

const attacks = [
  ['Ciphertext modification', 'Corruption attempt', 'AES-GCM authentication', 'Denial of service remains'],
  ['Repeated search', 'Search equality', 'No full defense in deterministic SSE', 'Server correlates repetitions'],
  ['Frequency analysis', 'Possible keyword inference', 'Keyed HMAC blocks direct guessing', 'Auxiliary statistics can help inference'],
  ['Unauthorized decryption', 'Potential content access', 'Argon2id and key separation', 'Weak passwords and endpoints remain risks'],
  ['Server compromise', 'Ciphertext and observable metadata', 'Client-side encryption', 'Access and update patterns remain visible'],
  ['XSS or malicious extension', 'Active browser keys and plaintext', 'CSP and output encoding', 'Endpoint compromise is outside protocol guarantees'],
]

export function ThreatModel() {
  return (
    <div className="page">
      <header className="page-header"><div><span className="eyebrow"><Shield size={15} /> Defined trust boundary</span><h1>Threat model and residual risk</h1><p>CipherJournal protects outsourced data from a curious storage service. It cannot protect an already compromised client.</p></div></header>
      <section className="trust-model panel"><div className="trust-zone trusted"><Laptop /><h2>Trusted client</h2><ul><li>Master password entry</li><li>Argon2id and HKDF</li><li>Encryption and decryption</li><li>Keyword normalization and HMAC</li></ul></div><div className="network-zone"><span>TLS</span><div /><small>ciphertext · opaque tokens</small></div><div className="trust-zone untrusted"><Cloud /><h2>Untrusted cloud</h2><ul><li>Account and session metadata</li><li>Encrypted records</li><li>Token-to-record index</li><li>Query and access observations</li></ul></div></section>
      <section className="scope-grid"><article className="panel"><Eye /><h2>Protocol guarantee</h2><p>Without the client keys, stored AES-GCM ciphertext does not disclose journal content, and HMAC labels do not directly disclose their keywords.</p></article><article className="panel"><Bug /><h2>Application controls</h2><p>Authorization, CSRF checks, secure cookies, rate limits, input validation, ORM parameterization, and response headers reduce implementation risk.</p></article><article className="panel"><TriangleAlert /><h2>Outside the model</h2><p>Keyloggers, malicious browser extensions, compromised devices, screen capture, traffic analysis outside TLS, and coercion remain outside the guarantee.</p></article></section>
      <section className="panel matrix-panel"><div className="panel-title"><div><h2>Attack mitigation matrix</h2><p>Defenses reflect the implemented system, not hypothetical upgrades.</p></div></div><div className="matrix"><div className="matrix-head"><span>Attack</span><span>What it reveals</span><span>Existing defense</span><span>Residual risk</span></div>{attacks.map((row) => <div className="matrix-row" key={row[0]}>{row.map((cell) => <span key={cell}>{cell}</span>)}</div>)}</div></section>
    </div>
  )
}

