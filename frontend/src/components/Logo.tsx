import { ShieldCheck } from 'lucide-react'

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="logo" aria-label="CipherJournal">
      <span className="logo-mark"><ShieldCheck size={20} /></span>
      {!compact && <span>Cipher<span>Journal</span></span>}
    </div>
  )
}

