import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { CheckCircle2, Mail, MessageCircle, XCircle } from 'lucide-react'
import AuthShell from '../components/AuthShell.jsx'
import OtpInput from '../components/OtpInput.jsx'
import { api, ApiError } from '../api.js'
import { pendingStore, useAuth } from '../auth.jsx'
import { mmss } from '../utils.js'

// Impossible de réutiliser la demande : on renvoie l'utilisateur au début.
const DEAD = ['invalid']

export default function VerifyOtp() {
  const navigate = useNavigate()
  const { signIn } = useAuth()
  const [pending, setPending] = useState(() => pendingStore.get())
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [busy, setBusy] = useState(false)
  const [now, setNow] = useState(Date.now())

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [])

  const resendIn = Math.max(0, Math.ceil((pending.resendAt - now) / 1000))
  const expiresIn = Math.max(0, Math.ceil((pending.expiresAt - now) / 1000))

  const verify = async (value) => {
    if (busy) return
    setError('')
    setInfo('')
    setBusy(true)
    try {
      const r = await api.verifyOtp({ challenge: pending.challenge, code: value })
      signIn(r.token, r.user)
      navigate('/home', { replace: true })
    } catch (err) {
      setCode('')
      if (err instanceof ApiError) {
        setError(err.message)
        if (DEAD.includes(err.reason)) {
          pendingStore.clear()
          setTimeout(() => navigate('/login', { replace: true }), 2500)
        }
      } else setError('Une erreur inattendue est survenue.')
    } finally {
      setBusy(false)
    }
  }

  const resend = async () => {
    setError('')
    setInfo('')
    try {
      const r = await api.resendOtp({ challenge: pending.challenge })
      const next = {
        ...pending,
        channels: r.channels,
        expiresAt: Date.now() + r.expires_in * 1000,
        resendAt: Date.now() + r.resend_in * 1000,
      }
      pendingStore.set(next)
      setPending(next)
      setCode('')
      setInfo(r.message)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Une erreur inattendue est survenue.')
    }
  }

  const Channel = ({ icon: Icon, label, value, ok }) => (
    <li className={`channel ${ok ? 'ok' : 'off'}`}>
      <Icon size={18} />
      <span className="channel-text"><b>{label}</b><small>{value}</small></span>
      {ok ? <CheckCircle2 size={18} aria-label="Envoyé" /> : <XCircle size={18} aria-label="Non envoyé" />}
    </li>
  )

  return (
    <AuthShell
      title="Vérification"
      subtitle="Saisissez le code à 6 chiffres que nous venons de vous envoyer."
      footer={<Link to="/login" onClick={() => pendingStore.clear()}>← Retour à la connexion</Link>}
    >
      <div className="form">
        <ul className="channels">
          <Channel icon={Mail} label="E-mail" value={pending.destination.email} ok={pending.channels?.email} />
          <Channel icon={MessageCircle} label="WhatsApp" value={pending.destination.whatsapp} ok={pending.channels?.whatsapp} />
        </ul>

        {error && <div className="alert bad" role="alert">{error}</div>}
        {info && <div className="alert ok" role="status">{info}</div>}

        <OtpInput value={code} onChange={setCode} onComplete={verify} disabled={busy} hasError={Boolean(error)} />

        <p className="timer">
          {expiresIn > 0 ? <>Le code expire dans <b>{mmss(expiresIn)}</b></> : <b>Code expiré : demandez-en un nouveau.</b>}
        </p>

        <button className="btn" onClick={() => verify(code)} disabled={busy || code.length !== 6}>
          {busy ? <span className="spinner" /> : 'Valider le code'}
        </button>

        <button className="btn-link" onClick={resend} disabled={resendIn > 0 || busy}>
          {resendIn > 0 ? `Renvoyer le code dans ${resendIn} s` : 'Renvoyer le code'}
        </button>
      </div>
    </AuthShell>
  )
}
