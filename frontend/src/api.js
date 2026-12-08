// Tous les appels vers l'API Laravel passent par ce fichier.
// Les URL commencent par /api : en développement, Vite les redirige vers le port 8000.

const TOKEN_KEY = 'nf_token'

export const tokenStore = {
  get: () => {
    try { return localStorage.getItem(TOKEN_KEY) } catch { return null }
  },
  set: (t) => {
    try { localStorage.setItem(TOKEN_KEY, t) } catch { /* stockage indisponible */ }
  },
  clear: () => {
    try { localStorage.removeItem(TOKEN_KEY) } catch { /* stockage indisponible */ }
  },
}

export class ApiError extends Error {
  constructor(message, status = 0, fields = {}, reason = '') {
    super(message)
    this.status = status
    this.fields = fields   // erreurs par champ, ex : { email: "Adresse invalide" }
    this.reason = reason   // code court renvoyé par l'API (ex : "expired", "locked")
  }
}

const UNREACHABLE =
  "Impossible de joindre le serveur. Vérifiez que l'API Laravel est lancée (npm run dev)."

async function request(method, url, body) {
  const headers = { Accept: 'application/json' }
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  const token = tokenStore.get()
  if (token) headers.Authorization = `Bearer ${token}`

  let res
  try {
    res = await fetch(url, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new ApiError(UNREACHABLE, 0)
  }

  let data = null
  try { data = await res.json() } catch { /* réponse non JSON */ }

  if (res.ok) return data

  // Le proxy de Vite renvoie une page vide (500/502/504) quand Laravel n'est pas démarré.
  if (data === null) {
    throw new ApiError(res.status >= 500 ? UNREACHABLE : `Erreur ${res.status}`, res.status)
  }

  if (res.status === 401 && token) {
    tokenStore.clear()
    window.dispatchEvent(new Event('nf:unauthorized'))
  }

  const fields = {}
  if (data.errors) {
    for (const [name, msgs] of Object.entries(data.errors)) fields[name] = Array.isArray(msgs) ? msgs[0] : String(msgs)
  }
  let message = data.message || `Erreur ${res.status}`
  if (res.status === 429 && !data.reason) message = 'Trop de requêtes. Patientez une minute puis réessayez.'
  if (res.status === 422 && Object.keys(fields).length) message = 'Veuillez corriger les champs signalés.'
  throw new ApiError(message, res.status, fields, data.reason || '')
}

export const api = {
  register: (b) => request('POST', '/api/auth/register', b),
  login: (b) => request('POST', '/api/auth/login', b),
  verifyOtp: (b) => request('POST', '/api/auth/verify-otp', b),
  resendOtp: (b) => request('POST', '/api/auth/resend-otp', b),
  forgotPassword: (b) => request('POST', '/api/auth/forgot-password', b),
  resetPassword: (b) => request('POST', '/api/auth/reset-password', b),
  me: () => request('GET', '/api/auth/me'),
  logout: () => request('POST', '/api/auth/logout'),
  history: (page = 1, perPage = 10) => request('GET', `/api/history?page=${page}&per_page=${perPage}`),
}
