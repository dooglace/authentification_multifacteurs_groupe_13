import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import AuthLayout from '../components/AuthLayout'
import Field from '../components/Field'
import OtpInput from '../components/OtpInput'
import { api, ApiError } from '../services/api'

export default function ResetPassword() {
  const navigate = useNavigate()
  const { state } = useLocation()
  const [code, setCode] = useState('')
  const [form, setForm] = useState({ password: '', password_confirmation: '' })
  const [errors, setErrors] = useState({})
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const update = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
    setErrors({ ...errors, [e.target.name]: undefined })
  }

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    if (code.length !== 6) {
      setError('Saisissez les 6 chiffres du code reçu.')
      return
    }
    if (form.password !== form.password_confirmation) {
      setErrors({ password_confirmation: 'Les mots de passe ne correspondent pas.' })
      return
    }
    setLoading(true)
    try {
      const res = await api.resetPassword({ code, ...form })
      navigate('/login', { replace: true, state: { message: res.message, email: state?.email, channel: state?.channel } })
    } catch (err) {
      if (err instanceof ApiError) {
        setErrors(err.fields)
        setError(err.fields.code || !Object.keys(err.fields).length ? err.message : '')
        if (err.fields.code) setCode('')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout
      title="Nouveau mot de passe."
      subtitle={`Saisissez le code reçu ${state?.channel === 'whatsapp' ? 'par WhatsApp' : state?.channel === 'email' ? 'par e-mail' : 'par e-mail ou WhatsApp'}, puis choisissez votre nouveau mot de passe.`}
      footer={<Link to="/mot-de-passe-oublie">← Recommencer avec un autre identifiant</Link>}
    >
      <form onSubmit={submit} noValidate>
        {state?.message && !error && <div className="alert alert-ok">{state.message}</div>}
        {error && <div className="alert alert-error">{error}</div>}
        <OtpInput value={code} onChange={setCode} disabled={loading} />
        <Field name="password" type="password" placeholder="Nouveau mot de passe" autoComplete="new-password" value={form.password} onChange={update} error={errors.password} />
        <Field name="password_confirmation" type="password" placeholder="Confirmer le mot de passe" autoComplete="new-password" value={form.password_confirmation} onChange={update} error={errors.password_confirmation} />
        <button className="btn-white" disabled={loading}>{loading ? 'Modification…' : 'Modifier le mot de passe'}</button>
      </form>
    </AuthLayout>
  )
}
