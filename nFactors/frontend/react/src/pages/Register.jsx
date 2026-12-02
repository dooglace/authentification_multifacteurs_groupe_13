import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import AuthLayout from '../components/AuthLayout'
import Field from '../components/Field'
import PhoneInput from '../components/PhoneInput'
import { api, ApiError } from '../services/api'

const EMPTY = { nom: '', prenom: '', whatsapp: '', email: '', password: '', password_confirmation: '' }

export default function Register() {
  const navigate = useNavigate()
  const [form, setForm] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [globalError, setGlobalError] = useState('')
  const [loading, setLoading] = useState(false)

  const update = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
    setErrors({ ...errors, [e.target.name]: undefined })
  }

  const submit = async (e) => {
    e.preventDefault()
    setGlobalError('')

    if (form.password !== form.password_confirmation) {
      setErrors({ password_confirmation: 'Les mots de passe ne correspondent pas.' })
      return
    }

    setLoading(true)
    try {
      const res = await api.register(form)
      navigate('/login', { state: { message: res.message, email: form.email } })
    } catch (err) {
      if (err instanceof ApiError) {
        setErrors(err.fields)
        if (!Object.keys(err.fields).length) setGlobalError(err.message)
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout
      title="Créer un compte."
      subtitle="Renseignez vos informations sans crainte, nous vous garantissons leur sécurité !"
      footer={
        <>
          Vous avez déjà un compte ? <Link to="/login">Se connecter</Link>
        </>
      }
    >
      <form onSubmit={submit} noValidate>
        {globalError && <div className="alert alert-error">{globalError}</div>}
        <Field name="nom" placeholder="Votre nom" autoComplete="family-name" value={form.nom} onChange={update} error={errors.nom} />
        <Field name="prenom" placeholder="Votre prénom" autoComplete="given-name" value={form.prenom} onChange={update} error={errors.prenom} />
        <PhoneInput value={form.whatsapp} onChange={(whatsapp) => {
          setForm((current) => ({ ...current, whatsapp }))
          setErrors((current) => ({ ...current, whatsapp: undefined }))
        }} error={errors.whatsapp} />
        <Field name="email" type="email" placeholder="Adresse email" autoComplete="email" value={form.email} onChange={update} error={errors.email} />
        <Field name="password" type="password" placeholder="Mot de passe" autoComplete="new-password" value={form.password} onChange={update} error={errors.password} />
        <Field name="password_confirmation" type="password" placeholder="Confirmer le mot de passe" autoComplete="new-password" value={form.password_confirmation} onChange={update} error={errors.password_confirmation} />
        <button className="btn-white" disabled={loading}>{loading ? 'Création…' : 'Créer mon compte'}</button>
      </form>
    </AuthLayout>
  )
}
