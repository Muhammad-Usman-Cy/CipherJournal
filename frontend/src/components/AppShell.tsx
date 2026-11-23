import { BookLock, FlaskConical, Gauge, KeyRound, LogOut, Search, ShieldAlert } from 'lucide-react'
import { NavLink, Outlet } from 'react-router-dom'

import { useAuth } from '../context/AuthContext'
import { Logo } from './Logo'

const links = [
  { to: '/app', end: true, label: 'Overview', icon: Gauge },
  { to: '/app/journal', label: 'Journal', icon: BookLock },
  { to: '/app/search', label: 'Encrypted search', icon: Search },
  { to: '/app/transparency', label: 'Crypto details', icon: KeyRound },
  { to: '/app/lab', label: 'Security lab', icon: FlaskConical },
  { to: '/app/threats', label: 'Threat model', icon: ShieldAlert },
]

export function AppShell() {
  const { email, logout } = useAuth()
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Logo />
        <nav aria-label="Main navigation">
          {links.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => isActive ? 'active' : ''}>
              <Icon size={18} /> <span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-foot">
          <div><span className="status-dot" /> Keys active in memory</div>
          <small title={email ?? ''}>{email}</small>
          <button className="button ghost wide" onClick={() => void logout()}><LogOut size={16} /> Clear keys and log out</button>
        </div>
      </aside>
      <main className="main-content"><Outlet /></main>
    </div>
  )
}

