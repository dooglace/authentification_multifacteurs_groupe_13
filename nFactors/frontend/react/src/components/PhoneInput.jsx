import { useState } from 'react'
import { COUNTRIES } from './Countries'

const DEFAULT_COUNTRY = 'BJ'
const ZERO_IS_SIGNIFICANT = new Set(['BJ', 'IT', 'SM'])

function flag(iso) {
  return [...iso].map((letter) => String.fromCodePoint(127397 + letter.charCodeAt(0))).join('')
}

/** Sélecteur de pays + saisie locale, convertis en E.164 avant l'envoi à l'API. */
export default function PhoneInput({ onChange, error, name = 'whatsapp' }) {
  const [countryCode, setCountryCode] = useState(DEFAULT_COUNTRY)
  const [localNumber, setLocalNumber] = useState('')
  const country = COUNTRIES.find((item) => item.iso === countryCode) || COUNTRIES.find((item) => item.iso === DEFAULT_COUNTRY)
  const dialCode = country?.dialCode || '229'

  const updateCountry = (event) => {
    const next = COUNTRIES.find((item) => item.iso === event.target.value)
    if (!next) return
    setCountryCode(next.iso)
    const digits = localNumber.replace(/\D/g, '')
    onChange(digits ? `+${next.dialCode}${normalizeNational(digits, next.iso)}` : '')
  }

  const updateNumber = (event) => {
    const maxLocalDigits = 15 - dialCode.length + (ZERO_IS_SIGNIFICANT.has(countryCode) ? 0 : 1)
    const digits = event.target.value.replace(/\D/g, '').slice(0, maxLocalDigits)
    setLocalNumber(digits)
    onChange(digits ? `+${dialCode}${normalizeNational(digits, countryCode)}` : '')
  }

  return (
    <div className="field">
      <div className="phone-input" aria-invalid={error ? 'true' : 'false'}>
        <label className="phone-country-label">
          <span className="sr-only">Pays</span>
          <select value={countryCode} onChange={updateCountry} aria-label="Indicatif du pays">
            {COUNTRIES.map((item) => (
              <option key={item.iso} value={item.iso}>
                {flag(item.iso)} {item.name} (+{item.dialCode})
              </option>
            ))}
          </select>
        </label>
        <span className="phone-prefix">+{dialCode}</span>
        <input
          type="tel"
          name={name}
          inputMode="tel"
          autoComplete="tel-national"
          placeholder="Numéro de téléphone"
          value={localNumber}
          onChange={updateNumber}
          aria-invalid={error ? 'true' : 'false'}
        />
      </div>
      {error && <span className="field-error">{error}</span>}
      <span className="phone-hint">Choisissez votre pays, puis saisissez votre numéro WhatsApp.</span>
    </div>
  )
}

function normalizeNational(digits, iso) {
  // La plupart des pays utilisent un 0 national de sortie : il ne fait pas partie du format international.
  // L'Italie et Saint-Marin conservent leur zéro significatif.
  return !ZERO_IS_SIGNIFICANT.has(iso) && digits.startsWith('0') ? digits.replace(/^0+/, '') : digits
}
