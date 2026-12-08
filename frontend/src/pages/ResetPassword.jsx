import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import AuthShell from '../components/AuthShell.jsx'
import OtpInput from '../components/OtpInput.jsx'
import { PasswordField } from '../components/Field.jsx'
import { api, ApiError } from '../api.js'
import { pendingStore } from '../auth.jsx'
import { mmss } from '../utils.js'

export default function ResetPassword() {
  const navigate = useNavigate()
  const [pending, setPending] = useState(() => pendingStore.get())
  const [code, setCode] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [fields, setFields] = useState({})
  const [busy, setBusy] = useState(false)
  const [now, setNow] = useState(Date.now())

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [])

  const resendIn = Math.max(0, Math.ceil((pending.resendAt - now) / 1000))
  const expiresIn = Math.max(0, Math.ceil((pending.expiresAt - now) / 1000))

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setInfo('')
    const local = {}
    if (password.length < 8) local.password = '8 caractères minimum.'
    else if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) local.password = 'Utilisez des lettres et des chiffres.'
    if (password !== confirm) local.password_confirmation = 'Les mots de passe ne correspondent pas.'
    setFields(local)
    if (Object.keys(local).length) return

    setBusy(true)
    try {
      const r = await api.resetPassword({
        challenge: pending.challenge,
        code,
        password,
        password_confirmation: confirm,
      })
      pendingStore.clear()
      navigate('/login', { replace: true, state: { flash: r.message } })
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message)
        setFields(err.fields)
        if (err.reason) setCode('')
      } else setError('Une erreur inattendue est survenue.')
    } finally {
      setBusy(false)
    }
  }

  const resend = async () => {
    setError('')
    setInfo('')
    try {
      const r = await api.resendOtp({ challenge: pending.challenge, purpose: 'reset_password' })
      const next = {
        ...pending,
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

  return (
    <AuthShell
      title="Nouveau mot de passe"
      subtitle={<>Si un compte correspond à <b>{pending.destination.label}</b>, un code lui a été envoyé par e-mail et WhatsApp.</>}
      footer={<Link to="/login" onClick={() => pendingStore.clear()}>← Retour à la connexion</Link>}
    >
      <form onSubmit={submit} noValidate className="form">
        {error && <div className="alert bad" role="alert">{error}</div>}
        {info && <div className="alert ok" role="status">{info}</div>}

        <div className="field">
          <label>Code reçu</label>
          <OtpInput value={code} onChange={setCode} hasError={Boolean(fields.code)} />
          {fields.code && <small className="field-error">{fields.code}</small>}
          <p className="timer left">
            {expiresIn > 0 ? <>Expire dans <b>{mmss(expiresIn)}</b></> : <b>Code expiré : demandez-en un nouveau.</b>}
          </p>
        </div>

        <PasswordField
          label="Nouveau mot de passe"
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={fields.password}
          hint="8 caractères min., lettres et chiffres."
        />
        <PasswordField
          label="Confirmer le mot de passe"
          autoComplete="new-password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          error={fields.password_confirmation}
        />

        <button className="btn" disabled={busy || code.length !== 6 || !password || !confirm}>
          {busy ? <span className="spinner" /> : 'Changer mon mot de passe'}
        </button>
        <button type="button" className="btn-link" onClick={resend} disabled={resendIn > 0 || busy}>
          {resendIn > 0 ? `Renvoyer le code dans ${resendIn} s` : 'Renvoyer le code'}
        </button>
      </form>
    </AuthShell>
  )
}
