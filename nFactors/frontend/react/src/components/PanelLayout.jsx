import logoWhite from '../assets/logo-white.png'

/** Page violette avec cadre arrondi (accueil et historique). */
export default function PanelLayout({ children, wide = false }) {
  return (
    <main className="panel-page">
      <span className="orb orb-a" aria-hidden="true" />
      <span className="orb orb-b" aria-hidden="true" />
      <section className={`panel ${wide ? 'panel-wide' : ''}`}>
        <img className="panel-logo" src={logoWhite} alt="nFactors" />
        {children}
      </section>
    </main>
  )
}
