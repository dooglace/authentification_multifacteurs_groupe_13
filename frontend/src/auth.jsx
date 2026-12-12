import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { api, tokenStore } from './api.js'

const AuthContext = createContext(null)
const PENDING_KEY = 'nf_pending'

// État "code envoyé, en attente de saisie" : conservé pour survivre à un rafraîchissement de la page.
export const pendingStore = {
  get: () => {
    try { return JSON.parse(sessionStorage.getItem(PENDING_KEY)) } catch { return null }
  },
  set: (v) => {
    try { sessionStorage.setItem(PENDING_KEY, JSON.stringify(v)) } catch { /* ignoré */ }
  },
  clear: () => {
    try { sessionStorage.removeItem(PENDING_KEY) } catch { /* ignoré */ }
  },
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(Boolean(tokenStore.get()))

  // Au chargement : si un jeton existe, on récupère l'utilisateur.
  useEffect(() => {
    if (!tokenStore.get()) return
    api.me()
      .then((d) => setUser(d.user))
      .catch(() => tokenStore.clear())
      .finally(() => setLoading(false))
  }, [])

  // Jeton refusé par l'API (expiré, révoqué) : retour à l'état déconnecté.
  useEffect(() => {
    const onUnauthorized = () => setUser(null)
    window.addEventListener('nf:unauthorized', onUnauthorized)
    return () => window.removeEventListener('nf:unauthorized', onUnauthorized)
  }, [])

  const signIn = useCallback((token, u) => {
    tokenStore.set(token)
    pendingStore.clear()
    setUser(u)
  }, [])

  const signOut = useCallback(async () => {
    try { await api.logout() } catch { /* on déconnecte quand même côté navigateur */ }
    tokenStore.clear()
    pendingStore.clear()
    setUser(null)
  }, [])

  const value = useMemo(() => ({ user, loading, signIn, signOut }), [user, loading, signIn, signOut])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => useContext(AuthContext)
