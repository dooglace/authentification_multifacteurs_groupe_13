import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import AuthShell from '../components/AuthShell.jsx'
import { TextField } from '../components/Field.jsx'
import { api, ApiError } from '../api.js'
import { pendingStore } from '../auth.jsx'

export default function ForgotPassword() {
  const navigate = useNavigate()
  const [identifier, setIdentifier] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      const r = await api.forgotPassword({ identifier })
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
      subtitle="Entrez votre e-mail ou votre numéro WhatsApp : nous vous enverrons un code pour choisir un nouveau mot de passe."
      footer={<Link to="/login">← Retour à la connexion</Link>}
    >
      <form onSubmit={submit} noValidate className="form">
        {error && <div className="alert bad" role="alert">{error}</div>}
        <TextField
          label="E-mail ou numéro WhatsApp"
          type="text"
          autoComplete="username"
          placeholder="vous@exemple.com ou +22997000000"
          value={identifier}
          onChange={(e) => setIdentifier(e.target.value)}
          hint="Pour un numéro, indiquez l'indicatif du pays (ex : +229)."
        />
        <button className="btn" disabled={busy || !identifier}>
          {busy ? <span className="spinner" /> : 'Recevoir un code'}
        </button>
      </form>
    </AuthShell>
  )
}
