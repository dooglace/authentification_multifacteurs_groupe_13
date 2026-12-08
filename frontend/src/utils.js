const dateFmt = new Intl.DateTimeFormat('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' })
const timeFmt = new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })

export const formatDate = (iso) => dateFmt.format(new Date(iso))
export const formatTime = (iso) => timeFmt.format(new Date(iso))

// Navigateur + système, déduits du User-Agent (sans bibliothèque).
export function parseDevice(ua = '') {
  if (!ua) return 'Appareil inconnu'
  let browser = 'Navigateur'
  if (/Edg\//.test(ua)) browser = 'Edge'
  else if (/OPR\/|Opera/.test(ua)) browser = 'Opera'
  else if (/Firefox\//.test(ua)) browser = 'Firefox'
  else if (/Chrome\//.test(ua)) browser = 'Chrome'
  else if (/Safari\//.test(ua)) browser = 'Safari'

  let os = ''
  if (/Windows/.test(ua)) os = 'Windows'
  else if (/Android/.test(ua)) os = 'Android'
  else if (/iPhone|iPad|iOS/.test(ua)) os = 'iOS'
  else if (/Mac OS X|Macintosh/.test(ua)) os = 'macOS'
  else if (/Linux/.test(ua)) os = 'Linux'
  return os ? `${browser} sur ${os}` : browser
}

export const STATUS = {
  success: { label: 'Connexion réussie', tone: 'ok' },
  password_failed: { label: 'Mot de passe incorrect', tone: 'bad' },
  otp_failed: { label: 'Code incorrect', tone: 'bad' },
  password_reset: { label: 'Mot de passe réinitialisé', tone: 'info' },
}
export const statusMeta = (s) => STATUS[s] || { label: s, tone: 'info' }

export function mmss(seconds) {
  const s = Math.max(0, Math.floor(seconds))
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
}
