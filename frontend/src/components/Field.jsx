import { useId, useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'

// Champ de formulaire avec libellé, aide et message d'erreur.
export function Field({ label, error, hint, children }) {
  const id = useId()
  return (
    <div className={`field${error ? ' has-error' : ''}`}>
      <label htmlFor={id}>{label}</label>
      {children(id)}
      {error ? <small className="field-error" role="alert">{error}</small> : hint ? <small className="field-hint">{hint}</small> : null}
    </div>
  )
}

export function TextField({ label, error, hint, ...input }) {
  return (
    <Field label={label} error={error} hint={hint}>
      {(id) => <input id={id} className="input" {...input} />}
    </Field>
  )
}

export function PasswordField({ label, error, hint, ...input }) {
  const [shown, setShown] = useState(false)
  return (
    <Field label={label} error={error} hint={hint}>
      {(id) => (
        <div className="input-wrap">
          <input id={id} className="input" type={shown ? 'text' : 'password'} {...input} />
          <button
            type="button"
            className="eye"
            onClick={() => setShown((s) => !s)}
            aria-label={shown ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
          >
            {shown ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>
      )}
    </Field>
  )
}
