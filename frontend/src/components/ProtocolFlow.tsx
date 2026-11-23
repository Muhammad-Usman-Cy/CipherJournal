import { Check, Cloud, FileLock2, KeyRound, Search, Sparkles } from 'lucide-react'

const steps = [
  ['Plaintext keyword', Search],
  ['Client normalization', Sparkles],
  ['HMAC-SHA-256 token', KeyRound],
  ['Untrusted server lookup', Cloud],
  ['Matching ciphertext', FileLock2],
  ['Local decryption', Check],
] as const

export function ProtocolFlow({ active = 6 }: { active?: number }) {
  return (
    <div className="protocol-flow" aria-label="Search protocol progress">
      {steps.map(([label, Icon], index) => (
        <div className={index < active ? 'protocol-step active' : 'protocol-step'} key={label}>
          <span><Icon size={18} /></span><small>{label}</small>
        </div>
      ))}
    </div>
  )
}

