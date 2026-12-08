import { useState } from 'react'
import { Field } from './Field.jsx'

// Indicatifs proposés (le Bénin est sélectionné par défaut).
const COUNTRIES = [
  ['BJ', '+229', 'Bénin'], ['TG', '+228', 'Togo'], ['CI', '+225', "Côte d'Ivoire"],
  ['SN', '+221', 'Sénégal'], ['BF', '+226', 'Burkina Faso'], ['ML', '+223', 'Mali'],
  ['NE', '+227', 'Niger'], ['NG', '+234', 'Nigeria'], ['GH', '+233', 'Ghana'],
  ['CM', '+237', 'Cameroun'], ['GA', '+241', 'Gabon'], ['CG', '+242', 'Congo'],
  ['CD', '+243', 'RD Congo'], ['MA', '+212', 'Maroc'], ['DZ', '+213', 'Algérie'],
  ['TN', '+216', 'Tunisie'], ['FR', '+33', 'France'], ['BE', '+32', 'Belgique'],
  ['CA', '+1', 'Canada / USA'],
]

// Compose un numéro au format international (E.164) : +22997000000.
export default function PhoneField({ label = 'Numéro WhatsApp', error, onChange }) {
  const [iso, setIso] = useState('BJ')
  const [digits, setDigits] = useState('')

  const emit = (nextIso, nextDigits) => {
    const dial = COUNTRIES.find((c) => c[0] === nextIso)[1]
    // Un zéro initial est retiré, sauf au Bénin où il fait partie du numéro (01...).
    const national = nextIso === 'BJ' ? nextDigits : nextDigits.replace(/^0/, '')
    onChange(national ? `${dial}${national}` : '')
  }

  return (
    <Field label={label} error={error} hint="Vous recevrez votre code de vérification sur ce numéro.">
      {(id) => (
        <div className="phone">
          <select
            className="input phone-country"
            value={iso}
            aria-label="Indicatif du pays"
            onChange={(e) => { setIso(e.target.value); emit(e.target.value, digits) }}
          >
            {COUNTRIES.map(([code, dial, name]) => (
              <option key={code} value={code} title={name}>{code} {dial}</option>
            ))}
          </select>
          <input
            id={id}
            className="input phone-number"
            type="tel"
            inputMode="numeric"
            autoComplete="tel-national"
            placeholder="97 00 00 00"
            value={digits}
            onChange={(e) => {
              const v = e.target.value.replace(/\D/g, '').slice(0, 14)
              setDigits(v)
              emit(iso, v)
            }}
          />
        </div>
      )}
    </Field>
  )
}
