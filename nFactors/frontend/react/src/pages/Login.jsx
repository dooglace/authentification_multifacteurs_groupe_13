import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import AuthLayout from '../components/AuthLayout'
import Field from '../components/Field'
import PhoneInput from '../components/PhoneInput'
import { api, ApiError } from '../services/api'

export default function Login() {
  const navigate = useNavigate()
  const { state } = useLocation()
  const [method, setMethod] = useState(state?.channel === 'whatsapp' ? 'whatsapp' : 'email')
  const [email, setEmail] = useState(state?.email || '')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState(state?.error || '')
  const [loading, setLoading] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const identifier = method === 'email' ? email.trim() : phone
      const res = await api.login({ identifier, password })
      navigate('/verification', { state: { delivery: res.delivery, channel: res.channel, email: res.email, whatsapp: res.whatsapp } })
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Une erreur est survenue.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout
      title="Connexion."
      subtitle="Accédez à votre espace. Un code de vérification vous sera envoyé sur le canal choisi."
      footer={
        <>
          Pas encore de compte ? <Link to="/inscription">Créer un compte</Link>
        </>
      }
    >
      <form onSubmit={submit} noValidate>
        {state?.message && !error && <div className="alert alert-ok">{state.message}</div>}
        {error && <div className="alert alert-error">{error}</div>}
        <div className="contact-switch" role="group" aria-label="Mode de connexion">
          <button type="button" className={method === 'email' ? 'active' : ''} onClick={() => setMethod('email')}>E-mail</button>
          <button type="button" className={method === 'whatsapp' ? 'active' : ''} onClick={() => setMethod('whatsapp')}>WhatsApp</button>
        </div>
        <div className={method === 'email' ? '' : 'hidden-contact'}>
          <Field name="email" type="email" placeholder="Adresse e-mail" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div className={method === 'whatsapp' ? '' : 'hidden-contact'}>
          <PhoneInput value={phone} onChange={setPhone} />
        </div>
        <Field name="password" type="password" placeholder="Mot de passe" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        <div className="inline-link">
          <Link to="/mot-de-passe-oublie">Mot de passe oublié ?</Link>
        </div>
        <button className="btn-white" disabled={loading || !(method === 'email' ? email.trim() : phone) || !password}>
          {loading ? 'Vérification…' : 'Se connecter'}
        </button>
      </form>
    </AuthLayout>
  )
}
