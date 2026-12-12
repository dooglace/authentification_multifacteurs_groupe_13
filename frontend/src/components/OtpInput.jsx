import { useEffect, useRef } from 'react'

// Six cases pour le code : saisie, collage et touche Retour arrière gérés.
export default function OtpInput({ value, onChange, onComplete, disabled, autoFocus = true, hasError }) {
  const refs = useRef([])
  const digits = Array.from({ length: 6 }, (_, i) => value[i] || '')

  useEffect(() => {
    if (autoFocus) refs.current[0]?.focus()
  }, [autoFocus])

  const update = (next) => {
    onChange(next)
    if (next.length === 6) onComplete?.(next)
  }

  const handleChange = (i, raw) => {
    const clean = raw.replace(/\D/g, '')
    if (!clean) return
    // Saisie (ou collage) de un ou plusieurs chiffres à partir de la case i.
    const next = (value.slice(0, i) + clean).slice(0, 6)
    update(next)
    refs.current[Math.min(next.length, 5)]?.focus()
  }

  const handleKeyDown = (i, e) => {
    if (e.key === 'Backspace') {
      e.preventDefault()
      if (digits[i]) update(value.slice(0, i) + value.slice(i + 1))
      else if (i > 0) {
        update(value.slice(0, i - 1) + value.slice(i))
        refs.current[i - 1]?.focus()
      }
    } else if (e.key === 'ArrowLeft' && i > 0) refs.current[i - 1]?.focus()
    else if (e.key === 'ArrowRight' && i < 5) refs.current[i + 1]?.focus()
  }

  const handlePaste = (e) => {
    const text = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6)
    if (!text) return
    e.preventDefault()
    update(text)
    refs.current[Math.min(text.length, 5)]?.focus()
  }

  return (
    <div className="otp" role="group" aria-label="Code à 6 chiffres" onPaste={handlePaste}>
      {digits.map((d, i) => (
        <input
          key={i}
          ref={(el) => (refs.current[i] = el)}
          className={`otp-cell${hasError ? ' err' : ''}`}
          inputMode="numeric"
          autoComplete={i === 0 ? 'one-time-code' : 'off'}
          maxLength={6}
          value={d}
          disabled={disabled}
          aria-label={`Chiffre ${i + 1}`}
          onChange={(e) => handleChange(i, e.target.value)}
          onKeyDown={(e) => handleKeyDown(i, e)}
          onFocus={(e) => e.target.select()}
        />
      ))}
    </div>
  )
}
