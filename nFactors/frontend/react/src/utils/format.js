// "2026-12-01 14:03:22" -> "01/12/2026" et "14:03:22" (aucune conversion de fuseau : l'heure est celle du serveur)
export function splitDateTime(value) {
  const [date = '', time = ''] = String(value).split(' ')
  const [y, m, d] = date.split('-')
  return { date: `${d}/${m}/${y}`, time }
}

// Transforme le User-Agent brut en "Chrome sur Windows".
export function describeDevice(ua = '') {
  let browser = 'Navigateur inconnu'
  if (/Edg\//.test(ua)) browser = 'Edge'
  else if (/OPR\/|Opera/.test(ua)) browser = 'Opera'
  else if (/Firefox\//.test(ua)) browser = 'Firefox'
  else if (/Chrome\//.test(ua)) browser = 'Chrome'
  else if (/Safari\//.test(ua)) browser = 'Safari'
  else if (/curl/i.test(ua)) browser = 'curl'

  let os = ''
  if (/Windows/.test(ua)) os = 'Windows'
  else if (/Android/.test(ua)) os = 'Android'
  else if (/iPhone|iPad|iOS/.test(ua)) os = 'iOS'
  else if (/Mac OS X|Macintosh/.test(ua)) os = 'macOS'
  else if (/Linux/.test(ua)) os = 'Linux'

  return os ? `${browser} sur ${os}` : browser
}

export const STATUS_LABELS = {
  success: { label: 'Connexion réussie', tone: 'ok' },
  password_failed: { label: 'Mot de passe incorrect', tone: 'ko' },
  otp_failed: { label: 'Code OTP incorrect', tone: 'ko' },
  password_reset: { label: 'Mot de passe réinitialisé', tone: 'info' },
}
