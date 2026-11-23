import { Navigate, Route, Routes } from 'react-router-dom'

import { AppShell } from './components/AppShell'
import { useAuth } from './context/AuthContext'
import { Auth } from './pages/Auth'
import { Dashboard } from './pages/Dashboard'
import { Editor } from './pages/Editor'
import { EncryptedSearch } from './pages/EncryptedSearch'
import { Journal } from './pages/Journal'
import { Landing } from './pages/Landing'
import { SecurityLab } from './pages/SecurityLab'
import { ThreatModel } from './pages/ThreatModel'
import { Transparency } from './pages/Transparency'

function Protected() {
  const { keys } = useAuth()
  return keys ? <AppShell /> : <Navigate to="/auth" replace />
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/auth" element={<Auth />} />
      <Route path="/app" element={<Protected />}>
        <Route index element={<Dashboard />} />
        <Route path="journal" element={<Journal />} />
        <Route path="journal/new" element={<Editor />} />
        <Route path="journal/:id" element={<Editor />} />
        <Route path="search" element={<EncryptedSearch />} />
        <Route path="transparency" element={<Transparency />} />
        <Route path="lab" element={<SecurityLab />} />
        <Route path="threats" element={<ThreatModel />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

