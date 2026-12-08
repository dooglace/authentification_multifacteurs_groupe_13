import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import AuthShell from '../components/AuthShell.jsx'
import { PasswordField, TextField } from '../components/Field.jsx'
import { api, ApiError } from '../api.js'
import { pendingStore } from '../auth.jsx'

export default function Login() {
  const navigate = useNavigate()
  const flash = useLocation().state?.flash
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [fields, setFields] = useState({})
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setFields({})
    setBusy(true)
    try {
      const r = await api.login({ email, password })
      pendingStore.set({
        purpose: 'login',
        challenge: r.challenge,
        destination: r.destination,
        channels: r.channels,
        expiresAt: Date.now() + r.expires_in * 1000,
        resendAt: Date.now() + r.resend_in * 1000,
      })
      navigate('/verify')
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message)
        setFields(err.fields)
      } else setError('Une erreur inattendue est survenue.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthShell
      title="Se connecter"
      subtitle="Entrez vos identifiants. Un code de vérification vous sera envoyé ensuite."
      footer={<>Pas encore de compte ? <Link to="/register">Créer un compte</Link></>}
    >
      <form onSubmit={submit} noValidate className="form">
        {flash && <div className="alert ok" role="status">{flash}</div>}
        {error && <div className="alert bad" role="alert">{error}</div>}

        <TextField
          label="Adresse e-mail"
          type="email"
          autoComplete="email"
          placeholder="vous@exemple.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={fields.email}
          required
        />
        <PasswordField
          label="Mot de passe"
          autoComplete="current-password"
          placeholder="Votre mot de passe"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={fields.password}
          required
        />

        <div className="row-end">
          <Link to="/forgot-password" className="link-soft">Mot de passe oublié ?</Link>
        </div>

        <button className="btn" disabled={busy || !email || !password}>
          {busy ? <span className="spinner" /> : 'Se connecter'}
        </button>
      </form>
    </AuthShell>
  )
}
