import { useRef } from 'react'

const LENGTH = 6

/** Saisie du code à 6 chiffres : une case par chiffre, collage et navigation au clavier gérés. */
export default function OtpInput({ value, onChange, disabled = false }) {
  const refs = useRef([])
  const digits = Array.from({ length: LENGTH }, (_, i) => value[i] || '')

  const focus = (i) => refs.current[Math.max(0, Math.min(LENGTH - 1, i))]?.focus()

  const handleChange = (i, e) => {
    const typed = e.target.value.replace(/\D/g, '')
    if (!typed) return
    const next = digits.slice()
    // Si plusieurs chiffres arrivent d'un coup (collage), on les répartit dans les cases.
    typed
      .slice(0, LENGTH - i)
      .split('')
      .forEach((d, k) => (next[i + k] = d))
    onChange(next.join('').slice(0, LENGTH))
    focus(i + typed.length)
  }

  const handleKeyDown = (i, e) => {
    if (e.key === 'Backspace') {
      e.preventDefault()
      const next = digits.slice()
      if (next[i]) {
        next[i] = ''
        onChange(next.join(''))
      } else if (i > 0) {
        next[i - 1] = ''
        onChange(next.join(''))
        focus(i - 1)
      }
    } else if (e.key === 'ArrowLeft') focus(i - 1)
    else if (e.key === 'ArrowRight') focus(i + 1)
  }

  const handlePaste = (e) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, LENGTH)
    if (!pasted) return
    e.preventDefault()
    onChange(pasted)
    focus(pasted.length)
  }

  return (
    <div className="otp" onPaste={handlePaste}>
      {digits.map((d, i) => (
        <input
          key={i}
          ref={(el) => (refs.current[i] = el)}
          type="text"
          inputMode="numeric"
          autoComplete={i === 0 ? 'one-time-code' : 'off'}
          maxLength={LENGTH}
          value={d}
          disabled={disabled}
          aria-label={`Chiffre ${i + 1} sur ${LENGTH}`}
          onChange={(e) => handleChange(i, e)}
          onKeyDown={(e) => handleKeyDown(i, e)}
          onFocus={(e) => e.target.select()}
        />
      ))}
    </div>
  )
}
