import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import AuthShell from '../components/AuthShell.jsx'
import { PasswordField, TextField } from '../components/Field.jsx'
import PhoneField from '../components/PhoneField.jsx'
import { api, ApiError } from '../api.js'

export default function Register() {
  const navigate = useNavigate()
  const [form, setForm] = useState({
    nom: '', prenom: '', whatsapp: '', email: '', password: '', password_confirmation: '',
  })
  const [error, setError] = useState('')
  const [fields, setFields] = useState({})
  const [busy, setBusy] = useState(false)

  const set = (name) => (e) => setForm((f) => ({ ...f, [name]: e.target.value }))

  const submit = async (e) => {
    e.preventDefault()
    setError('')

    // Contrôles rapides côté navigateur (le serveur revérifie tout).
    const local = {}
    if (!form.whatsapp) local.whatsapp = 'Entrez votre numéro WhatsApp.'
    if (form.password.length < 8) local.password = '8 caractères minimum.'
    else if (!/[A-Za-z]/.test(form.password) || !/\d/.test(form.password)) local.password = 'Utilisez des lettres et des chiffres.'
    if (form.password !== form.password_confirmation) local.password_confirmation = 'Les mots de passe ne correspondent pas.'
    setFields(local)
    if (Object.keys(local).length) return

    setBusy(true)
    try {
      const r = await api.register(form)
      navigate('/login', { state: { flash: r.message } })
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message)
        // "password confirmed" est signalé sur password par Laravel
        const f = { ...err.fields }
        if (f.password && /confirmation/i.test(f.password)) {
          f.password_confirmation = f.password
          delete f.password
        }
        setFields(f)
      } else setError('Une erreur inattendue est survenue.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthShell
      title="Créer un compte"
      subtitle="Renseignez vos informations sans crainte, nous vous garantissons leur sécurité !"
      footer={<>Vous avez déjà un compte ? <Link to="/login">Se connecter</Link></>}
    >
      <form onSubmit={submit} noValidate className="form">
        {error && <div className="alert bad" role="alert">{error}</div>}

        <div className="grid-2">
          <TextField label="Votre nom" autoComplete="family-name" value={form.nom} onChange={set('nom')} error={fields.nom} />
          <TextField label="Votre prénom" autoComplete="given-name" value={form.prenom} onChange={set('prenom')} error={fields.prenom} />
        </div>

        <PhoneField error={fields.whatsapp} onChange={(v) => setForm((f) => ({ ...f, whatsapp: v }))} />

        <TextField
          label="Adresse e-mail"
          type="email"
          autoComplete="email"
          placeholder="vous@exemple.com"
          value={form.email}
          onChange={set('email')}
          error={fields.email}
        />

        <div className="grid-2">
          <PasswordField
            label="Mot de passe"
            autoComplete="new-password"
            value={form.password}
            onChange={set('password')}
            error={fields.password}
            hint="8 caractères min., lettres et chiffres."
          />
          <PasswordField
            label="Confirmer le mot de passe"
            autoComplete="new-password"
            value={form.password_confirmation}
            onChange={set('password_confirmation')}
            error={fields.password_confirmation}
          />
        </div>

        <button className="btn" disabled={busy}>
          {busy ? <span className="spinner" /> : 'Créer mon compte'}
        </button>
      </form>
    </AuthShell>
  )
}
