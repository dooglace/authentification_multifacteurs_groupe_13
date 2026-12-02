import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import AuthLayout from '../components/AuthLayout'
import OtpInput from '../components/OtpInput'
import { useAuth } from '../context/AuthContext'
import { api, ApiError } from '../services/api'

const RESEND_DELAY = 30

export default function VerifyOtp() {
  const navigate = useNavigate()
  const { state } = useLocation()
  const { setUser } = useAuth()

  const [target, setTarget] = useState({ email: state?.email, whatsapp: state?.whatsapp, channel: state?.channel })
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [loading, setLoading] = useState(false)
  const [countdown, setCountdown] = useState(RESEND_DELAY)

  // Si la page est rechargée, on redemande au serveur qui attend un code (sinon retour à la connexion).
  useEffect(() => {
    if (target.email) return
    api
      .pending()
      .then((data) => setTarget({ email: data.email, whatsapp: data.whatsapp, channel: data.channel }))
      .catch(() => navigate('/login', { replace: true }))
  }, [target.email, navigate])

  useEffect(() => {
    if (countdown <= 0) return
    const t = setTimeout(() => setCountdown((c) => c - 1), 1000)
    return () => clearTimeout(t)
  }, [countdown])

  const submit = async (e) => {
    e.preventDefault()
    if (code.length !== 6) {
      setError('Saisissez les 6 chiffres du code.')
      return
    }
    setError('')
    setLoading(true)
    try {
      const res = await api.verifyOtp(code)
      setUser(res.user)
      navigate('/', { replace: true })
    } catch (err) {
      setCode('')
      if (err instanceof ApiError && err.status === 403) {
        navigate('/login', { replace: true, state: { error: err.message } })
        return
      }
      setError(err instanceof ApiError ? err.message : 'Une erreur est survenue.')
    } finally {
      setLoading(false)
    }
  }

  const resend = async () => {
    setError('')
    setInfo('')
    try {
      const res = await api.resendOtp()
      setInfo(res.message)
      setCode('')
      setCountdown(RESEND_DELAY)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Une erreur est survenue.')
    }
  }

  return (
    <AuthLayout
      title="Vérification."
      subtitle={
        !target.email
          ? 'Chargement…'
          : target.channel === 'email'
            ? `Un code à 6 chiffres a été envoyé par e-mail à ${target.email}.`
            : target.channel === 'whatsapp'
              ? `Un code à 6 chiffres a été envoyé par WhatsApp au ${target.whatsapp}.`
              : `Un code à 6 chiffres a été envoyé par e-mail (${target.email}) et par WhatsApp (${target.whatsapp}).`
      }
      footer={<Link to="/login">← Retour à la connexion</Link>}
    >
      <form onSubmit={submit} noValidate>
        {error && <div className="alert alert-error">{error}</div>}
        {info && !error && <div className="alert alert-ok">{info}</div>}
        <OtpInput value={code} onChange={setCode} disabled={loading} />
        <button className="btn-white" disabled={loading || code.length !== 6}>
          {loading ? 'Vérification…' : 'Valider le code'}
        </button>
        <button type="button" className="btn-link" onClick={resend} disabled={countdown > 0}>
          {countdown > 0 ? `Renvoyer le code dans ${countdown} s` : 'Renvoyer le code'}
        </button>
      </form>
    </AuthLayout>
  )
}
