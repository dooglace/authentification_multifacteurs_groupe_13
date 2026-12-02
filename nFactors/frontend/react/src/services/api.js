// Toutes les communications avec le backend PHP passent par ce fichier.
// Les URL commencent par /api : en développement, Vite les redirige vers PHP (voir vite.config.js).

export class ApiError extends Error {
  constructor(message, status = 0, fields = {}) {
    super(message)
    this.status = status
    this.fields = fields // erreurs par champ, ex : { email: "Adresse invalide" }
  }
}

async function request(method, url, body) {
  let res
  try {
    res = await fetch(url, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      credentials: 'same-origin', // envoie le cookie de session
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new ApiError('Impossible de joindre le serveur. Vérifiez que le backend PHP est démarré.')
  }

  let data = null
  try {
    data = await res.json()
  } catch {
    /* réponse non JSON */
  }

  if (!res.ok) {
    const fallback =
      res.status >= 500
        ? 'Le serveur ne répond pas correctement. Vérifiez que le backend PHP et MySQL sont démarrés.'
        : 'Une erreur est survenue.'
    throw new ApiError(data?.error || fallback, res.status, data?.errors || {})
  }
  return data
}

export const api = {
  register: (payload) => request('POST', '/api/auth/register', payload),
  login: (payload) => request('POST', '/api/auth/login', payload),
  pending: () => request('GET', '/api/auth/pending'),
  verifyOtp: (code) => request('POST', '/api/auth/verify-otp', { code }),
  resendOtp: () => request('POST', '/api/auth/resend-otp'),
  forgotPassword: (identifier) => request('POST', '/api/auth/forgot-password', { identifier }),
  resetPassword: (payload) => request('POST', '/api/auth/reset-password', payload),
  me: () => request('GET', '/api/auth/me'),
  logout: () => request('POST', '/api/auth/logout'),
  history: () => request('GET', '/api/history'),
}
