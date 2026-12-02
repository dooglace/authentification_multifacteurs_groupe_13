import { useEffect, useState } from 'react'

/**
 * Texte qui s'écrit lettre par lettre, reste affiché un instant, s'efface, puis passe à la phrase suivante.
 * Si l'utilisateur a désactivé les animations (prefers-reduced-motion), les phrases défilent simplement.
 */
export default function Typewriter({ phrases, typeSpeed = 55, eraseSpeed = 28, hold = 1800, pause = 350 }) {
  const [index, setIndex] = useState(0)
  const [text, setText] = useState('')
  const [erasing, setErasing] = useState(false)

  const reduced =
    typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

  useEffect(() => {
    const full = phrases[index]

    if (reduced) {
      setText(full)
      const t = setTimeout(() => setIndex((i) => (i + 1) % phrases.length), hold + 1500)
      return () => clearTimeout(t)
    }

    let t
    if (!erasing && text === full) {
      t = setTimeout(() => setErasing(true), hold)
    } else if (erasing && text === '') {
      t = setTimeout(() => {
        setErasing(false)
        setIndex((i) => (i + 1) % phrases.length)
      }, pause)
    } else {
      t = setTimeout(
        () => setText(erasing ? full.slice(0, text.length - 1) : full.slice(0, text.length + 1)),
        erasing ? eraseSpeed : typeSpeed,
      )
    }
    return () => clearTimeout(t)
  }, [text, erasing, index, phrases, typeSpeed, eraseSpeed, hold, pause, reduced])

  return (
    <span className="typewriter" aria-live="off">
      {text}
      <span className="typewriter-caret" aria-hidden="true" />
    </span>
  )
}
