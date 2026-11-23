import { Check, KeyRound, LoaderCircle, ShieldCheck } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import { Logo } from '../components/Logo'
import { useAuth } from '../context/AuthContext'

function passwordScore(value: string): number {
  return [value.length >= 12, /[a-z]/.test(value) && /[A-Z]/.test(value), /\d/.test(value), /[^\w\s]/.test(value)].filter(Boolean).length
}

export function Auth() {
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const { login, register, busy } = useAuth()
  const navigate = useNavigate()
  const score = passwordScore(password)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setError('')
    if (mode === 'register' && password !== confirm) return setError('Passwords do not match.')
    if (mode === 'register' && score < 3) return setError('Use at least 12 characters with mixed character types.')
    try {
      if (mode === 'register') await register(email, password)
      else await login(email, password)
      navigate('/app')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Authentication failed')
    }
  }

  return (
    <div className="auth-page">
      <Link to="/"><Logo /></Link>
      <div className="auth-layout">
        <section className="auth-message"><div className="key-illustration"><KeyRound size={48} /></div><span className="eyebrow">Zero knowledge of journal keys</span><h1>Your password unlocks keys in this browser</h1><p>Argon2id derives a root key locally. HKDF separates encryption, search, and authentication purposes. Only a derived authentication verifier reaches the API.</p><ul><li><Check /> Keys remain in volatile application memory</li><li><Check /> Logout removes key references</li><li><Check /> Lost passwords cannot be recovered</li></ul></section>
        <section className="auth-card">
          <div className="auth-tabs"><button className={mode === 'login' ? 'active' : ''} onClick={() => setMode('login')}>Sign in</button><button className={mode === 'register' ? 'active' : ''} onClick={() => setMode('register')}>Create account</button></div>
          <form onSubmit={(event) => void submit(event)}>
            <h2>{mode === 'login' ? 'Unlock your journal' : 'Create your encrypted vault'}</h2>
            <label>Email address<input type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" /></label>
            <label>Master password<input type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} required minLength={12} value={password} onChange={(event) => setPassword(event.target.value)} /></label>
            {mode === 'register' && <><div className="strength"><div>{[0,1,2,3].map((item) => <span key={item} className={item < score ? 'filled' : ''} />)}</div><small>{['Very weak', 'Weak', 'Fair', 'Strong', 'Excellent'][score]}</small></div><label>Confirm password<input type="password" autoComplete="new-password" required value={confirm} onChange={(event) => setConfirm(event.target.value)} /></label></>}
            {error && <div className="error-message" role="alert">{error}</div>}
            <button className="button primary wide" disabled={busy}>{busy ? <><LoaderCircle className="spin" size={17} /> Deriving keys…</> : <><ShieldCheck size={17} /> {mode === 'login' ? 'Derive keys and sign in' : 'Create encrypted vault'}</>}</button>
            <p className="form-note">Key derivation can take a moment by design. CipherJournal has no password recovery because the server never receives the encryption key.</p>
          </form>
        </section>
      </div>
    </div>
  )
}

