import { Link, useNavigate } from 'react-router-dom'
import { LogOut } from 'lucide-react'
import logo from '../assets/logo.png'
import { useAuth } from '../auth.jsx'

// Barre du haut + contenu pour les pages connectées (accueil, historique).
export default function AppLayout({ children }) {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()

  const initials = `${user?.prenom?.[0] ?? ''}${user?.nom?.[0] ?? ''}`.toUpperCase()

  return (
    <div className="app">
      <header className="topbar">
        <Link to="/home" aria-label="Accueil nFactors">
          <img src={logo} alt="nFactors" className="topbar-logo" />
        </Link>
        <div className="topbar-user">
          <span className="avatar" aria-hidden="true">{initials}</span>
          <span className="who">{user?.prenom} {user?.nom}</span>
          <button
            className="btn-ghost"
            onClick={async () => { await signOut(); navigate('/login', { replace: true }) }}
          >
            <LogOut size={16} /> <span>Se déconnecter</span>
          </button>
        </div>
      </header>
      <main className="app-main">{children}</main>
    </div>
  )
}
