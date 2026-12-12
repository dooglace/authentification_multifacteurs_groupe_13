import { Navigate } from 'react-router-dom'
import { pendingStore, useAuth } from '../auth.jsx'

function Splash() {
  return <div className="splash"><span className="spinner dark" aria-label="Chargement" /></div>
}

// Réservé aux utilisateurs connectés.
export function Private({ children }) {
  const { user, loading } = useAuth()
  if (loading) return <Splash />
  return user ? children : <Navigate to="/login" replace />
}

// Réservé aux visiteurs (connexion, inscription...) : un utilisateur connecté va à l'accueil.
export function Public({ children }) {
  const { user, loading } = useAuth()
  if (loading) return <Splash />
  return user ? <Navigate to="/home" replace /> : children
}

// Page de saisie du code : n'existe que si un code vient d'être demandé (purpose = login | reset).
export function NeedPending({ purpose, children }) {
  const { user, loading } = useAuth()
  if (loading) return <Splash />
  if (user) return <Navigate to="/home" replace />
  const p = pendingStore.get()
  if (!p || p.purpose !== purpose) {
    return <Navigate to={purpose === 'reset' ? '/forgot-password' : '/login'} replace />
  }
  return children
}
