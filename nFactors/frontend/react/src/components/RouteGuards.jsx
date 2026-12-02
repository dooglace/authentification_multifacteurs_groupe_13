import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

function Loading() {
  return <div className="loading">Chargement…</div>
}

/** Pages réservées aux utilisateurs connectés (accueil, historique). */
export function ProtectedRoute() {
  const { user, loading } = useAuth()
  if (loading) return <Loading />
  return user ? <Outlet /> : <Navigate to="/login" replace />
}

/** Pages réservées aux visiteurs (connexion, inscription...) : un utilisateur connecté est renvoyé à l'accueil. */
export function PublicRoute() {
  const { user, loading } = useAuth()
  if (loading) return <Loading />
  return user ? <Navigate to="/" replace /> : <Outlet />
}
