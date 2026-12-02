import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import AuthLayout from '../components/AuthLayout'
import Field from '../components/Field'
import PhoneInput from '../components/PhoneInput'
import { api, ApiError } from '../services/api'

export default function ForgotPassword() {
  const navigate = useNavigate()
  const [method, setMethod] = useState('email')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    const identifier = method === 'email' ? email.trim() : phone
    try {
      const res = await api.forgotPassword(identifier)
      navigate('/reinitialiser', { state: { email: method === 'email' ? identifier : '', channel: res.channel, message: res.message } })
    } catch (err) {
      setError(err instanceof ApiError ? err.fields.identifier || err.message : 'Une erreur est survenue.')
    } finally {
      setLoading(false)
    }
  }

  const value = method === 'email' ? email.trim() : phone

  return (
    <AuthLayout
      title="Mot de passe oublié."
      subtitle="Saisissez votre adresse e-mail ou votre numéro WhatsApp. Nous vous enverrons le code par ce même canal."
      footer={<Link to="/login">← Retour à la connexion</Link>}
    >
      <form onSubmit={submit} noValidate>
        {error && <div className="alert alert-error">{error}</div>}
        <div className="contact-switch" role="group" aria-label="Canal de récupération">
          <button type="button" className={method === 'email' ? 'active' : ''} onClick={() => setMethod('email')}>E-mail</button>
          <button type="button" className={method === 'whatsapp' ? 'active' : ''} onClick={() => setMethod('whatsapp')}>WhatsApp</button>
        </div>
        <div className={method === 'email' ? '' : 'hidden-contact'}>
          <Field name="email" type="email" placeholder="Adresse e-mail" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div className={method === 'whatsapp' ? '' : 'hidden-contact'}>
          <PhoneInput value={phone} onChange={setPhone} />
        </div>
        <button className="btn-white" disabled={loading || !value}>{loading ? 'Envoi…' : 'Recevoir le code'}</button>
      </form>
    </AuthLayout>
  )
}
