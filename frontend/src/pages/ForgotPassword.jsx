import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import AuthShell from '../components/AuthShell.jsx'
import { TextField } from '../components/Field.jsx'
import { api, ApiError } from '../api.js'
import { pendingStore } from '../auth.jsx'

export default function ForgotPassword() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      const r = await api.forgotPassword({ email })
      pendingStore.set({
        purpose: 'reset',
        challenge: r.challenge,
        destination: r.destination,
        expiresAt: Date.now() + r.expires_in * 1000,
        resendAt: Date.now() + r.resend_in * 1000,
      })
      navigate('/reset-password')
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Une erreur inattendue est survenue.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthShell
      title="Mot de passe oublié"
      subtitle="Entrez votre adresse e-mail : nous vous enverrons un code pour choisir un nouveau mot de passe."
      footer={<Link to="/login">← Retour à la connexion</Link>}
    >
      <form onSubmit={submit} noValidate className="form">
        {error && <div className="alert bad" role="alert">{error}</div>}
        <TextField
          label="Adresse e-mail"
          type="email"
          autoComplete="email"
          placeholder="vous@exemple.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <button className="btn" disabled={busy || !email}>
          {busy ? <span className="spinner" /> : 'Recevoir un code'}
        </button>
      </form>
    </AuthShell>
  )
}
