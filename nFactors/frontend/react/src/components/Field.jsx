import { useState } from 'react'

/** Champ de formulaire souligné, avec message d'erreur et bouton afficher/masquer pour les mots de passe. */
export default function Field({ error, type = 'text', ...props }) {
  const [visible, setVisible] = useState(false)
  const isPassword = type === 'password'

  return (
    <div className="field">
      <div className="field-row">
        <input
          type={isPassword && visible ? 'text' : type}
          aria-invalid={error ? 'true' : 'false'}
          {...props}
        />
        {isPassword && (
          <button type="button" className="field-toggle" onClick={() => setVisible((v) => !v)}>
            {visible ? 'Masquer' : 'Afficher'}
          </button>
        )}
      </div>
      {error && <span className="field-error">{error}</span>}
    </div>
  )
}
